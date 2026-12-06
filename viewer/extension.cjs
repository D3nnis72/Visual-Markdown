const vscode = require('vscode');
const path = require('node:path');
const { writeFile } = require('node:fs/promises');

const viewType = 'visualMarkdown.canvas';
let renderer;
function getRenderer() {
  renderer ??= Promise.all([import('../src/viewer/canvas.js'), import('../src/viewer/page.js')])
    .then(([canvas, page]) => ({ ...canvas, ...page }));
  return renderer;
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
    const { loadCanvas, renderPage, canvasContent } = await getRenderer();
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

    function updateView() {
      if (model && ready) panel.webview.postMessage({ type: 'update', content: canvasContent(model) });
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
              const html = await renderPage(model, { editor: true });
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
        } else if (message.type === 'source') {
          const point = model?.groups.flatMap(group => group.points).find(candidate => candidate.id === message.pointId);
          if (point) await vscode.commands.executeCommand('vscode.openWith', vscode.Uri.file(point.path), 'default');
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
        vscode.window.showErrorMessage(error.message);
      }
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
  context.subscriptions.push(vscode.window.registerCustomEditorProvider(viewType, new CanvasEditor(),
    { supportsMultipleEditorsPerDocument: true }));
}

module.exports = { activate };
