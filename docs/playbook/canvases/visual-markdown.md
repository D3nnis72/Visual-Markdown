---
visual:
  status: Approved
  created: 2026-11-01
  as-of: 2026-12-07
  lang: de
---
# Visual Markdown ist im Alltag angekommen, der Viewer startet seine Probewoche

Format, Theme und Skill tragen die Projektarbeit: 61 Dokumente in acht Projekten außerhalb dieses Repos nutzen Visual Markdown, zuletzt geändert am 6. Dezember. Der Canvas-Viewer zeigt Canvasse und jedes andere Visual-Markdown-Dokument und bearbeitet sie direkt. Seit dem 7. Dezember ist er in Dennis' VS Code installiert und öffnet jede `.md`-Datei. Jetzt folgt eine Woche mit echten Canvassen im Viewer, danach entscheidet Dennis, ob er die Hauptansicht bleibt.

> Living map of this project. Rewrite it when the direction changes.
> After shipping, the README and skills own shipped truth; this page holds the current state and the remaining work.

## Ziel

Ein Markdown-Format, das im Preview von Markdown Preview Enhanced (MPE) für Menschen richtig gut aussieht und für LLMs trotzdem schlank bleibt. Dazu ein Skill, mit dem Agents darin illustrieren und arbeiten. Kollegen können es installieren, extern geht es als PDF raus.

## Leitidee

Die Datei beschreibt Inhalt und Zustand, der Renderer die Darstellung. Alles Visuelle steckt in `style.less` und `parser.js`, die ein lesender Agent nicht mitlädt. Bestehende Markdown-Muster bleiben erhalten. Eigene Codeblöcke gibt es nur, wo Markdown keine Form hat: Schritte mit Abhängigkeiten, Diagramme, Skalen, Bildreihen, Vergleiche und Begriffslisten.

Der Gewinn ist explizite Struktur, die der Renderer zeigen und verlinken kann. Tokens sparen vor allem Standardtexte, die der Renderer ergänzt, und eingebundene statt kopierte Inhalte.

## Regeln für das Format

- Dateien bleiben `.md`. Ein Schlüssel `visual:` im Frontmatter markiert sie und hält Status, Stand, Sprache, Badges und `share:`.
- Es gibt acht eigene Codeblöcke: `steps`, `chart`, `scale`, `gallery`, `compare`, `glossary`, `message` und `flow`. Alles andere sind Muster, die man ohne Renderer genauso schreiben würde: Überschriften mit fetten Labels, Tabellen, Frontmatter und die Callout-Syntax von GitHub.
- Jeder Block und jedes Muster ist ohne Renderer verständlich. Namen und Felder sprechen für sich, damit ein lesendes LLM keinen Skill braucht. Auf GitHub erscheinen Blöcke als lesbarer Codeblock.
- Jeder Baustein hat ein Schema mit seinen Feldern, Typen, erlaubten Werten und Pflichtfeldern. Renderer, Check-Skript und die Referenz im Skill lesen alle daraus, damit Beschreibung und Verhalten nicht auseinanderlaufen.
- Viele Zeilen mit kurzen Feldern bleiben eine normale Tabelle, weil YAML die Feldnamen bei jedem Eintrag wiederholt. Fließtext bleibt normales Markdown, Flussdiagramme Mermaid, Formeln KaTeX.
- Eingebunden wird mit MPEs `@import "datei.md"`, das auch im PDF-Export läuft. `parser.js` selbst kann keine Dateien lesen, deshalb liest `chart` seine Zahlen aus der Tabelle direkt darüber. Kein Inline-SVG und kein Base64 in der Quelldatei.
- Texte, die der Renderer ergänzt, gibt es auf Deutsch und Englisch. Die Sprache steht im Frontmatter.
- Die MPE-Vorschau bleibt statisch bis auf den Kopierknopf an jedem Schritt. Er braucht ein kleines Skript, das MPE nur mit `enablePreviewScripts` lädt. Ohne die Einstellung, im PDF und auf GitHub fehlt nur der Knopf. `enableScriptExecution` bleibt aus.
- Ein kaputter Block zeigt im Preview einen Fehlerkasten mit Zeilennummer, statt still zu verschwinden. Das Check-Skript nutzt denselben Kern wie der Renderer, Agents lassen es nach dem Schreiben laufen.
- Gilt für Dokumente, die Menschen anschauen: Canvasse, Statusseiten, Entscheidungen, Fragensammlungen, Berichte. Knowledge-Docs, die vor allem Agents lesen und schreiben, bleiben schlichtes Markdown.
- Erfolgsmaß: Eine nachgebaute Seite braucht nicht mehr Tokens als die schlichte Version, und man erfasst den Stand beim Draufschauen in zehn Sekunden.

