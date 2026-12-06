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
  const placed = Array.from(data.html.matchAll(/data-vm-points="([^"]*)"/g), match => match[1].split(' ').map(decodeURIComponent)).flat();
  return [...new Set([...placed, ...data.points.map(point => point.id)])];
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
  if (hash.startsWith('#punkt-')) {
    try { return { view: 'point', id: decodeURIComponent(hash.slice('#punkt-'.length)) }; } catch { /* Invalid link. */ }
  }
  return { view: 'list' };
}

export const routeHash = route => route.view === 'point' ? '#punkt-' + encodeURIComponent(route.id)
  : route.view === 'reading' ? '#lesen' : '#';
