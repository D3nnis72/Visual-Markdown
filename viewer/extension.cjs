const vscode = require('vscode');
const path = require('node:path');
const { writeFile } = require('node:fs/promises');

// Canvas files open in the viewer by default; any other Markdown file can be reopened in it.
const viewType = 'visualMarkdown.canvas';
const documentViewType = 'visualMarkdown.document';
let renderer;
function getRenderer() {
  renderer ??= Promise.all([import('../src/viewer/canvas.js'), import('../src/viewer/page.js'), import('../src/viewer/edit.js')])
    .then(([canvas, page, edit]) => ({ ...canvas, ...page, ...edit }));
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
    const { loadCanvas, renderPage, canvasContent, moveListItem, setWorkflow, setStepWorkflow, linkedPoint, stepItem } = await getRenderer();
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
          const point = points().find(candidate => candidate.id === message.pointId);
          if (point?.line) {
            const position = new vscode.Position(point.line - 1, 0);
            await vscode.window.showTextDocument(vscode.Uri.file(point.path), { selection: new vscode.Range(position, position), preview: false });
          } else if (point) await vscode.commands.executeCommand('vscode.openWith', vscode.Uri.file(point.path), 'default');
          // Without a point: the document itself, as text beside the viewer.
          else if (!message.pointId) await vscode.window.showTextDocument(document, { viewColumn: vscode.ViewColumn.Beside, preview: false });
        } else if (message.type === 'move') {
          const point = points().find(candidate => candidate.id === message.id);
          await write(document, text => moveListItem(text, message, point?.kind === 'step' ? stepItem : linkedPoint(pointOf)));
        } else if (message.type === 'workflow') {
          const point = points().find(candidate => candidate.id === message.pointId);
          if (point?.kind === 'step') await write(document, text => setStepWorkflow(text, point.id, message.workflow));
          else if (point) await write(await vscode.workspace.openTextDocument(vscode.Uri.file(point.path)), text => setWorkflow(text, message.workflow));
        } else if (message.type === 'open') {
          let name;
          try { name = decodeURIComponent(String(message.href).split(/[?#]/, 1)[0]); } catch { return; }
          const target = vscode.Uri.file(path.resolve(folder, name));
          if (!/\.md$/i.test(target.fsPath)) return;
          await vscode.commands.executeCommand('vscode.openWith', target, /\.canvas\.md$/i.test(target.fsPath) ? viewType : documentViewType);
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
  for (const type of [viewType, documentViewType]) {
    context.subscriptions.push(vscode.window.registerCustomEditorProvider(type, new CanvasEditor(),
      { supportsMultipleEditorsPerDocument: true }));
  }
}

module.exports = { activate };
