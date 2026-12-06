(() => {
  const byId = id => document.getElementById(id);
  const workspace = byId('workspace');
  const groups = byId('groups');
  const filters = byId('filters');
  const dialog = byId('point-dialog');
  const read = byId('read');
  const detail = byId('detail');
  const mode = byId('mode');
  const theme = matchMedia('(prefers-color-scheme: dark)');
  const editor = typeof acquireVsCodeApi === 'function' ? acquireVsCodeApi() : null;
  const saved = editor?.getState() ?? {};
  let filter = saved.filter ?? 'all';
  let reading = Boolean(saved.reading);
  let pointId;

  const find = id => Array.from(read.querySelectorAll(':scope > article[data-note]')).find(note => note.dataset.note === id);
  const rowFor = id => Array.from(groups.querySelectorAll('[data-open]')).find(row => row.dataset.open === id);
  const save = () => editor?.setState({ filter, reading, pointId });

  function report(message = '') {
    const banner = byId('viewer-error');
    banner.textContent = message;
    banner.hidden = !message;
  }

  function setTheme() {
    if (!editor) document.body.classList.toggle('vscode-dark', theme.matches);
  }

  function filterRows() {
    for (const button of filters.querySelectorAll('[data-filter]')) {
      button.setAttribute('aria-pressed', button.dataset.filter === filter);
    }
    let visible = false;
    for (const group of groups.querySelectorAll('.viewer-group')) {
      const rows = [...group.querySelectorAll('li')];
      for (const row of rows) row.hidden = filter !== 'all' && row.dataset.workflow !== filter;
      group.hidden = rows.every(row => row.hidden);
      visible ||= !group.hidden;
    }
    byId('empty').hidden = visible;
  }

  function setMode() {
    byId('work').hidden = reading;
    read.hidden = !reading;
    mode.textContent = reading ? mode.dataset.workspace : mode.dataset.reading;
  }

  function renderPoint(note, { focus = false, reset = false } = {}) {
    const scroll = detail.scrollTop;
    const article = note.cloneNode(true);
    article.removeAttribute('id');
    const heading = article.querySelector('h2');
    heading.id = 'point-title';
    heading.tabIndex = -1;
    byId('point-group').textContent = note.dataset.group;
    byId('point-id').textContent = note.dataset.note.toUpperCase();
    byId('point-status').replaceChildren(article.querySelector('.viewer-state'));
    detail.replaceChildren(article);
    if (focus) heading.focus({ preventScroll: true });
    detail.scrollTop = reset ? 0 : scroll;
  }

  function select(id, animate = true) {
    const note = find(id);
    if (!note) return;
    pointId = id;
    if (!dialog.open) dialog.showModal();
    renderPoint(note, { focus: true, reset: true });
    if (animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      dialog.animate([{ opacity: 0.6, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }],
        { duration: 145, easing: 'ease-out' });
    }
    save();
  }

  groups.addEventListener('click', event => {
    const row = event.target.closest('[data-open]');
    if (row) select(row.dataset.open);
  });
  filters.addEventListener('click', event => {
    const button = event.target.closest('[data-filter]');
    if (!button) return;
    filter = button.dataset.filter;
    filterRows();
    save();
  });
  mode.addEventListener('click', () => {
    reading = !reading;
    setMode();
    save();
  });
  byId('close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    const row = rowFor(pointId);
    const filterButton = filters.querySelector('[aria-pressed="true"]');
    (row && !row.closest('[hidden]') ? row : filterButton)?.focus({ preventScroll: true });
    pointId = undefined;
    save();
  });
  byId('source')?.addEventListener('click', () => editor.postMessage({ type: 'source', pointId }));
  byId('export')?.addEventListener('click', () => editor.postMessage({ type: 'export' }));
  detail.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (link?.dataset.point) {
      event.preventDefault();
      select(link.dataset.point);
    } else if (link) {
      const id = link.getAttribute('href').slice(1);
      const target = Array.from(detail.querySelectorAll('[id]')).find(element => element.id === id);
      if (!target) return;
      event.preventDefault();
      target.scrollIntoView({ block: 'start' });
    }
  });

  window.addEventListener('message', ({ data }) => {
    if (!editor || !data) return;
    if (data.type === 'error') {
      report(data.message);
      return;
    }
    if (data.type !== 'update') return;
    const snapshot = data.content;
    byId('canvas-title').textContent = snapshot.title;
    document.title = snapshot.title + ' | Visual Markdown';
    filters.innerHTML = snapshot.totals;
    groups.innerHTML = snapshot.rows;
    read.innerHTML = snapshot.reading;
    filterRows();
    report();
    if (dialog.open) {
      const note = find(pointId);
      if (note) renderPoint(note, { focus: detail.contains(document.activeElement) });
      else {
        dialog.close();
        report(dialog.dataset.unavailable);
      }
    }
  });

  setTheme();
  theme.addEventListener('change', setTheme);
  filterRows();
  setMode();
  workspace.hidden = false;
  if (!reading) {
    let fragmentId;
    if (location.hash.startsWith('#punkt-')) {
      try { fragmentId = decodeURIComponent(location.hash.slice('#punkt-'.length)); } catch { /* Invalid link. */ }
    }
    if (saved.pointId || fragmentId) select(saved.pointId || fragmentId, false);
  }
  editor?.postMessage({ type: 'ready' });
})();
