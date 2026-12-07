// Remembers the view per canvas: VS Code keeps webview state, the exported file uses localStorage when allowed.
const vscode = typeof acquireVsCodeApi === 'function' ? acquireVsCodeApi() : null;
export const editor = vscode;

export const defaults = {
  layout: 'canvas', filter: 'all', groupBy: 'status', orderBy: 'manual', showDone: true, compact: false,
  props: { id: true, status: true, topic: true, updated: true }, collapsed: [],
  zoom: 1, width: 'normal', folded: [], outline: 'auto',
};

export function loadState(key) {
  try {
    const saved = vscode ? vscode.getState() : JSON.parse(localStorage.getItem('vm-viewer:' + key) ?? 'null');
    return { ...defaults, ...saved, props: { ...defaults.props, ...saved?.props } };
  } catch {
    return { ...defaults };
  }
}

export function saveState(key, state) {
  try {
    if (vscode) vscode.setState(state);
    else localStorage.setItem('vm-viewer:' + key, JSON.stringify(state));
  } catch {
    // Private windows and file previews can block storage; the view still works.
  }
}