## Format und Skill tragen 61 Dokumente in acht Projekten {#alltag updated=2026-12-07}

Gezählt sind Markdown-Dateien mit `visual:` im Frontmatter unter `~/Documents/Projects`, ohne dieses Repo.

| Projekt | Dokumente |
| --- | --- |
| Accenture | 29 |
| Covestro | 11 |
| Westfalen | 10 |
| Veyra | 4 |
| LioCare, Onboarding-automation, Goldgräber | je 2 |
| Surventis | 1 |

Am häufigsten kommen Arbeitslisten vor: 35 Dokumente haben einen `steps`-Block, 20 nutzen Karten, 14 Charts und 4 den Block `flow`. Sechs Schritte holen ihren Ticketstatus automatisch aus Linear, der lokale Dienst dafür läuft. Seit dem 7. Dezember prüft `npm run check` die Schreibregeln, die vorher nur im Skill standen. Ein Vergleichstest mit neun Läufen hat gezeigt, dass der Skilltext danach kaum noch etwas beiträgt ([Auswertung](../../../eval/skill-ablation/README.md)). Der Skill `visual-markdown` führt Agents deshalb nur noch zum Repo und zum Check.

Damit ist die alte Roadmap erfüllt: Die Accenture-Statusseiten werden seit Wochen in Visual Markdown gepflegt, und Entscheidungen stehen dort als Karten mit ihren IDs.

## Der Viewer ist installiert und öffnet jede Markdown-Datei {#viewer updated=2026-12-07}

Der Viewer ist eine React-App in einem eigenen VS-Code-Tab und als HTML-Export. Gebaut ist:

- Ein Canvas ist ein Dokument mit Punktlisten an der Stelle, wo sie im Text stehen. „Nur Punkte“ zeigt alle Punkte als Tabelle, gruppiert nach Status oder Thema.
- Jedes andere Visual-Markdown-Dokument öffnet über „Reopen Editor With → Visual Markdown Viewer“. Jeder `steps`-Block wird zur Punktliste, jeder Schritt zu einer eigenen Seite.
- Dokumente ohne Schritte lesen sich als Dokument, mit Inhaltsverzeichnis am Rand und Suche nach Abschnitten über `⌘K`.
- Bearbeiten im Tab: Zeilen ziehen oder mit `⌥↑` und `⌥↓` verschieben, Status über ein Menü ändern. Der Viewer schreibt das sofort in die Markdown-Datei.
- MPE-Vorschau, Viewer und Export nutzen dieselben Farben und Schriften aus `style.less`.

`install.sh` registriert die Erweiterung einmal und verlinkt sie auf das Repo, Änderungen brauchen danach nur `npm run build` und einen Reload. `workbench.editorAssociations` macht den Viewer zur Ansicht für jede `.md`, MPE läuft dafür im Modus „Single Preview“ und öffnet seine Vorschau nur noch auf Befehl. „Quelle öffnen“ zeigt den Text daneben.

## Ungeprüft: Schreiben aus VS Code und `flow` im echten MPE {#ungeprueft updated=2026-12-07}

