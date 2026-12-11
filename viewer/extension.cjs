const vscode = require('vscode');
const path = require('node:path');
const { appendFile, mkdir, stat, writeFile } = require('node:fs/promises');
const { randomBytes } = require('node:crypto');

// Feedback from the viewer lands next to the skill it should improve; see skills/visual-markdown-feedback.
const feedbackInbox = path.join(__dirname, '..', 'feedback', 'inbox.jsonl');

// Canvas files open in the viewer by default; any other Markdown file can be reopened in it.
const viewType = 'visualMarkdown.canvas';
const documentViewType = 'visualMarkdown.document';
let renderer;
function getRenderer() {
  renderer ??= Promise.all([import('../src/viewer/canvas.js'), import('../src/viewer/page.js'), import('../src/viewer/edit.js'), import('../src/viewer/pdf.js'), import('../src/links.js')])
    .then(([canvas, page, edit, pdf, links]) => ({ ...canvas, ...page, ...edit, ...pdf, ...links }));
  return renderer;
}

async function showSource(file, line) {
  const document = await vscode.workspace.openTextDocument(vscode.Uri.file(file));
  const options = { viewColumn: vscode.ViewColumn.Beside, preview: false };
  if (line) {
    const position = new vscode.Position(Math.min(line, document.lineCount) - 1, 0);
    options.selection = new vscode.Range(position, position);
  }
  await vscode.window.showTextDocument(document, options);
}

