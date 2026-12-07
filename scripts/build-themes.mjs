// Builds the VS Code colour themes in themes/ from the --vm-* tokens in style.less,
// so editor, MPE preview and canvas viewer share one set of values.
// node scripts/build-themes.mjs            writes themes/*.json
// node scripts/build-themes.mjs --report   prints the contrast table
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);

export const THEMES = [
  { mode: 'dark', label: 'Visual Markdown Sand Dark', file: 'themes/visual-markdown-sand-dark.json', uiTheme: 'vs-dark' },
  { mode: 'light', label: 'Visual Markdown Sand Light', file: 'themes/visual-markdown-sand-light.json', uiTheme: 'vs' },
];

// Minimum contrast against the editor background. Body text 7:1, everything else that is read as text 4.5:1.
export const MIN_BODY = 7;
export const MIN_TEXT = 4.5;
// Inactive line numbers are chrome, not reading text. They stay quieter on purpose.
export const MIN_LINE_NUMBER = 3;

export function readTokens(source = readFileSync(new URL('style.less', root), 'utf8')) {
  const block = selector => {
    const start = source.indexOf(`${selector} {`);
    if (start < 0) throw new Error(`style.less: ${selector} block missing`);
    const body = source.slice(start, source.indexOf('}', start));
    return Object.fromEntries([...body.matchAll(/--vm-([\w-]+):\s*(#[0-9a-fA-F]{6})\s*;/g)].map(([, name, value]) => [name, value.toLowerCase()]));
  };
  const light = block(':root');
  return { light, dark: { ...light, ...block('body.vscode-dark') } };
}

const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const hex = values => `#${values.map(v => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('')}`;
// Same as CSS color-mix(in srgb, a, b t): t is the share of b.
export const mix = (a, b, t) => hex(rgb(a).map((v, i) => v * (1 - t) + rgb(b)[i] * t));
export const alpha = (color, a) => `${color}${Math.round(a * 255).toString(16).padStart(2, '0')}`;
const channel = v => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const luminance = color => { const [r, g, b] = rgb(color).map(channel); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export function contrast(a, b) {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}
// Moves a colour towards `toward` in small steps until it reaches the contrast, so derived colours keep their hue.
function ensure(color, bg, min, toward) {
  let out = color;
  for (let t = 0.04; contrast(out, bg) < min && t <= 1; t += 0.04) out = mix(color, toward, t);
  return out;
}

export function palette(t) {
  const bg = t.page;
  const read = (color, min = MIN_TEXT) => ensure(color, bg, min, t.text);
  const soft = (color, share) => read(mix(color, t.text, share));
  const p = {
    page: t.page, surface: t.surface, subtle: t.subtle, hover: t.hover, active: t.active,
    border: t.border, borderStrong: t['border-strong'],
    text: t.text, muted: read(t.muted), faint: t.faint,
    accent: t.accent, onAccent: t['on-accent'],
    success: t.success, warning: t.warning, danger: t.danger, info: t.info,
    violet: t.delegated, clay: t.p1, slate: t['kind-code'], gate: t['kind-gate'],
  };
  const dark = luminance(bg) < 0.2;
  // Syntax colours: each one is a token colour pulled a little towards the body text, so nothing shouts next to the sand.
  p.keyword = read(t.accent);
  p.heading = read(t.accent);
  p.fn = soft(t['kind-code'], dark ? 0.3 : 0.1);
  p.type = soft(t['kind-gate'], dark ? 0.3 : 0.1);
  p.string = soft(t.success, dark ? 0.35 : 0.15);
  p.number = soft(t.p1, dark ? 0.3 : 0.12);
  p.key = read(mix(t.accent, t.muted, dark ? 0.35 : 0.2));
  p.regex = read(t.warning);
  p.punct = read(mix(t.muted, t.text, 0.25));
  p.comment = p.muted;
  p.code = p.number;
  p.link = p.fn;
  p.lineNumber = ensure(t.faint, bg, MIN_LINE_NUMBER, t.muted);
  p.placeholder = ensure(t.faint, bg, MIN_LINE_NUMBER, t.muted);
  // Missing in style.less: a cyan for the terminal, mixed from the code slate and the success green.
  p.cyan = mix(t['kind-code'], t.success, 0.5);
  // Missing too: a tone for floating panels (quick open, menus, hovers, notifications).
  // It sits one step off the page so VS Code's frosted glass (workbench.modernUIFrostedGlass) has something to show,
  // and the glass panels get a little transparency on top of VS Code's own 92 %.
  p.overlay = dark ? mix(t.page, t.text, 0.1) : t.surface;
  p.overlayBorder = dark ? mix(t['border-strong'], t.text, 0.08) : t['border-strong'];
  p.glass = alpha(p.overlay, dark ? 0.9 : 0.88);
  p.overlaySelection = alpha(t.text, dark ? 0.09 : 0.06);
  // The sidebar is its own card, one warm step off the editor, with a visible edge. List states are a veil of
  // the text colour, so they read the same on the sidebar, on the editor and on panels.
  p.side = dark ? mix(t.page, t.text, 0.075) : t.subtle;
  p.sideBorder = t['border-strong'];
  p.listHover = alpha(t.text, dark ? 0.05 : 0.04);
  p.listInactive = alpha(t.text, dark ? 0.07 : 0.06);
  p.listActive = alpha(t.text, dark ? 0.1 : 0.08);
  // The activity bar belongs to the same card. Inactive icons keep 3:1 on it, the minimum for icons.
  p.sideIcon = ensure(t.faint, p.side, MIN_LINE_NUMBER, t.muted);
  p.dark = dark;
  return p;
}

function colors(p) {
  const shadow = p.dark ? '#00000066' : alpha(p.text, 0.08);
  const none = '#00000000';
  const brighten = c => (p.dark ? mix(c, p.text, 0.3) : mix(c, p.text, 0.2));
  return {
    foreground: p.text,
    descriptionForeground: p.muted,
    disabledForeground: p.faint,
    errorForeground: p.danger,
    focusBorder: alpha(p.accent, 0.55),
    'icon.foreground': p.muted,
    'selection.background': alpha(p.accent, 0.3),
    'widget.border': p.overlayBorder,
    'widget.shadow': shadow,
    'sash.hoverBorder': alpha(p.accent, 0.6),
    'textLink.foreground': p.link,
    'textLink.activeForeground': p.text,
    'textBlockQuote.background': p.subtle,
    'textBlockQuote.border': p.borderStrong,
    'textCodeBlock.background': p.subtle,
    'textPreformat.foreground': p.code,
    'textPreformat.background': p.subtle,
    'textSeparator.foreground': p.border,
    'window.activeBorder': p.border,
    'window.inactiveBorder': p.border,

    'titleBar.activeBackground': p.page,
    'titleBar.activeForeground': p.text,
    'titleBar.inactiveBackground': p.page,
    'titleBar.inactiveForeground': p.muted,
    'titleBar.border': p.border,
    'commandCenter.background': p.subtle,
    'commandCenter.foreground': p.muted,
    'commandCenter.activeBackground': p.hover,
    'commandCenter.activeForeground': p.text,
    'commandCenter.border': p.border,
    'commandCenter.inactiveBorder': p.border,
    'commandCenter.activeBorder': p.borderStrong,

    'activityBar.background': p.side,
    'activityBar.foreground': p.text,
    'activityBar.inactiveForeground': p.sideIcon,
    'activityBar.activeBorder': p.accent,
    'activityBar.activeBackground': none,
    'activityBar.border': p.side,
    'activityBarBadge.background': p.keyword,
    'activityBarBadge.foreground': p.onAccent,
    'activityBarTop.foreground': p.text,
    'activityBarTop.inactiveForeground': p.sideIcon,
    'activityBarTop.activeBorder': p.accent,

    'sideBar.background': p.side,
    'sideBar.foreground': p.text,
    'sideBar.border': p.sideBorder,
    'sideBarTitle.foreground': p.muted,
    'sideBarSectionHeader.background': p.side,
    'sideBarSectionHeader.foreground': p.muted,
    'sideBarSectionHeader.border': p.sideBorder,
    'sideBar.dropBackground': alpha(p.accent, 0.12),

    'list.activeSelectionBackground': p.listActive,
    'list.activeSelectionForeground': p.text,
    'list.activeSelectionIconForeground': p.text,
    'list.inactiveSelectionBackground': p.listInactive,
    'list.inactiveSelectionForeground': p.text,
    'list.hoverBackground': p.listHover,
    'list.hoverForeground': p.text,
    'list.focusBackground': p.listActive,
    'list.focusForeground': p.text,
    'list.focusOutline': alpha(p.accent, 0.5),
    'list.inactiveFocusOutline': none,
    'list.highlightForeground': p.keyword,
    'list.focusHighlightForeground': p.keyword,
    'list.dropBackground': alpha(p.accent, 0.12),
    'list.errorForeground': p.danger,
    'list.warningForeground': p.warning,
    'list.deemphasizedForeground': p.faint,
    'tree.indentGuidesStroke': p.borderStrong,
    'tree.inactiveIndentGuidesStroke': p.border,

    'editorGroup.border': p.border,
    'editorGroup.dropBackground': alpha(p.accent, 0.1),
    'editorGroupHeader.tabsBackground': p.page,
    'editorGroupHeader.tabsBorder': p.border,
    'editorGroupHeader.noTabsBackground': p.page,
    'editorGroupHeader.border': p.border,
    'tab.activeBackground': p.page,
    'tab.activeForeground': p.text,
    'tab.activeBorder': p.accent,
    'tab.activeBorderTop': none,
    'tab.inactiveBackground': p.page,
    'tab.inactiveForeground': p.muted,
    'tab.border': p.border,
    'tab.hoverBackground': p.hover,
    'tab.hoverForeground': p.text,
    'tab.unfocusedActiveBackground': p.page,
    'tab.unfocusedActiveForeground': p.muted,
    'tab.unfocusedActiveBorder': p.borderStrong,
    'tab.unfocusedInactiveForeground': p.muted,
    'tab.unfocusedHoverBackground': p.hover,
    'tab.activeModifiedBorder': p.accent,
    'tab.lastPinnedBorder': p.borderStrong,
    'breadcrumb.background': p.page,
    'breadcrumb.foreground': p.muted,
    'breadcrumb.focusForeground': p.text,
    'breadcrumb.activeSelectionForeground': p.text,
    'breadcrumbPicker.background': p.overlay,

    'editor.background': p.page,
    'editor.foreground': p.text,
    'editorLineNumber.foreground': p.lineNumber,
    'editorLineNumber.activeForeground': p.muted,
    'editorCursor.foreground': p.accent,
    'editor.selectionBackground': alpha(p.accent, p.dark ? 0.28 : 0.26),
    'editor.inactiveSelectionBackground': alpha(p.accent, 0.14),
    'editor.selectionHighlightBackground': alpha(p.accent, 0.14),
    'editor.wordHighlightBackground': alpha(p.text, 0.08),
    'editor.wordHighlightStrongBackground': alpha(p.accent, 0.18),
    'editor.findMatchBackground': alpha(p.warning, 0.45),
    'editor.findMatchHighlightBackground': alpha(p.warning, 0.2),
    'editor.findMatchBorder': p.warning,
    'editor.findRangeHighlightBackground': alpha(p.text, 0.05),
    'editor.lineHighlightBackground': p.subtle,
    'editor.lineHighlightBorder': none,
    'editor.rangeHighlightBackground': alpha(p.accent, 0.08),
    'editor.foldBackground': alpha(p.accent, 0.06),
    'editorWhitespace.foreground': p.borderStrong,
    'editorIndentGuide.background1': p.border,
    'editorIndentGuide.activeBackground1': p.borderStrong,
    'editorRuler.foreground': p.border,
    'editorBracketMatch.background': alpha(p.accent, 0.15),
    'editorBracketMatch.border': alpha(p.accent, 0.5),
    'editorBracketHighlight.foreground1': p.punct,
    'editorBracketHighlight.foreground2': p.keyword,
    'editorBracketHighlight.foreground3': p.fn,
    'editorBracketHighlight.foreground4': p.punct,
    'editorBracketHighlight.foreground5': p.keyword,
    'editorBracketHighlight.foreground6': p.fn,
    'editorBracketHighlight.unexpectedBracket.foreground': p.danger,
    'editorCodeLens.foreground': p.muted,
    'editorLink.activeForeground': p.accent,
    'editorError.foreground': p.danger,
    'editorWarning.foreground': p.warning,
    'editorInfo.foreground': p.slate,
    'editorHint.foreground': p.muted,
    'editorUnnecessaryCode.opacity': '#000000a0',
    'editorGutter.background': p.page,
    'editorGutter.addedBackground': p.success,
    'editorGutter.modifiedBackground': p.warning,
    'editorGutter.deletedBackground': p.danger,
    'editorGutter.foldingControlForeground': p.muted,
    'editorOverviewRuler.border': p.border,
    'editorOverviewRuler.addedForeground': alpha(p.success, 0.6),
    'editorOverviewRuler.modifiedForeground': alpha(p.warning, 0.6),
    'editorOverviewRuler.deletedForeground': alpha(p.danger, 0.6),
    'editorOverviewRuler.errorForeground': p.danger,
    'editorOverviewRuler.warningForeground': p.warning,
    'editorOverviewRuler.findMatchForeground': alpha(p.warning, 0.7),
    'editorOverviewRuler.selectionHighlightForeground': alpha(p.accent, 0.5),
    'editorWidget.background': p.overlay,
    'editorWidget.foreground': p.text,
    'editorWidget.border': p.overlayBorder,
    'editorSuggestWidget.background': p.overlay,
    'editorSuggestWidget.border': p.overlayBorder,
    'editorSuggestWidget.foreground': p.text,
    'editorSuggestWidget.selectedBackground': p.overlaySelection,
    'editorSuggestWidget.selectedForeground': p.text,
    'editorSuggestWidget.highlightForeground': p.keyword,
    'editorSuggestWidget.focusHighlightForeground': p.keyword,
    'editorHoverWidget.background': p.glass,
    'editorHoverWidget.border': p.overlayBorder,
    'editorStickyScroll.background': p.page,
    'editorStickyScrollHover.background': p.hover,
    'editorStickyScroll.shadow': shadow,
    'editorInlayHint.background': alpha(p.muted, 0.12),
    'editorInlayHint.foreground': p.muted,
    'editorMarkerNavigation.background': p.overlay,
    'peekView.border': alpha(p.accent, 0.5),
    'peekViewEditor.background': p.surface,
    'peekViewEditorGutter.background': p.surface,
    'peekViewEditor.matchHighlightBackground': alpha(p.warning, 0.3),
    'peekViewResult.background': p.page,
    'peekViewResult.selectionBackground': p.active,
    'peekViewResult.matchHighlightBackground': alpha(p.warning, 0.3),
    'peekViewTitle.background': p.surface,
    'peekViewTitleLabel.foreground': p.text,
    'peekViewTitleDescription.foreground': p.muted,
    'minimap.background': p.page,
    'minimapSlider.background': alpha(p.text, 0.06),
    'minimapSlider.hoverBackground': alpha(p.text, 0.1),
    'minimapSlider.activeBackground': alpha(p.text, 0.14),
    'scrollbar.shadow': none,
    'scrollbarSlider.background': alpha(p.text, 0.1),
    'scrollbarSlider.hoverBackground': alpha(p.text, 0.16),
    'scrollbarSlider.activeBackground': alpha(p.text, 0.22),

    'input.background': p.surface,
    'input.border': p.borderStrong,
    'input.foreground': p.text,
    'input.placeholderForeground': p.placeholder,
    'inputOption.activeBackground': alpha(p.accent, 0.18),
    'inputOption.activeBorder': alpha(p.accent, 0.6),
    'inputOption.activeForeground': p.text,
    'inputValidation.errorBackground': p.surface,
    'inputValidation.errorBorder': p.danger,
    'inputValidation.warningBackground': p.surface,
    'inputValidation.warningBorder': p.warning,
    'inputValidation.infoBackground': p.surface,
    'inputValidation.infoBorder': p.slate,
    'dropdown.background': p.surface,
    'dropdown.listBackground': p.surface,
    'dropdown.border': p.borderStrong,
    'dropdown.foreground': p.text,
    'checkbox.background': p.surface,
    'checkbox.border': p.borderStrong,
    'checkbox.foreground': p.text,
    'button.background': p.keyword,
    'button.foreground': p.onAccent,
    'button.hoverBackground': p.dark ? mix(p.keyword, p.text, 0.25) : mix(p.keyword, p.text, 0.2),
    'button.border': none,
    'button.separator': alpha(p.onAccent, 0.4),
    'button.secondaryBackground': p.active,
    'button.secondaryForeground': p.text,
    'button.secondaryHoverBackground': p.borderStrong,
    'badge.background': p.active,
    'badge.foreground': p.text,
    'progressBar.background': p.accent,
    'quickInput.background': p.glass,
    'quickInput.foreground': p.text,
    'quickInputTitle.background': p.overlaySelection,
    'quickInputList.focusBackground': p.overlaySelection,
    'quickInputList.focusForeground': p.text,
    'pickerGroup.border': p.border,
    'pickerGroup.foreground': p.keyword,
    'keybindingLabel.background': p.subtle,
    'keybindingLabel.foreground': p.text,
    'keybindingLabel.border': p.border,
    'keybindingLabel.bottomBorder': p.borderStrong,
    'menu.background': p.glass,
    'menu.foreground': p.text,
    'menu.selectionBackground': p.overlaySelection,
    'menu.selectionForeground': p.text,
    'menu.separatorBackground': p.border,
    'menu.border': p.overlayBorder,
    'menubar.selectionBackground': p.hover,
    'menubar.selectionForeground': p.text,

    'panel.background': p.page,
    'panel.border': p.border,
    'panel.dropBorder': p.accent,
    'panelTitle.activeForeground': p.text,
    'panelTitle.activeBorder': p.accent,
    'panelTitle.inactiveForeground': p.muted,
    'panelSection.border': p.border,
    'panelSectionHeader.background': p.page,
    'panelInput.border': p.borderStrong,
    'outputView.background': p.page,

    'terminal.background': p.page,
    'terminal.foreground': p.text,
    'terminal.border': p.border,
    'terminal.selectionBackground': alpha(p.accent, 0.28),
    'terminal.inactiveSelectionBackground': alpha(p.accent, 0.14),
    'terminal.findMatchBackground': alpha(p.warning, 0.45),
    'terminal.findMatchHighlightBackground': alpha(p.warning, 0.2),
    'terminalCursor.foreground': p.accent,
    'terminal.ansiBlack': p.dark ? p.borderStrong : p.text,
    'terminal.ansiBrightBlack': p.dark ? p.lineNumber : p.muted,
    'terminal.ansiRed': p.danger,
    'terminal.ansiBrightRed': brighten(p.danger),
    'terminal.ansiGreen': p.success,
    'terminal.ansiBrightGreen': brighten(p.success),
    'terminal.ansiYellow': p.warning,
    'terminal.ansiBrightYellow': brighten(p.warning),
    'terminal.ansiBlue': p.slate,
    'terminal.ansiBrightBlue': brighten(p.slate),
    'terminal.ansiMagenta': p.violet,
    'terminal.ansiBrightMagenta': brighten(p.violet),
    'terminal.ansiCyan': p.cyan,
    'terminal.ansiBrightCyan': brighten(p.cyan),
    'terminal.ansiWhite': p.dark ? mix(p.text, p.muted, 0.5) : p.faint,
    'terminal.ansiBrightWhite': p.dark ? p.text : p.borderStrong,
    'terminalCommandDecoration.defaultBackground': p.faint,
    'terminalCommandDecoration.successBackground': p.success,
    'terminalCommandDecoration.errorBackground': p.danger,

    'statusBar.background': p.page,
    'statusBar.foreground': p.muted,
    'statusBar.border': p.border,
    'statusBar.focusBorder': alpha(p.accent, 0.55),
    'statusBar.noFolderBackground': p.page,
    'statusBar.noFolderForeground': p.muted,
    'statusBar.debuggingBackground': mix(p.page, p.warning, 0.22),
    'statusBar.debuggingForeground': p.text,
    'statusBar.debuggingBorder': p.warning,
    'statusBarItem.hoverBackground': p.hover,
    'statusBarItem.hoverForeground': p.text,
    'statusBarItem.activeBackground': p.active,
    'statusBarItem.remoteBackground': p.page,
    'statusBarItem.remoteForeground': p.keyword,
    'statusBarItem.remoteHoverBackground': p.hover,
    'statusBarItem.prominentBackground': p.active,
    'statusBarItem.prominentForeground': p.text,
    'statusBarItem.prominentHoverBackground': p.borderStrong,
    'statusBarItem.errorBackground': mix(p.page, p.danger, 0.25),
    'statusBarItem.errorForeground': p.text,
    'statusBarItem.warningBackground': mix(p.page, p.warning, 0.25),
    'statusBarItem.warningForeground': p.text,

    'notifications.background': p.glass,
    'notifications.foreground': p.text,
    'notifications.border': p.overlayBorder,
    'notificationCenterHeader.background': p.overlay,
    'notificationCenterHeader.foreground': p.text,
    'notificationToast.border': p.overlayBorder,
    'notificationLink.foreground': p.link,
    'notificationsErrorIcon.foreground': p.danger,
    'notificationsWarningIcon.foreground': p.warning,
    'notificationsInfoIcon.foreground': p.slate,
    'banner.background': p.subtle,
    'banner.foreground': p.text,
    'banner.iconForeground': p.accent,

    'gitDecoration.addedResourceForeground': p.dark ? p.success : read(p, p.success),
    'gitDecoration.untrackedResourceForeground': p.dark ? p.success : read(p, p.success),
    'gitDecoration.modifiedResourceForeground': read(p, p.warning),
    'gitDecoration.stageModifiedResourceForeground': read(p, p.warning),
    'gitDecoration.deletedResourceForeground': read(p, p.danger),
    'gitDecoration.stageDeletedResourceForeground': read(p, p.danger),
    'gitDecoration.renamedResourceForeground': read(p, p.slate),
    'gitDecoration.conflictingResourceForeground': read(p, p.clay),
    'gitDecoration.submoduleResourceForeground': read(p, p.gate),
    'gitDecoration.ignoredResourceForeground': p.faint,

    'diffEditor.insertedTextBackground': alpha(p.success, 0.18),
    'diffEditor.removedTextBackground': alpha(p.danger, 0.18),
    'diffEditor.insertedLineBackground': alpha(p.success, 0.08),
    'diffEditor.removedLineBackground': alpha(p.danger, 0.08),
    'diffEditor.border': p.border,
    'diffEditor.diagonalFill': p.border,
    'merge.currentHeaderBackground': alpha(p.success, 0.3),
    'merge.currentContentBackground': alpha(p.success, 0.12),
    'merge.incomingHeaderBackground': alpha(p.slate, 0.3),
    'merge.incomingContentBackground': alpha(p.slate, 0.12),

    'debugToolBar.background': p.overlay,
    'debugToolBar.border': p.border,
    'welcomePage.tileBackground': p.surface,
    'welcomePage.tileHoverBackground': p.hover,
    'welcomePage.tileBorder': p.border,
    'walkThrough.embeddedEditorBackground': p.surface,
    'settings.headerForeground': p.text,
    'settings.modifiedItemIndicator': p.accent,
    'settings.focusedRowBackground': p.hover,
    'settings.rowHoverBackground': p.subtle,
    'settings.dropdownBackground': p.surface,
    'settings.textInputBackground': p.surface,
    'settings.numberInputBackground': p.surface,
    'extensionButton.prominentBackground': p.keyword,
    'extensionButton.prominentForeground': p.onAccent,
    'extensionButton.prominentHoverBackground': p.dark ? mix(p.keyword, p.text, 0.25) : mix(p.keyword, p.text, 0.2),
    'charts.foreground': p.text,
    'charts.lines': p.muted,
    'charts.red': p.danger,
    'charts.blue': p.slate,
    'charts.yellow': p.warning,
    'charts.orange': p.clay,
    'charts.green': p.success,
    'charts.purple': p.violet,
  };
}

function read(p, color) {
  return ensure(color, p.page, MIN_TEXT, p.text);
}

function tokenColors(p) {
  const rule = (name, scope, foreground, fontStyle) => ({ name, scope, settings: { ...(foreground && { foreground }), ...(fontStyle !== undefined && { fontStyle }) } });
  return [
    // General
    rule('Comments', ['comment', 'punctuation.definition.comment', 'string.comment'], p.comment, 'italic'),
    rule('Doc comment tags', ['comment.block.documentation storage.type', 'comment.block.documentation entity.name.type', 'storage.type.class.jsdoc', 'punctuation.definition.block.tag.jsdoc'], p.muted, 'italic'),
    rule('Keywords', ['keyword', 'storage', 'storage.type', 'storage.modifier', 'keyword.control', 'variable.language.this', 'variable.language.self', 'variable.language.super'], p.keyword),
    rule('Operators', ['keyword.operator', 'keyword.operator.assignment', 'keyword.operator.arithmetic', 'keyword.operator.logical', 'keyword.operator.comparison', 'keyword.operator.relational', 'keyword.operator.ternary', 'keyword.operator.spread', 'keyword.operator.rest'], p.punct),
    rule('Word operators', ['keyword.operator.new', 'keyword.operator.expression', 'keyword.operator.typeof', 'keyword.operator.instanceof', 'keyword.operator.word', 'keyword.operator.logical.python'], p.keyword),
    rule('Punctuation', ['punctuation', 'meta.brace', 'punctuation.separator', 'punctuation.terminator', 'punctuation.accessor', 'meta.delimiter'], p.punct),
    rule('Strings', ['string', 'string.quoted', 'string.template', 'punctuation.definition.string'], p.string),
    rule('Template expression', ['punctuation.definition.template-expression', 'punctuation.section.embedded'], p.keyword),
    rule('Template inner', ['meta.template.expression', 'meta.embedded.line'], p.text),
    rule('Escapes and regex', ['constant.character.escape', 'string.regexp', 'constant.other.character-class.regexp', 'keyword.operator.quantifier.regexp'], p.regex),
    rule('Numbers and constants', ['constant.numeric', 'constant.language', 'constant.character', 'constant.other', 'support.constant', 'variable.other.constant.property', 'keyword.other.unit'], p.number),
    rule('Variables', ['variable', 'variable.other', 'variable.parameter', 'meta.definition.variable', 'support.variable'], p.text),
    rule('Properties', ['variable.other.property', 'variable.other.object.property', 'meta.object-literal.key', 'support.type.property-name', 'entity.name.tag.yaml', 'support.type.property-name.json', 'entity.other.attribute-name'], p.key),
    rule('Functions', ['entity.name.function', 'support.function', 'meta.function-call entity.name.function', 'variable.function', 'meta.function-call.generic', 'support.function.builtin', 'entity.name.function.decorator'], p.fn),
    rule('Types and classes', ['entity.name.type', 'entity.name.class', 'entity.other.inherited-class', 'support.class', 'support.type', 'entity.name.namespace', 'storage.type.primitive', 'entity.name.type.module', 'support.type.primitive'], p.type),
    rule('Decorators', ['meta.decorator', 'punctuation.decorator', 'entity.name.function.decorator.python', 'meta.function.decorator.python'], p.type),
    rule('Tags', ['entity.name.tag', 'meta.tag.sgml', 'punctuation.definition.tag'], p.keyword),
    rule('Tag punctuation', ['punctuation.definition.tag.begin', 'punctuation.definition.tag.end'], p.punct),
    rule('Invalid', ['invalid', 'invalid.illegal'], p.danger),
    rule('Deprecated', ['invalid.deprecated'], p.muted, 'strikethrough'),

    // Markdown, where most of the writing happens
    rule('Markdown headings', ['markup.heading', 'entity.name.section.markdown', 'markup.heading.setext'], p.heading, 'bold'),
    rule('Markdown heading marks', ['punctuation.definition.heading.markdown', 'markup.heading.setext punctuation'], p.muted, ''),
    rule('Markdown bold', ['markup.bold', 'markup.bold punctuation'], p.text, 'bold'),
    rule('Markdown italic', ['markup.italic', 'markup.italic punctuation'], p.text, 'italic'),
    rule('Markdown bold italic', ['markup.bold markup.italic', 'markup.italic markup.bold'], p.text, 'bold italic'),
    rule('Markdown strike', ['markup.strikethrough'], p.muted, 'strikethrough'),
    rule('Markdown emphasis marks', ['punctuation.definition.bold.markdown', 'punctuation.definition.italic.markdown', 'punctuation.definition.strikethrough.markdown'], p.muted),
    rule('Markdown link text', ['string.other.link.title.markdown', 'string.other.link.description.markdown', 'string.other.link.description.title.markdown', 'meta.link.inline.markdown string.other.link', 'constant.other.reference.link.markdown'], p.link),
    rule('Markdown link url', ['markup.underline.link', 'markup.underline.link.markdown', 'markup.underline.link.image.markdown', 'meta.link.reference.def.markdown markup.underline.link'], p.muted, 'underline'),
    rule('Markdown link marks', ['punctuation.definition.link.title.begin.markdown', 'punctuation.definition.link.title.end.markdown', 'punctuation.definition.metadata.markdown', 'punctuation.definition.link.markdown', 'punctuation.definition.string.begin.markdown', 'punctuation.definition.string.end.markdown', 'punctuation.definition.constant.markdown'], p.muted),
    rule('Markdown inline code', ['markup.inline.raw', 'markup.inline.raw.string.markdown'], p.code),
    rule('Markdown inline code ticks', ['punctuation.definition.raw.markdown', 'markup.inline.raw punctuation.definition.raw'], p.muted),
    rule('Markdown fenced code', ['markup.fenced_code.block.markdown', 'markup.raw.block.markdown'], p.text),
    rule('Markdown fence', ['punctuation.definition.markdown', 'markup.fenced_code.block.markdown punctuation.definition.markdown'], p.muted),
    rule('Markdown fence language', ['fenced_code.block.language', 'fenced_code.block.language.markdown', 'fenced_code.block.language.attributes.markdown'], p.keyword, 'bold'),
    rule('Markdown list marks', ['punctuation.definition.list.begin.markdown', 'markup.list.numbered punctuation.definition.list', 'beginning.punctuation.definition.list.markdown'], p.keyword),
    rule('Markdown task boxes', ['markup.list.unnumbered.markdown constant.language', 'punctuation.definition.list.task'], p.keyword),
    rule('Markdown quote', ['markup.quote', 'markup.quote.markdown'], p.muted, 'italic'),
    rule('Markdown quote mark', ['punctuation.definition.quote.begin.markdown', 'beginning.punctuation.definition.quote.markdown'], p.keyword, ''),
    rule('Markdown rule', ['meta.separator.markdown', 'meta.separator'], p.muted),
    rule('Markdown tables', ['punctuation.separator.table.markdown', 'markup.table punctuation', 'punctuation.definition.table'], p.muted),
    rule('Markdown html', ['text.html.markdown meta.tag', 'text.html.markdown entity.name.tag'], p.keyword),
    rule('Markdown escapes', ['constant.character.escape.markdown'], p.muted),
    rule('Markdown math', ['markup.math', 'meta.embedded.math.markdown'], p.number),
    rule('Frontmatter', ['meta.embedded.block.frontmatter', 'markup.raw.yaml.front-matter'], p.text),
    rule('Frontmatter fence', ['punctuation.definition.tag.begin.frontmatter', 'punctuation.definition.tag.end.frontmatter', 'meta.embedded.block.frontmatter punctuation.definition.tag', 'comment.block.frontmatter'], p.muted),

    // YAML
    rule('YAML keys', ['entity.name.tag.yaml', 'meta.mapping.key.yaml string', 'meta.embedded.block.frontmatter entity.name.tag'], p.key),
    rule('YAML plain values', ['string.unquoted.plain.out.yaml', 'string.unquoted.yaml'], p.text),
    rule('YAML anchors', ['entity.name.type.anchor.yaml', 'variable.other.alias.yaml', 'punctuation.definition.anchor.yaml', 'punctuation.definition.alias.yaml'], p.type),
    rule('YAML document', ['entity.other.document.begin.yaml', 'punctuation.definition.block.sequence.item.yaml'], p.keyword),

    // JSON
    rule('JSON keys', ['support.type.property-name.json', 'support.type.property-name.json punctuation.support.type.property-name', 'meta.structure.dictionary.key.json string'], p.key),
    rule('JSON nested keys', ['source.json meta.structure.dictionary.json meta.structure.dictionary.value.json meta.structure.dictionary.json support.type.property-name.json'], p.fn),

    // Shell
    rule('Shell variables', ['variable.other.normal.shell', 'variable.other.positional.shell', 'variable.other.special.shell', 'punctuation.definition.variable.shell', 'variable.other.bracket.shell'], p.type),
    rule('Shell commands', ['entity.name.command.shell', 'support.function.builtin.shell'], p.fn),
    rule('Shell options', ['constant.other.option', 'string.unquoted.argument.shell constant.other.option'], p.number),

    // Python
    rule('Python self', ['variable.parameter.function.language.special.self.python', 'variable.language.special.self.python'], p.keyword, 'italic'),
    rule('Python f-string', ['constant.character.format.placeholder.other.python', 'meta.fstring.python constant'], p.regex),
    rule('Python builtins', ['support.function.builtin.python', 'support.type.python'], p.fn),

    // CSS and Less (style.less lives here too)
    rule('CSS properties', ['support.type.property-name.css', 'support.type.property-name.less', 'meta.property-name'], p.key),
    rule('CSS values', ['support.constant.property-value', 'support.constant.color', 'constant.other.color'], p.number),
    rule('CSS selectors', ['entity.other.attribute-name.class.css', 'entity.other.attribute-name.id.css', 'entity.name.tag.css', 'entity.other.attribute-name.pseudo-class.css'], p.fn),
    rule('CSS variables', ['variable.css', 'variable.argument.css', 'support.type.custom-property'], p.type),

    // Diff and git
    rule('Diff inserted', ['markup.inserted', 'meta.diff.header.to-file', 'punctuation.definition.inserted'], p.dark ? p.success : read(p, p.success)),
    rule('Diff deleted', ['markup.deleted', 'meta.diff.header.from-file', 'punctuation.definition.deleted'], read(p, p.danger)),
    rule('Diff changed', ['markup.changed', 'punctuation.definition.changed'], read(p, p.warning)),
    rule('Diff range', ['meta.diff.range', 'meta.diff.header'], p.muted),
  ];
}

function semanticTokenColors(p) {
  return {
    comment: { foreground: p.comment, italic: true },
    keyword: p.keyword,
    string: p.string,
    number: p.number,
    regexp: p.regex,
    operator: p.punct,
    namespace: p.type,
    type: p.type,
    class: p.type,
    interface: p.type,
    enum: p.type,
    struct: p.type,
    typeParameter: p.type,
    function: p.fn,
    method: p.fn,
    macro: p.fn,
    decorator: p.type,
    variable: p.text,
    'variable.readonly': p.text,
    'variable.defaultLibrary': p.type,
    'variable.readonly.defaultLibrary': p.number,
    parameter: p.text,
    property: p.key,
    'property.readonly': p.key,
    enumMember: p.number,
    event: p.key,
    label: p.muted,
    selfParameter: { foreground: p.keyword, italic: true },
    '*.deprecated': { strikethrough: true },
  };
}

export function buildTheme(theme, tokens = readTokens()) {
  const p = palette(tokens[theme.mode]);
  return {
    $schema: 'vscode://schemas/color-theme',
    name: theme.label,
    type: theme.mode,
    semanticHighlighting: true,
    colors: colors(p),
    tokenColors: tokenColors(p),
    semanticTokenColors: semanticTokenColors(p),
  };
}

export const serialize = theme => `${JSON.stringify(theme, null, 2)}\n`;

// The reading colours with their contrast against the editor background, also used by the test.
export function contrastReport(tokens = readTokens()) {
  return THEMES.map(theme => {
    const p = palette(tokens[theme.mode]);
    const rows = [
      ['Fließtext', p.text, MIN_BODY],
      ['Gedämpft und Kommentare', p.muted, MIN_TEXT],
      ['Schlüsselwörter, Überschriften', p.keyword, MIN_TEXT],
      ['Strings', p.string, MIN_TEXT],
      ['Zahlen, Inline-Code', p.number, MIN_TEXT],
      ['Funktionen, Links', p.fn, MIN_TEXT],
      ['Typen', p.type, MIN_TEXT],
      ['Schlüssel (YAML, JSON)', p.key, MIN_TEXT],
      ['Regex, Escapes', p.regex, MIN_TEXT],
      ['Satzzeichen', p.punct, MIN_TEXT],
      ['Zeilennummern', p.lineNumber, MIN_LINE_NUMBER],
      // Floating panels: measured on their own tone, before the glass lets the content behind shine through.
      ['Text in der Seitenleiste', p.text, MIN_BODY, p.side],
      ['Gedämpft in der Seitenleiste', p.muted, MIN_TEXT, p.side],
      ['Inaktive Icons links', p.sideIcon, MIN_LINE_NUMBER, p.side],
      ['Text auf Overlays', p.text, MIN_BODY, p.overlay],
      ['Gedämpft auf Overlays', p.muted, MIN_TEXT, p.overlay],
      ['Treffer auf Overlays (Sand)', p.keyword, MIN_TEXT, p.overlay],
    ].map(([name, color, min, bg = p.page]) => ({ name, color, min, bg, ratio: contrast(color, bg) }));
    return { theme: theme.label, background: p.page, rows };
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const tokens = readTokens();
  if (process.argv.includes('--report')) {
    for (const { theme, background, rows } of contrastReport(tokens)) {
      console.log(`\n${theme} (Hintergrund ${background})`);
      for (const row of rows) console.log(`  ${row.name.padEnd(32)} ${row.color} auf ${row.bg}  ${row.ratio.toFixed(2)}:1  (min ${row.min})`);
    }
  } else {
    mkdirSync(new URL('themes/', root), { recursive: true });
    for (const theme of THEMES) {
      writeFileSync(new URL(theme.file, root), serialize(buildTheme(theme, tokens)));
      console.log(`wrote ${theme.file}`);
    }
  }
}
