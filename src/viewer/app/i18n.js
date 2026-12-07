export const copy = {
  de: {
    all: 'Alle', reading: 'Leseansicht', workspace: 'Arbeitsansicht', source: 'Quelle öffnen', export: 'HTML exportieren',
    previous: 'Vorheriger Punkt', next: 'Nächster Punkt', back: 'Zur Übersicht',
    display: 'Anzeige', grouping: 'Gruppierung', ordering: 'Sortierung', status: 'Status', topic: 'Thema', none: 'Keine',
    manual: 'Canvas-Reihenfolge', title: 'Titel', updated: 'Aktualisiert',
    showDone: 'Erledigte zeigen', compact: 'Kompakte Zeilen', properties: 'Eigenschaften', id: 'Kennung',
    reset: 'Zurücksetzen', empty: 'In dieser Auswahl gibt es keine Punkte.', allPoints: 'Alle Punkte',
    unavailable: 'Der Punkt ist nicht mehr in der Liste.', internal: 'Intern', contents: 'Inhalt',
    collapse: 'Gruppe einklappen', expand: 'Gruppe ausklappen', navigate: 'navigieren', open: 'öffnen',
    pointsLabel: 'Punkte', topicsLabel: 'Themen', pointLabel: 'Punkt', topicLabel: 'Thema', stepLabel: 'Schritt', sectionLabel: 'Abschnitt', point: 'Punkt', updatedShort: 'Stand',
    search: 'Punkte durchsuchen', searchPlaceholder: 'Punkt, Kennung oder Thema suchen …', noResults: 'Nichts gefunden.',
    actions: 'Aktionen', points: 'Punkte', overview: 'Übersicht',
    layoutCanvas: 'Dokument', layoutList: 'Nur Punkte', close: 'Schließen', emptyList: 'Keine Punkte in dieser Auswahl.', morePoints: 'Weitere Punkte',
    move: 'verschieben', changeStatus: 'Status ändern', stepsLabel: 'Schritte', asOf: 'Stand', sectionsLabel: 'Abschnitte', sections: 'Abschnitte', searchDocument: 'Durchsuchen',
    priority_P1: 'Dringend', priority_P2: 'Wichtig', priority_P3: 'Später',
  },
  en: {
    all: 'All', reading: 'Reading view', workspace: 'Work view', source: 'Open source', export: 'Export HTML',
    previous: 'Previous item', next: 'Next item', back: 'Back to overview',
    display: 'Display', grouping: 'Grouping', ordering: 'Ordering', status: 'Status', topic: 'Topic', none: 'None',
    manual: 'Canvas order', title: 'Title', updated: 'Updated',
    showDone: 'Show done items', compact: 'Compact rows', properties: 'Properties', id: 'ID',
    reset: 'Reset', empty: 'No points match this view.', allPoints: 'All points',
    unavailable: 'This point is no longer in the list.', internal: 'Internal', contents: 'Contents',
    collapse: 'Collapse group', expand: 'Expand group', navigate: 'navigate', open: 'open',
    pointsLabel: 'points', topicsLabel: 'topics', pointLabel: 'point', topicLabel: 'topic', stepLabel: 'step', sectionLabel: 'section', point: 'Point', updatedShort: 'Updated',
    search: 'Search points', searchPlaceholder: 'Search by title, ID or topic …', noResults: 'Nothing found.',
    actions: 'Actions', points: 'Points', overview: 'Overview',
    layoutCanvas: 'Document', layoutList: 'Points only', close: 'Close', emptyList: 'No points in this view.', morePoints: 'More points',
    move: 'move', changeStatus: 'Change status', stepsLabel: 'steps', asOf: 'As of', sectionsLabel: 'sections', sections: 'Sections', searchDocument: 'Search',
    priority_P1: 'Urgent', priority_P2: 'High', priority_P3: 'Later',
  },
};

export function formatDate(value, lang) {
  if (!value) return '';
  const date = new Date(value + 'T00:00:00');
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString(lang === 'en' ? 'en-US' : 'de-DE', { day: 'numeric', month: 'short' });
}
