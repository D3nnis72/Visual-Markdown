export const WORKFLOW_ORDER = ['review', 'in-progress', 'todo', 'on-hold', 'backlog', 'done', 'canceled', 'duplicate'];
export const FILTERS = ['all', 'todo', 'in-progress', 'review', 'done'];
const closed = new Set(['done', 'canceled', 'duplicate']);

const byOrder = (a, b) => a.order - b.order;
const sorters = {
  manual: byOrder,
  status: (a, b) => WORKFLOW_ORDER.indexOf(a.workflow) - WORKFLOW_ORDER.indexOf(b.workflow) || byOrder(a, b),
  title: (a, b) => a.title.localeCompare(b.title),
  updated: (a, b) => (b.updated ?? '').localeCompare(a.updated ?? '') || byOrder(a, b),
};

/** Whether a point passes the status filter and the done switch. */
export const passes = (point, view) => (view.filter === 'all' || point.workflow === view.filter) &&
  (view.showDone || view.filter === 'done' || !closed.has(point.workflow));

/** Point ids in the order the canvas text lists them; points outside a list come last. */
export function canvasOrder(data) {
  const points = new Map(data.points.map(point => [point.id, point]));
  const placed = Array.from(data.html.matchAll(/data-vm-points="([^"]*)"/g), match =>
    stageOrder(match[1].split(' ').map(decodeURIComponent), points)).flat();
  return [...new Set([...placed, ...data.points.map(point => point.id)])];
}

export const stageOrder = (ids, points) => ids.toSorted((a, b) => (points.get(a)?.stage ?? 0) - (points.get(b)?.stage ?? 0));

export function blockingPredecessors(point, points) {
  if (closed.has(point.workflow) || point.workflow === 'in-progress' || point.workflow === 'review') return [];
  return (point.after ?? []).map(id => points.get(id)).filter(predecessor => predecessor && predecessor.workflow !== 'done');
}

/** Turns the canvas into the groups the list shows for the current display options. */
export function buildGroups(data, view) {
  const points = data.points
    .map((point, order) => ({ ...point, order }))
    .filter(point => passes(point, view))
    .sort(sorters[view.orderBy] ?? byOrder);
  if (view.groupBy === 'none') return points.length ? [{ key: 'all', points }] : [];
  if (view.groupBy === 'topic') {
    return data.topics
      .map(topic => ({ key: 'topic:' + topic, title: topic, points: points.filter(point => point.topic === topic) }))
      .filter(group => group.points.length);
  }
  return WORKFLOW_ORDER
    .map(workflow => ({
      key: 'status:' + workflow, title: data.statuses[workflow], workflow,
      points: points.filter(point => point.workflow === workflow),
    }))
    .filter(group => group.points.length);
}

export function parseHash(hash) {
  if (hash === '#lesen') return { view: 'reading' };
  if (hash.startsWith('#seite-')) {
    try { return { view: 'page', id: decodeURIComponent(hash.slice('#seite-'.length)) }; } catch { /* Invalid link. */ }
  }
  if (hash.startsWith('#punkt-')) {
    try { return { view: 'point', id: decodeURIComponent(hash.slice('#punkt-'.length)) }; } catch { /* Invalid link. */ }
  }
  return { view: 'list' };
}

export const routeHash = route => route.view === 'point' ? '#punkt-' + encodeURIComponent(route.id)
  : route.view === 'page' ? '#seite-' + encodeURIComponent(route.id)
  : route.view === 'reading' ? '#lesen' : '#';

/**
 * The same move the extension writes into the canvas file, applied to the data right away,
 * so the row sits in its new place before the saved file comes back.
 */
export function movePoint(data, { id, target, position }) {
  const point = data.points.find(candidate => candidate.id === id);
  const anchor = data.points.find(candidate => candidate.id === target);
  if (!point || !anchor || id === target) return data;
  const lists = Array.from(data.html.matchAll(/data-vm-points="([^"]*)"/g), match => match[1].split(' ').map(decodeURIComponent));
  if (!lists.some(ids => ids.includes(target))) return data;
  let index = 0;
  const html = data.html.replace(/data-vm-points="([^"]*)"/g, () => {
    const ids = lists[index++].filter(candidate => candidate !== id);
    const at = ids.indexOf(target);
    if (at >= 0) ids.splice(position === 'before' ? at : at + 1, 0, id);
    return `data-vm-points="${ids.map(encodeURIComponent).join(' ')}"`;
  });
  return { ...data, html, points: data.points.map(candidate => candidate.id === id ? { ...candidate, topic: anchor.topic } : candidate) };
}

/** Changes a point's status in the data until the saved file comes back. */
export const setPointWorkflow = (data, id, workflow) => ({
  ...data,
  points: data.points.map(point => point.id === id ? { ...point, workflow, status: data.statuses[workflow] ?? point.status } : point),
});

/** Changes a step's priority (null removes it) in the data until the saved file comes back. */
export const setPointPriority = (data, id, priority) => ({
  ...data,
  points: data.points.map(point => point.id === id ? { ...point, priority: priority ?? undefined } : point),
});

/** Index of the point list in the canvas text that holds point `id`, or -1. */
export function listOf(data, id) {
  return Array.from(data.html.matchAll(/data-vm-points="([^"]*)"/g), match => match[1].split(' ').map(decodeURIComponent))
    .findIndex(ids => ids.includes(id));
}
