(() => {
  const byId = id => document.getElementById(id);
  const workspace = byId('workspace');
  const work = byId('work');
  const groups = byId('groups');
  const filters = byId('filters');
  const groupBy = byId('group-by');
  const page = byId('point-page');
  const title = byId('point-title');
  const pointNav = byId('point-nav');
  const read = byId('read');
  const detail = byId('detail');
  const mode = byId('mode');
  const theme = matchMedia('(prefers-color-scheme: dark)');
  const editor = typeof acquireVsCodeApi === 'function' ? acquireVsCodeApi() : null;
  const saved = editor?.getState() ?? {};
  const rows = { status: groups.innerHTML, topic: byId('topic-rows').innerHTML };
  let filter = saved.filter ?? 'all';
  let reading = false;
  let pointId;
  let listScroll = saved.listScroll ?? 0;
  let visibleRows = [];
  groupBy.value = saved.groupBy === 'topic' ? 'topic' : 'status';

  const find = id => Array.from(read.querySelectorAll(':scope > article[data-note]')).find(note => note.dataset.note === id);
  const save = () => editor?.setState({ filter, groupBy: groupBy.value, reading, pointId, listScroll });
  const pointHash = id => '#punkt-' + encodeURIComponent(id);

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
    for (const group of groups.querySelectorAll('.viewer-group')) {
      const items = Array.from(group.querySelectorAll('li'));
      const count = items.filter(item => {
        item.hidden = filter !== 'all' && item.dataset.workflow !== filter;
        return !item.hidden;
      }).length;
      group.hidden = !count;
      group.querySelector('.viewer-count').textContent = count;
    }
    visibleRows = Array.from(groups.querySelectorAll('li:not([hidden]) > [data-open]'));
    byId('empty').hidden = visibleRows.length > 0;
    updatePointNav();
  }

  function showRows() {
    groups.dataset.groupBy = groupBy.value;
    groups.innerHTML = rows[groupBy.value];
    filterRows();
  }

  function updatePointNav() {
    const index = visibleRows.findIndex(row => row.dataset.open === pointId);
    pointNav.hidden = index < 0 || visibleRows.length < 2;
    pointNav.querySelector('[data-step="-1"]').disabled = index <= 0;
    pointNav.querySelector('[data-step="1"]').disabled = index >= visibleRows.length - 1;
    byId('point-position').textContent = (index + 1) + ' / ' + visibleRows.length;
  }

  function renderPoint(note) {
    const prose = note.querySelector('.viewer-prose').cloneNode(true);
    for (const element of prose.querySelectorAll('[id]')) element.id = 'detail-' + element.id;
    for (const element of prose.querySelectorAll('[data-copy-id]')) {
      element.dataset.copyId = 'detail-' + element.dataset.copyId;
    }
    title.textContent = note.querySelector('h2').textContent;
    byId('point-id').textContent = note.dataset.note.toUpperCase();
    byId('point-group').textContent = note.dataset.group;
    byId('point-status').replaceChildren(note.querySelector('.viewer-state').cloneNode(true));
    detail.replaceChildren(prose);
    updatePointNav();
  }

  function showRoute(route, focus = false) {
    const from = pointId;
    const note = route.id ? find(route.id) : null;
    if (focus && !from && !reading && (note || route.reading)) listScroll = window.scrollY;
    reading = Boolean(route.reading);
    pointId = note?.dataset.note;
    work.hidden = reading || Boolean(pointId);
    page.hidden = !pointId;
    read.hidden = !reading;
    byId('breadcrumb').hidden = !pointId;
    byId('brand').hidden = Boolean(pointId);
    mode.textContent = reading ? mode.dataset.workspace : mode.dataset.reading;
    if (note) renderPoint(note);

    let target = byId('canvas-title');
    if (pointId) target = title;
    else if (reading) target = byId('reading-title');
    else if (from) {
      target = visibleRows.find(row => row.dataset.open === from) ??
        filters.querySelector('[aria-pressed="true"]') ?? target;
    }
    if (focus) target?.focus({ preventScroll: true });
    window.scrollTo(0, reading || pointId ? 0 : listScroll);
    save();
  }

  function currentRoute() {
    const hash = location.hash;
    if (hash === '#lesen') return { reading: true };
    if (hash.startsWith('#punkt-')) {
      try { return { id: decodeURIComponent(hash.slice('#punkt-'.length)) }; } catch { /* Invalid link. */ }
    }
    return {};
  }

  function navigate(route, replace = false) {
    const fragment = route.id ? pointHash(route.id) : route.reading ? '#lesen' : '#';
    if (location.hash !== fragment) {
      try {
        if (replace) history.replaceState(null, '', fragment);
        else history.pushState(null, '', fragment);
      } catch {
        // Embedded previews can disallow changes to their address.
      }
    }
    showRoute(route, true);
  }

  function ordinaryClick(event) {
    return event.button === 0 && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey;
  }

  groups.addEventListener('click', event => {
    const row = event.target.closest('[data-open]');
    if (!row || !ordinaryClick(event)) return;
    event.preventDefault();
    navigate({ id: row.dataset.open });
  });
  filters.addEventListener('click', event => {
    const button = event.target.closest('[data-filter]');
    if (!button) return;
    filter = button.dataset.filter;
    filterRows();
    save();
  });
  groupBy.addEventListener('change', () => {
    showRows();
    save();
  });
  byId('back').addEventListener('click', event => {
    if (!ordinaryClick(event)) return;
    event.preventDefault();
    navigate({});
  });
  pointNav.addEventListener('click', event => {
    const button = event.target.closest('[data-step]');
    if (!button || button.disabled) return;
    const index = visibleRows.findIndex(row => row.dataset.open === pointId);
    const target = visibleRows[index + Number(button.dataset.step)];
    if (target) navigate({ id: target.dataset.open });
  });
  mode.addEventListener('click', () => navigate({ reading: !reading }));
  window.addEventListener('popstate', () => showRoute(currentRoute(), true));
  byId('source')?.addEventListener('click', () => editor.postMessage({ type: 'source', pointId }));
  byId('export')?.addEventListener('click', () => editor.postMessage({ type: 'export' }));
  detail.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || !ordinaryClick(event)) return;
    if (link.dataset.point && find(link.dataset.point)) {
      event.preventDefault();
      navigate({ id: link.dataset.point });
      return;
    }
    const target = byId('detail-' + link.getAttribute('href').slice(1));
    if (!target || !detail.contains(target)) return;
    event.preventDefault();
    target.scrollIntoView({ block: 'start' });
  });
  read.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (!reading || !link || !ordinaryClick(event)) return;
    const target = byId(link.getAttribute('href').slice(1));
    if (!target || !read.contains(target)) return;
    event.preventDefault();
    target.scrollIntoView({ block: 'start' });
  });

  window.addEventListener('message', ({ data }) => {
    if (!editor || !data) return;
    if (data.type === 'error') {
      report(data.message);
      return;
    }
    if (data.type !== 'update') return;
    const scroll = window.scrollY;
    const active = document.activeElement;
    const snapshot = data.content;
    byId('canvas-title').textContent = snapshot.title;
    byId('back-label').textContent = snapshot.title;
    document.title = snapshot.title + ' | Visual Markdown';
    filters.innerHTML = snapshot.totals;
    Object.assign(rows, snapshot.rows);
    read.innerHTML = snapshot.reading;
    showRows();
    report();
    if (pointId) {
      const note = find(pointId);
      if (!note) {
        navigate({}, true);
        report(page.dataset.unavailable);
        return;
      }
      const focus = detail.contains(active);
      renderPoint(note);
      if (focus) title.focus({ preventScroll: true });
    } else if (active?.dataset.filter) {
      filters.querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true });
    } else if (active?.dataset.open) {
      visibleRows.find(row => row.dataset.open === active.dataset.open)?.focus({ preventScroll: true });
    }
    window.scrollTo(0, scroll);
  });

  setTheme();
  theme.addEventListener('change', setTheme);
  history.scrollRestoration = 'manual';
  showRows();
  workspace.hidden = false;
  showRoute(location.hash ? currentRoute() : { id: saved.pointId, reading: saved.reading });
  editor?.postMessage({ type: 'ready' });
})();