class CanvasEditor {
  async resolveCustomTextEditor(document, panel) {
    if (document.uri.scheme !== 'file') {
      vscode.window.showErrorMessage('Diese Canvas-Ansicht erwartet lokale Dateien.');
      return;
    }

    panel.webview.options = { enableScripts: true, localResourceRoots: [] };
    const file = document.uri.fsPath;
    const folder = path.dirname(file);
    const workspace = vscode.workspace.getWorkspaceFolder(document.uri)?.uri.fsPath ?? folder;
    const { loadCanvas, loadDocument, renderPage, renderPrint, printPdf, canvasContent, moveListItem, setWorkflow, setStepWorkflow, setStepPriority, linkedPoint, stepItem, externalUrl } = await getRenderer();
    const disposables = [];
    const watchers = new Map();
    let active = true;
    let model;
    let timeout;
    let rendering = false;
    let requested = false;
    let ready = false;
    let initialized = false;
    const read = () => loadCanvas(file, { workspace, cached: model?.diagrams });
    // Scroll sync with the text editor: whichever side moved last leads, the echo from the other side is ignored.
    let quietUntil = 0;
    const textEditors = () => vscode.window.visibleTextEditors.filter(candidate => candidate.document.uri.fsPath === file);

    function schedule() {
      clearTimeout(timeout);
      timeout = setTimeout(refresh, 90);
    }

    function watch(directory, deep = false) {
      if (watchers.has(directory)) return;
      const files = '*.{md,png,jpg,jpeg,webp,gif,svg}';
      const watcher = vscode.workspace.createFileSystemWatcher(
        new vscode.RelativePattern(vscode.Uri.file(directory), deep ? '**/' + files : files),
      );
      watchers.set(directory, watcher);
      disposables.push(watcher, watcher.onDidChange(schedule), watcher.onDidCreate(schedule), watcher.onDidDelete(schedule));
    }

    // Writes an edit from the viewer into a Markdown file and saves it; the save triggers the refresh.
    async function write(target, change) {
      const text = target.getText();
      const next = change(text);
      if (next == null || next === text) {
        updateView();
        return;
      }
      const edit = new vscode.WorkspaceEdit();
      edit.replace(target.uri, new vscode.Range(target.positionAt(0), target.positionAt(text.length)), next);
      if (!await vscode.workspace.applyEdit(edit)) throw new Error('Die Änderung ließ sich nicht schreiben.');
      await target.save();
    }

    const points = () => model?.groups.flatMap(group => group.points) ?? [];
    function pointOf(href) {
      if (/^(?:[\w+.-]+:|[/\\#])/.test(href)) return undefined;
      let name;
      try { name = decodeURIComponent(href.split(/[?#]/, 1)[0]); } catch { return undefined; }
      const target = path.resolve(folder, name);
      return points().find(point => point.path === target)?.id;
    }

    function updateView() {
      if (model && ready) panel.webview.postMessage({ type: 'update', content: canvasContent(model, { includeSource: true }) });
    }

    async function refresh() {
      if (!active) return;
      requested = true;
      if (rendering) return;
      rendering = true;
      try {
        while (requested && active) {
          requested = false;
          try {
            const next = await read();
            if (!active) return;
            model = next;
            for (const dependency of model.dependencies) watch(path.dirname(dependency));
            if (!initialized) {
              const html = await renderPage(model, { includeSource: true });
              if (!active) return;
              panel.webview.html = html;
              initialized = true;
            } else if (!requested) updateView();
          } catch (error) {
            if (!active) return;
            if (ready) panel.webview.postMessage({ type: 'error', message: error.message });
            else vscode.window.showErrorMessage(error.message);
          }
        }
      } finally {
        rendering = false;
      }
    }

    disposables.push(panel.webview.onDidReceiveMessage(async message => {
      try {
        if (message.type === 'ready') {
          ready = true;
          updateView();
        } else if (['source', 'sourceFolder', 'sourcePath'].includes(message.type)) {
          const point = points().find(candidate => candidate.id === message.pointId);
          if (message.pointId && !point) return;
          const sourceFile = point?.path ?? file;
          if (message.type === 'sourceFolder') {
            await vscode.commands.executeCommand('revealFileInOS', vscode.Uri.file(sourceFile));
          } else if (message.type === 'sourcePath') {
            try {
              await vscode.env.clipboard.writeText(sourceFile);
              panel.webview.postMessage({ type: 'sourcePathCopied', ok: true });
            } catch {
              panel.webview.postMessage({ type: 'sourcePathCopied', ok: false });
            }
          } else {
            await showSource(sourceFile, point?.line);
          }
        } else if (message.type === 'move') {
          const point = points().find(candidate => candidate.id === message.id);
          await write(document, text => moveListItem(text, message, point?.kind === 'step' ? stepItem : linkedPoint(pointOf)));
        } else if (message.type === 'workflow') {
          const point = points().find(candidate => candidate.id === message.pointId);
          if (point?.kind === 'step') await write(document, text => setStepWorkflow(text, point.id, message.workflow));
          else if (point) await write(await vscode.workspace.openTextDocument(vscode.Uri.file(point.path)), text => setWorkflow(text, message.workflow));
        } else if (message.type === 'priority') {
          const point = points().find(candidate => candidate.id === message.pointId);
          if (point?.kind === 'step') await write(document, text => setStepPriority(text, point.id, message.priority));
        } else if (message.type === 'open') {
          let name;
          try { name = decodeURIComponent(String(message.href).split(/[?#]/, 1)[0]); } catch { return; }
          const target = vscode.Uri.file(path.resolve(folder, name));
          if (!/\.md$/i.test(target.fsPath)) return;
          await vscode.commands.executeCommand('vscode.openWith', target, /\.canvas\.md$/i.test(target.fsPath) ? viewType : documentViewType);
        } else if (message.type === 'scroll') {
          if (!panel.visible) return;
          const line = Math.max(0, Math.min(document.lineCount - 1, Number(message.line) - 1));
          const editors = textEditors();
          if (!editors.length) return;
          quietUntil = Date.now() + 300;
          for (const candidate of editors) {
            candidate.revealRange(new vscode.Range(line, 0, line, 0), vscode.TextEditorRevealType.AtTop);
          }
        } else if (message.type === 'openExternalLink') {
          if (externalUrl(message.href)) await vscode.env.openExternal(vscode.Uri.parse(message.href));
        } else if (message.type === 'copyExternalLink') {
          if (typeof message.text !== 'string') return;
          try {
            await vscode.env.clipboard.writeText(message.text);
            panel.webview.postMessage({ type: 'externalLinkCopied', ok: true });
          } catch {
            panel.webview.postMessage({ type: 'externalLinkCopied', ok: false });
          }
        } else if (message.type === 'copyLink') {
          // A Markdown link from the workspace root, the way agents and other documents point at a section.
          const relative = path.relative(workspace, file).split(path.sep).join('/');
          const anchor = String(message.id ?? '').replace(/^punkt-canvas--/, '');
          const generated = /^abschnitt-\d+$/.test(anchor);
          await vscode.env.clipboard.writeText(`[${message.title}](${relative}${generated ? '' : '#' + anchor})`);
        } else if (message.type === 'feedback') {
          const note = message.note ?? {};
          const entry = {
            id: new Date().toISOString().slice(0, 10) + '-' + randomBytes(3).toString('hex'),
            at: new Date().toISOString(),
            file: path.relative(workspace, file).split(path.sep).join('/'),
            path: file,
            line: note.line ?? null,
            document: note.title ?? '',
            point: note.pointId ?? null,
            section: note.section ?? '',
            kind: note.kind ?? 'block',
            classes: note.classes ?? '',
            excerpt: note.excerpt ?? '',
            comment: String(note.comment ?? '').trim(),
            status: 'open',
          };
          if (!entry.comment) return;
          await mkdir(path.dirname(feedbackInbox), { recursive: true });
          await appendFile(feedbackInbox, JSON.stringify(entry) + '\n', 'utf8');
        } else if (message.type === 'pdf') {
          const target = await vscode.window.showSaveDialog({
            defaultUri: vscode.Uri.file(file.replace(/(\.canvas)?\.md$/i, '') + '.pdf'),
            filters: { PDF: ['pdf'] },
          });
          if (!target) return;
          await vscode.window.withProgress({ location: vscode.ProgressLocation.Notification, title: 'PDF wird erstellt …' },
            async () => printPdf(await renderPrint(await loadDocument(file, { workspace })), target.fsPath));
          await vscode.env.openExternal(target);
        } else if (message.type === 'export') {
          const target = await vscode.window.showSaveDialog({
            defaultUri: vscode.Uri.file(file.replace(/\.canvas\.md$/, '.html')),
            filters: { HTML: ['html'] },
          });
          if (!target) return;
          await writeFile(target.fsPath, await renderPage(await read()), 'utf8');
          await vscode.env.openExternal(target);
        }
      } catch (error) {
        updateView();
        vscode.window.showErrorMessage(error.message);
      }
    }));
    disposables.push(vscode.window.onDidChangeTextEditorVisibleRanges(event => {
      if (!ready || !panel.visible || Date.now() < quietUntil || event.textEditor.document.uri.fsPath !== file) return;
      const range = event.visibleRanges[0];
      if (range) panel.webview.postMessage({ type: 'reveal', line: range.start.line + 1 });
    }));
    disposables.push(vscode.workspace.onDidSaveTextDocument(saved => {
      if (saved.uri.fsPath === file || model?.dependencies.has(saved.uri.fsPath)) schedule();
    }));
    panel.onDidDispose(() => {
      active = false;
      clearTimeout(timeout);
      for (const disposable of disposables) disposable.dispose();
    });
    watch(folder, true);
    await refresh();
  }
}

function activate(context) {
  context.subscriptions.push(vscode.window.registerUriHandler({
    async handleUri(uri) {
      const { sourceRequest } = await import('../src/viewer/source.js');
      const request = sourceRequest(uri.path, uri.query);
      if (!request) return;
      try {
        if (!(await stat(request.file)).isFile()) return;
        if (request.reveal) await vscode.commands.executeCommand('revealFileInOS', vscode.Uri.file(request.file));
        else await showSource(request.file, request.line);
      } catch (error) {
        vscode.window.showErrorMessage(error.message);
      }
    },
  }));

  for (const type of [viewType, documentViewType]) {
    // The page stays alive in a hidden tab, so switching tabs keeps the reading position; ⌘F searches the text.
    context.subscriptions.push(vscode.window.registerCustomEditorProvider(type, new CanvasEditor(),
      { supportsMultipleEditorsPerDocument: true, webviewOptions: { retainContextWhenHidden: true, enableFindWidget: true } }));
  }
}

module.exports = { activate };