- Verschieben und Statuswechsel sind mit Tests und an einer Kopie von `03_vergabe_probleme.md` geprüft, in Chrome mit nachgebauter VS-Code-Schnittstelle. Im echten VS-Code-Tab hat noch niemand eine Datei darüber geändert.
- Legende und `flow` sind nur in der Vorschau aus `scripts/preview.mjs` geprüft, nicht im echten MPE und nicht im PDF-Export. Das steht als offener Schritt im [Flow-Canvas](flow-block.md#offen).
- Ein Kollege hat Visual Markdown noch nie selbst eingerichtet. Ob die README dafür reicht, ist offen.

## Nächste Schritte {#next updated=2026-12-07}

```steps
- [x] install: Viewer in jedem VS-Code-Fenster verfügbar machen | owner: Agent | updated: 2026-12-07
  Ohne das bleibt der Viewer ein Prototyp, den nur die Entwicklungsinstanz zeigt.
- [x] komfort: Lesekomfort im Viewer und Feedback-Knopf | owner: Agent | after: install | updated: 2026-12-07
  PDF-Export, Textgröße und Breite, Einklappen, Bilder groß und Scroll-Sync. Macht die Probewoche realistisch und zeigt, ob der Viewer den PDF-Export von MPE ersetzen kann.
- [ ] woche: Eine Woche mit echten Canvassen im Viewer arbeiten | owner: Dennis | after: install | done-when: Dennis hat eine Woche lang Accenture-Canvasse im Viewer gelesen, verschoben und Status geändert, und die Fehler stehen hier | updated: 2026-12-07
  Das prüft zugleich das Schreiben aus dem echten VS-Code-Tab.
- [ ] lernrunde: Erstes Feedback aus dem Viewer in Skill, Check und Renderer übernehmen | owner: Agent | after: woche | done-when: Alle Notizen der Woche sind mit `npm run feedback -- --done` beantwortet | updated: 2026-12-07
  Ablauf im Skill `visual-markdown-feedback`.
- [ ] richtung: Entscheiden, ob der Viewer die Hauptansicht wird | owner: Dennis | after: woche | see: [Offene Fragen](#fragen) | updated: 2026-12-07
  Davon hängt ab, ob neue Funktionen künftig in MPE, im Viewer oder in beiden gebaut werden.
- [ ] mpe-flow: Legende und `flow` im echten MPE und im PDF prüfen | owner: Dennis | see: [Flow-Canvas](flow-block.md#offen) | updated: 2026-12-07
  Vier Kundendokumente nutzen `flow` schon, gesehen hat es bisher nur die Testvorschau.
- [ ] share: Kollegentest | owner: Dennis | after: install | done-when: Ein Kollege hat Theme und Viewer mit `install.sh` eingerichtet und eine Seite gesehen | updated: 2026-12-07
  Zeigt, ob die README für die Einrichtung reicht.
```

## Offene Fragen {#fragen updated=2026-12-07}

> [!card question grey] Wird der Viewer die Hauptansicht und MPE nur noch für den PDF-Export gebraucht?
> Heute rendern zwei Oberflächen dieselben Dateien: MPE mit `parser.js` und der Viewer mit seiner React-App. Jede neue Funktion kostet damit zweimal Arbeit. Bleibt MPE die Hauptansicht, reicht der Viewer für Canvasse. Wird der Viewer die Hauptansicht, kann er auch den PDF-Export übernehmen. Entscheiden erst nach der Woche im Alltag.

> [!card question grey] Braucht der Viewer die Gruppen nach Stufe und Priorität aus der MPE-Vorschau?
> In MPE gruppiert ein `steps`-Block nach Stufen, wenn Schritte `after` haben, und nach Priorität, wenn sie `priority` haben. Im Viewer erscheinen die Schritte in der Reihenfolge der Datei, nur mit Prioritäts-Icon.

> [!card question grey] Ziehen Projekte das Theme nur noch aus diesem Repo?
> LioCare hat eine eigene Kopie des Notion-Themes im Repo-Root.

## Später

- Bei `steps`: Graph-Ansicht als Mermaid-Diagramm, die längste Kette bis zum Ziel und Fortschritt aus Unterpunkten.
- Das Check-Skript prüft relative Links in Blöcken.
- Verweise auf IDs und Begriffe in anderen Dateien. Der Viewer liest Dateien und könnte das als Erster können.
- Weitere Chart-Typen wie Boxplot oder Flächendiagramm bei Bedarf.

## Nicht jetzt

- Eigene Blöcke für Status, Entscheidungen, Fragen, Prüfungen, Callouts und Spalten: Frontmatter, Markdown-Muster, Badges und GitHub-Callouts reichen dafür.
- Eigene Dateiendung und MDX: Dateien sollen auf GitHub und für Agents ohne zusätzliche Laufzeit lesbar bleiben. Einzige Ausnahme ist `.canvas.md`, die eine normale Markdown-Datei bleibt.
- `src:` für Dateiimporte und projekteigene `.crossnote/`-Kopien: Der Parser hat keinen Dateizugriff, MPEs `@import` übernimmt das Einbinden.
- `steps` statt der Tabelle „Execution Schedule“ in `writing-plans`: Die Tabelle trägt Tasks und Review und wird von Agents ohne Renderer gelesen.
- Ein frei verschiebbares Whiteboard. Der Viewer verschiebt nur Zeilen innerhalb von Listen.
