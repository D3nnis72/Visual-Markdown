# Visual Markdown

Ein Markdown-Format, das in der Vorschau von **Markdown Preview Enhanced** (MPE) in VS Code wie ein Projektwerkzeug aussieht und für LLMs trotzdem schlankes Markdown bleibt: Stand-Band, Arbeitsliste mit Abhängigkeiten, Karten, Diagramme aus Tabellen, Badges und Wasserzeichen für interne PDFs. Dazu kommen ein Notion-Look für alles andere, passend gestylte Mermaid-Diagramme, ein Check-Skript und Agent-Skills. Die Dateien bleiben `.md` und sind auf GitHub und ohne Renderer lesbar.

## Was drin ist

| Datei | Zweck |
| --- | --- |
| `style.less` | Das Theme: ein gemeinsamer Satz Farben und Schriften (`--vm-*`), warme Neutraltöne mit Sand als Hauptfarbe, für MPE-Vorschau, Canvas-Viewer und HTML-Export, zentrierte Spalte (max. 900px), Code, Tabellen, Zitate, alle Bausteine, Hell und Dunkel (folgt VS Code) und das Styling aller Mermaid-Diagramme |
| `parser.js` | Bausteine für das Preview, erzeugt aus `src/`, nicht von Hand ändern |
| `src/` | Kern zum Einlesen, Prüfen und Rendern sowie der Adapter für MPE |
| `config.js` | Crossnote-Config mit der Mermaid-Konfiguration: klassischer Look, Schrift, Abstände, gerade Linien |
| `skills/visual-markdown` | Agent-Skill: wann welcher Baustein passt, wie man eine Seite aufbaut und pflegt. Was sich mechanisch prüfen lässt, prüft `npm run check` |
| `skills/mermaid-theme` | Agent-Skill: welche Theme-Klasse ein Knoten bekommt |
| `scripts/check.mjs` | Check-Skript mit denselben Parsern wie der Renderer, `npm run check -- datei.md` |
| `visual-markdown.js` | Kopierknöpfe im Preview, wird von `install.sh` ins MPE-Verzeichnis kopiert |
| `examples/bausteine.md` | Testseite mit allen Bausteinen, nach Änderungen im MPE-Preview öffnen. Die Bilder für `gallery` liegen in `examples/bilder/` |
| `themes/` | VS-Code-Farbthemes „Visual Markdown Sand Dark“ und „Visual Markdown Sand Light“, erzeugt von `scripts/build-themes.mjs` aus den Tokens in `style.less`, nicht von Hand ändern |
| `install.sh` | Verlinkt `style.less`, `config.js` und `parser.js` in `~/.local/state/crossnote/` (Backup der alten Dateien als `.bak`), kopiert `visual-markdown.js` und trägt es in `head.html` ein, verlinkt die Skills nach `~/.agents/skills/` und `~/.claude/skills/` |

## Einrichten auf einem neuen Gerät

Voraussetzung ist die VS-Code-Erweiterung Markdown Preview Enhanced. Node braucht nur, wer am Parser arbeitet oder das Check-Skript nutzt.

```bash
git clone https://github.com/D3nnis72/Visual-Markdown.git ~/Projects/Visual-Markdown
~/Projects/Visual-Markdown/install.sh
```

Danach in den VS-Code-Einstellungen (`settings.json`) vier Werte setzen und mit `Cmd+Shift+P` und `Developer: Reload Window` neu laden:

```json
"markdown-preview-enhanced.enablePreviewScripts": true,
"markdown-preview-enhanced.previewMode": "Single Preview",
"markdown-preview-enhanced.puppeteerWaitForTimeout": 3000,
"workbench.editorAssociations": { "*.md": "visualMarkdown.document" }
```

Die erste Einstellung schaltet die Kopierknöpfe ein. Die zweite und die vierte machen den Canvas-Viewer zur Ansicht für jede `.md`-Datei, die MPE-Vorschau öffnest du bei Bedarf über „Markdown Preview Enhanced: Open Preview“. Im Modus „Previews Only“ würde MPE sich selbst als Editor für alle `.md` eintragen und den Viewer überdecken. Die dritte lässt den PDF-Export über Chrome (Puppeteer) drei Sekunden warten, bevor er druckt. Ohne sie druckt MPE direkt nach dem Laden, während Mermaid noch zeichnet: Diagramme fehlen dann oder ihre Kästen liegen übereinander. Zum Ausprobieren `examples/bausteine.md` öffnen und die Vorschau starten. Auf Windows liegt das Verzeichnis unter `%USERPROFILE%\.local\state\crossnote`, dort die Dateien manuell kopieren oder verlinken.

Weil `install.sh` Symlinks setzt, landen Änderungen über `Markdown Preview Enhanced: Customize CSS` direkt in diesem Repo. Dann nur noch committen und pushen.

## Änderungen testen

Die Preview überschreibt standardmäßig `margin` mit `0`. Eine gezielte Regel für den Preview-Container hält die Spalte trotzdem mittig. Der Hintergrund neben der Spalte folgt dem hellen oder dunklen Theme.

- Änderungen an `style.less`: Vorschau neu laden.
- Änderungen an `config.js` (Mermaid-Optionen): Window neu laden, sonst greifen sie nicht.
- Danach `examples/bausteine.md` im Preview öffnen. Die Seite zeigt jeden Baustein und sagt, worauf man achten soll.

## Canvas-Viewer

Der Canvas öffnet in einem eigenen VS-Code-Tab als kompakte Arbeitsliste im Stil von Linear. Oben filterst du nach Status. Unter „Anzeige“ stellst du Gruppierung (Status, Thema oder keine), Sortierung, das Ausblenden erledigter Punkte, kompakte Zeilen und die sichtbaren Eigenschaften der Zeilen ein. Gruppen lassen sich einklappen. Die Suche oben (`⌘K` oder `/`) springt direkt zu einem Punkt, zur Leseansicht oder zum Export. Ein Punkt öffnet als eigene Seite: Titel, darunter Status, Thema und Datum als Chips, dann der Inhalt mit allen Visual-Markdown-Bausteinen. In der Liste wählst du mit den Pfeiltasten einen Punkt und öffnest ihn mit `Enter`. Auf der Punktseite wechseln `↑` und `↓` zum vorherigen oder nächsten Punkt, `Esc` oder das Kreuz oben rechts führt zurück. Filter, Anzeige, eingeklappte Gruppen und die Position in der Liste bleiben erhalten. Änderungen an gespeicherten Punktdateien erscheinen direkt auf der geöffneten Seite.

Im VS-Code-Tab lässt sich der Canvas auch direkt bearbeiten. Eine Zeile in der Canvas-Ansicht ziehst du an eine andere Stelle oder in die Liste eines anderen Themas, alternativ verschiebt `⌥↑` oder `⌥↓` den gewählten Punkt. Der Viewer schreibt das sofort in die `.canvas.md` und speichert sie: Die Zeile mit dem Link wandert mitsamt eingerückter Notiz, nummerierte Listen werden neu durchgezählt, der Text drumherum bleibt unverändert. Auf der Punktseite öffnet ein Klick auf den Status oder die Taste `S` ein Menü, das die Zeile `workflow:` in der Punktdatei setzt. Im HTML-Export gibt es beides nicht, weil er keine Dateien schreiben kann. Wird eine Liste durch Verschieben leer, verschwindet sie aus der Datei; neue Punkte kommen in ein solches Thema weiter über den Quelltext.

Die Oberfläche ist eine React-App aus [shadcn/ui](https://ui.shadcn.com)-Bausteinen (Radix für Popover, Auswahl, Schalter, Tooltips und Dialog, cmdk für die Suche), Tailwind für das Styling und Motion für die Übergänge. Die Quellen liegen unter `src/viewer/app/`. `npm run build` bündelt sie mit esbuild zu `viewer/dist/app.js` und `viewer/dist/app.css`. Die Seite bettet beides zusammen mit den Canvas-Daten als JSON ein, deshalb funktionieren VS-Code-Tab und HTML-Export ohne Netzwerk. Der Inhalt eines Punkts kommt weiter aus dem Visual-Markdown-Renderer und dem Theme aus `style.less`. Die App nimmt ihre Farben aus denselben `--vm-*`-Werten, deshalb sehen Karten, Tabellen, Schrittlisten und Diagramme in Viewer, Export und MPE-Vorschau gleich aus: fast schwarze Fläche im Dunklen, eine Flächenebene mit feinen Linien, keine Schatten, Bernstein als Akzent und Monospace für Kennungen und Code. Mermaid-Diagramme und Charts rendert der Export vorab zu SVG und setzt sie direkt in die Seite, deshalb gelten für sie dieselben hellen und dunklen Theme-Farben wie in der Vorschau. Bei aktivierter Einstellung für reduzierte Bewegung entfallen die Animationen.

Der Viewer braucht Node.js ab 22.12 und VS Code ab 1.110. `install.sh` richtet ihn mit ein, einzeln geht es mit `npm run install-extension`. Das Skript baut die App, registriert die Erweiterung einmal über ein kleines Paket und ersetzt deren Ordner unter `~/.vscode/extensions` durch einen Link auf dieses Repo. Nach Änderungen reichen danach `npm run build` und „Developer: Reload Window“.

Mit der Einstellung `workbench.editorAssociations` von oben öffnet jede `.md`-Datei im Viewer, ob Canvas, Statusseite oder README. „Quelle öffnen“ oben rechts zeigt den Text daneben im Texteditor, auf einer Punktseite die Datei oder Zeile des Punkts. Ohne die Einstellung öffnen nur Dateien im Viewer, für die kein anderer Editor eingetragen ist, sonst hilft „Reopen Editor With → Visual Markdown Viewer“. Zum Entwickeln an der Erweiterung selbst startet `code --extensionDevelopmentPath="$PWD" examples/viewer` eine eigene Instanz.

Oben rechts im Viewer sitzen die Werkzeuge zum Lesen. Verlinkt eine Tabelle auf mindestens zwei `##`-Abschnitte, etwa eine Ticketübersicht mit `[A](#ticket-a)`, öffnet der Viewer jeden dieser Abschnitte als eigene Seite. Das Dokument zeigt dann nur noch Einleitung, Tabelle und den Rest, eine Unterseite hat oben ihren Pfad, mit `↑` und `↓` blätterst du zur nächsten, `Esc` führt zurück. Die Datei bleibt eine Datei, MPE-Vorschau und PDF zeigen alles am Stück. Der erste Knopf oder die Taste `g` blendet die Gliederung ein, also die Überschriften zweiter und dritter Ebene mit dem aktuellen Abschnitt markiert. Auf breiten Fenstern steht sie von selbst neben dem Text, auf schmaleren rückt der Text nach links und macht ihr Platz, und eingeklappte Abschnitte erscheinen dort blasser. „Ansicht“ (Aa) stellt die Textgröße und die Spaltenbreite ein und klappt alle Abschnitte auf einmal zu oder auf; die Tasten `+` und `-` ändern die Textgröße, `0` setzt sie zurück. Jede Überschrift zweiter Ebene hat links einen Pfeil zum Einklappen und rechts einen Knopf, der einen Markdown-Link auf den Abschnitt kopiert, etwa `[Nächste Schritte](docs/…/datei.md#next)`. Bilder, Diagramme und Charts öffnen sich per Klick groß, dort zoomen Mausrad und `+`/`-`, Ziehen verschiebt, `Esc` schließt. `⌘F` sucht im Text. Liegt der Quelltext daneben offen, scrollen Viewer und Texteditor gemeinsam. Der Viewer merkt sich die Leseposition je Datei, auch über ein Neuladen des Fensters, und auf langen Seiten zeigen eine dünne Linie unter der Kopfzeile den Fortschritt und ein Knopf unten rechts den Weg nach oben.

„Exportieren“ erzeugt ein PDF oder eine HTML-Datei. Das PDF druckt Chrome aus derselben Darstellung wie die MPE-Vorschau, mit Band, `steps`-Blöcken, Diagrammen und Wasserzeichen, ein `.canvas.md` als Leseansicht mit allen Punkten. Ohne VS Code geht das mit `npm run pdf -- datei.md [ziel.pdf]`.

Fährt die Maus über einen Block, erscheint links daneben ein Feedback-Knopf, und `⌘K` bietet „Feedback zum Dokument“. Die Notiz landet mit Datei, Zeile, Abschnitt, Blockart und Auszug in `feedback/inbox.jsonl` in diesem Repo; der Ordner wird nicht committet, weil er aus Kundendokumenten zitiert. `npm run feedback` listet die offenen Notizen. Der Skill `visual-markdown-feedback` beschreibt die Lernrunde, in der ein Agent daraus Schreibregeln im Skill, Prüfungen für `npm run check` oder Korrekturen am Renderer macht.

Eine Datei ohne `visual:` im Frontmatter, etwa eine README, liest sich als Dokument, und ihre `steps`-Blöcke bleiben Beispiele. Ein Visual-Markdown-Dokument erscheint im Viewer als Canvas, und jeder `steps`-Block wird an seiner Stelle zur Punktliste. Jeder Schritt ist ein Punkt mit eigener Seite: Status, Priorität, Thema (die Überschrift über dem Block), Zuständige und Datum als Chips, darunter als Feldtabelle Beschreibung, aktueller Stand, nächster Schritt, Ziel und „Mehr dazu“. Abhängigkeiten stehen als Zeilen „Hängt ab von“ und „Blockiert“ am Ende, jede öffnet den anderen Schritt. In der Liste steht die Kennung klein über dem Titel (in kompakten Zeilen davor), und ein wartender Schritt zeigt unter dem Titel Chips mit dem Status und der Kennung dessen, worauf er wartet, ebenfalls klickbar. Ein Link auf einen Abschnitt führt zurück in den Text, ein Link auf ein anderes Dokument öffnet es im Viewer. Status ändern, Priorität ändern (Klick auf das Prioritäts-Icon in der Liste, auf der Schrittseite auf den Chip, Taste `P`) und Verschieben schreiben in die `steps`-Zeile: Das Kästchen und `workflow:` passen sich an, wobei `workflow:` nur dort steht, wo das Kästchen allein nicht reicht, und `priority:` wird gesetzt oder entfernt. Schritte lassen sich nur innerhalb ihres Blocks verschieben, damit `after:` gültig bleibt. „Quelle öffnen“ springt zur Zeile des Schritts. Ein Dokument ganz ohne Schritte, etwa eine Ticketsammlung, liest sich wie ein Dokument: Filter, Layout und Anzeige entfallen, oben steht die Zahl der Abschnitte. Auf breiten Fenstern steht rechts ein Inhaltsverzeichnis der Überschriften zweiter Ebene, das beim Scrollen mitläuft, und `⌘K` findet jeden Abschnitt. Breite Tabellen scrollen seitlich, statt Wörter und Zahlen in schmalen Zellen zu brechen.

Die Canvas-Datei ist ein normales Visual-Markdown-Dokument mit einem Titel und Themen als Überschriften zweiter Ebene. Davor, dazwischen und danach darf beliebiger Text stehen, auch Karten, Tabellen, Charts und Diagramme. Eine Liste, deren Einträge alle auf Punktdateien verlinken, zeigt der Viewer an genau dieser Stelle als Punktliste mit Status und Datum. Der Umschalter rechts neben dem Titel wechselt zwischen „Dokument“, also dem Text mit seinen Punktlisten, und „Nur Punkte“, einer Tabelle aller Punkte ohne den Text, gruppiert nach Status oder Thema. Die Filter nach Status stehen im Dokument direkt über der ersten Punktliste und gelten für alle Listen der Seite. Ein Punkt beginnt mit einem Titel. Darauf kann `workflow: todo`, `workflow: review` oder ein anderer [Zustand der Arbeitsliste](#steps) folgen. Danach steht die Beschreibung in Markdown. Der Viewer übernimmt die Kennung aus dem Dateinamen und liest Punktdateien und Bilder im Projektordner.

In der Dokumentansicht gruppiert der Viewer jeden `steps`-Block mit `after:` automatisch in nummerierte Stufen. Die Nummern bleiben beim Filtern und Abhaken gleich. Wartet ein Schritt auf Vorgänger, steht das direkt unter seinem Titel. Die Vorgänger sind in der Detailansicht verlinkt. Innerhalb einer Stufe lassen sich Schritte umsortieren.

Passe beim Statuswechsel auch die Beschreibung an. Offen steht die Frage im Vordergrund. In Arbeit steht dort der vereinbarte Auftrag. Im Review beschreibst du den aktuellen Stand und was geprüft werden soll. Nach der Abnahme bleiben Ergebnis und Beleg.

### Falllinks im Kopf {#falllinks updated=2026-12-09}

Bei einzelnen Punktdateien erscheinen die wichtigsten Ziele neben Status und Datum. Unter `visual.links` steht pro Zeile ein zitierter Markdown-Link mit HTTP- oder HTTPS-Adresse. `component` ist der optionale Name des betroffenen Produktbereichs. Bei Detailseiten aus einem `steps`-Block erscheint der vorhandene Link aus `ticket` im Kopf.

```markdown
---
visual:
  component: Supplier overview
  links:
    - "[Linear · EX-42](https://linear.app/example/issue/EX-42)"
    - "[Teams · Core-Chat](https://teams.microsoft.com/l/message/example)"
---
```

Der Rechtsklick auf externe Links öffnet im Visual Markdown Viewer und HTML-Export ein Menü mit „Link öffnen“, „Link kopieren“ und „Als Markdown kopieren“. Per Tastatur geht das über die Kontextmenütaste oder Umschalt+F10. „Link kopieren“ kopiert die reine Adresse. Der Markdown-Befehl kopiert auch den sichtbaren Linktext.

### Temporäre Vorschau zum Lesen {#temporaere-vorschau updated=2026-12-11}

Der Befehl erzeugt eine wiederverwendbare HTML-Vorschau und gibt ihren lokalen Pfad aus. In einem Git-Projekt liegt sie im selben Projekt wie die Markdown-Datei. Der Befehl verwendet ein Git-ignoriertes `.local`, wenn das Projekt es vorsieht, oder einen privaten, ignorierten Vorschauordner am Projektstamm. So kann der integrierte Browser von VS Code die Datei aus dem vertrauenswürdigen Arbeitsbereich laden. Außerhalb eines Git-Projekts liegt die Vorschau im System-Tempordner. Mit `--preview-dir <ordner>` kannst du einen vorhandenen Ordner vorgeben.

Mit `--point` öffnet der Link direkt einen Punkt, mit `--open` startet auf macOS der Standardbrowser. Ohne `--workspace` gilt der Ordner der Markdown-Datei als Projektordner für verlinkte Dateien.

```bash
npm run --silent view:temp -- examples/viewer/paketpruefung.canvas.md --point review-03
```

Der nächste Aufruf im selben Vorschauordner räumt automatisch erzeugte Vorschauen auf, deren letzte Aktualisierung länger als 24 Stunden zurückliegt. Bis dahin lässt sich die Vorschau neu laden. Für eine Kopie mit festem Ablageort gibt es den HTML-Export.

Mit `--json` gibt der Befehl die absolute Adresse der Vorschau als `previewPath` und die Originaldatei als `sourcePath` aus. Bei `--point` ist das die Markdown-Datei des ausgewählten Falls. `previewFragment` führt in Browsern, die Dateilinks mit Fragment unterstützen, direkt auf die Fallseite.

Unter der Werkzeugleiste steht der Pfad zur Markdown-Quelle. Auf einer Fallseite zeigt er auf die Datei des Falls. Ein Klick auf den Pfad öffnet das Menü mit Aktionen für VS Code und den Dateiordner. Die Kopiertaste neben dem Pfad, `Alt+Umschalt+O` (`⌥⇧O`) und die Aktion „Dateipfad kopieren“ in der Suche kopieren den vollständigen Pfad. Der dauerhafte HTML-Export für die Weitergabe enthält keine Quellpfade.

Öffne die Markdown-Datei im **Visual Markdown Viewer**, wenn du im selben Fenster zwischen Ansicht und Text wechseln willst. Falls die Datei in einem anderen Editor geöffnet wird, wähle in VS Code „Reopen Editor With…“ und dann „Visual Markdown Viewer“. „Markdown in VS Code öffnen“ zeigt den Quelltext neben der Ansicht. In einem eigenständigen Browser verwendet die HTML-Vorschau für Öffnen und Anzeigen `vscode://`-Links. Eingebettete Vorschauen wie die Dateiansicht in T3 bieten den vollständigen Dateipfad zum Kopieren an. In VS Code lässt sich die Datei damit über „Quick Open“ (`⌘P`) finden.

„HTML exportieren“ erzeugt eine eigenständige Datei mit Bildern und Grafiken. Derselbe Export ist über das Terminal verfügbar:

```bash
npm run viewer -- examples/viewer/paketpruefung.canvas.md /tmp/paketpruefung.html
```

Für Mermaid und `flow` rendert der Export mit lokal installiertem Chrome oder Chromium. Ein abweichender Pfad lässt sich über `CHROME_PATH` setzen. Die fertige HTML-Datei öffnet offline im Browser. Ohne JavaScript zeigt sie die vollständige Leseansicht. Die Druckfunktion des Browsers sichert ebenfalls diese Leseansicht als PDF.

## VS-Code-Farbtheme

Die Erweiterung bringt zwei Farbthemes mit, die zu Vorschau und Viewer passen: „Visual Markdown Sand Dark“ und „Visual Markdown Sand Light“. Auswählen mit `Cmd+K Cmd+T` (oder `Cmd+Shift+P` und „Preferences: Color Theme“) und dort nach „Sand“ suchen. Editor, Seitenleiste, Tabs und Panels haben denselben Hintergrund wie der Viewer (`--vm-page`), deshalb setzt sich ein Viewer-Tab nicht vom Texteditor ab. Sand ist die einzige Hauptfarbe: Überschriften, Listenzeichen, Schlüsselwörter, der aktive Tab und der Cursor. Alles andere ist gedämpft. Wer VS Code mit dem Hell- und Dunkelmodus von macOS wechseln lässt (`window.autoDetectColorScheme`), setzt zusätzlich `"workbench.preferredDarkColorTheme": "Visual Markdown Sand Dark"` und `"workbench.preferredLightColorTheme": "Visual Markdown Sand Light"`, sonst greift dort weiter das Standard-Theme.

Die Seitenleiste ist eine eigene Karte, eine warme Stufe vom Editor abgesetzt und mit sichtbarer Kante. Echtes Glas mit durchscheinendem Desktop kann VS Code dort nicht, das Fenster selbst ist undurchsichtig. Schwebende Flächen wie Befehlspalette, Menüs, Hover und Benachrichtigungen sind eine Stufe vom Hintergrund abgehoben und leicht durchscheinend. Mit dem Frosted Glass von VS Code (`workbench.modernUIFrostedGlass`, in VS Code 1.148 standardmäßig an) scheint der Inhalt dahinter verschwommen durch. Wie stark, regelt `workbench.modernUIFrostedGlassOpacity`.

Die Themes werden aus den Tokens oben in `style.less` erzeugt. Nach einer Farbänderung dort `node scripts/build-themes.mjs` ausführen und die Dateien unter `themes/` mitcommitten. `node scripts/build-themes.mjs --report` zeigt die Kontrastwerte gegen den Editor-Hintergrund. `npm test` schlägt fehl, wenn die Themes nicht mehr zu `style.less` passen oder Fließtext unter 7:1 beziehungsweise Kommentare und gedämpfter Text unter 4,5:1 fallen.

## Bausteine

Das Stand-Band zeigt den Stand, das Erstellungsdatum und den optionalen Status aus `visual:` im Frontmatter, also `as-of`, `created` und `status`. Beide Daten stehen im Format `JJJJ-MM-TT`. `created` ist der Tag, an dem der Inhalt zuerst geschrieben wurde, bei einer übernommenen Notiz also ihr Datum und nicht der Tag der Übernahme. Wer das Dokument ändert, setzt `as-of` neu. Ein Stand, der älter als sieben Tage ist, bekommt eine Warnfarbe. Rechts im Band kopiert ein Knopf den Pfad des Dokuments, damit man mit einem Agent über die ganze Datei sprechen kann. Ein `steps`-Block zeigt Fortschritt und eine Arbeitsliste mit Zuständen, Zuständigen und Abhängigkeiten. Fehler im Block erscheinen mit der Zeilennummer. Das Datum steht unter `visual.as-of`. Die ergänzten Texte sind auf Deutsch, mit `visual.lang: en` auf Englisch.

Das Format steht unter [steps](#steps). Die Bausteine haben eigene Flächen und Statusfarben, angelehnt an [LioCare](https://www.figma.com/design/wc58qYYenP6PLzQ7yuARzW/LioCare?node-id=12-2). Sie sind vom Seitenhintergrund abgesetzt. Normale Tabellen erscheinen im selben Kartenstil wie die Schrittliste, mit runden Ecken und nur waagerechten Linien. Zellen sind oben ausgerichtet, und Link-Badges brechen in Zellen um, damit ein langer Link nicht die Spaltenbreite bestimmt. Links im Text werden zu Badges. Teams, Linear, Planner und Outlook bekommen anhand der Zieladresse ihr eigenes Icon. Andere Ziele tragen das allgemeine Link-Icon. Chrome erhält ihre Farben auch beim PDF-Export ohne aktivierte Hintergrundgrafiken. Im PDF wird die Seite auf Dokumentgröße gebracht: Fließtext 11 pt, Überschriften 20, 14 und 12 pt, Tabellen 9,5 pt, engere Abstände und keine einzelnen Zeilen am Seitenanfang oder -ende. Dafür verkleinert ein Zoom von 0,78 Abstände, Karten und Diagramme gemeinsam, und die Schriftgrößen sind durch den Zoom geteilt, damit sie im PDF genau diese Größe haben. Breite Diagramme füllen weiter die Seitenbreite. Es entfallen Kartenschatten, der zusätzliche Preview-Einzug und die Aktualisiert-Badges unter den Überschriften. Links und Verweise erscheinen als normaler farbiger Text statt als Badge, Tabellen ohne Kartenrahmen, damit ein Seitenumbruch keine leeren Flächen stehen lässt. Tabellenzeilen werden nicht über zwei Seiten geteilt, Überschriften bleiben bei ihrem Inhalt, und Mermaid-Diagramme bleiben ganz auf einer Seite und werden nur verkleinert, wenn sie höher als die Seite wären. Der Seitenrand beträgt 14 mm.

```bash
npm install && npm test
./install.sh
```

Jede Überschrift mit `{#id}` bekommt einen Anker mit genau dieser Kennung. `[Text](#anfragepakete)` springt innerhalb der Datei dorthin, `[Text](01_buendel.md#anfragepakete)` in die andere Datei. Für den Sprung zwischen Dateien patcht `install.sh` die installierte MPE-Extension mit `scripts/patch-mpe.mjs`. Im Modus „Previews Only“ öffnet MPE einen Link sonst als separates Vorschaufenster und verwirft den Anker. Mit dem Patch öffnet sich die Datei wie aus dem Explorer, und `visual-markdown.js` scrollt zum Anker. Ein MPE-Update überschreibt den Patch, danach `./install.sh` oder `npm run patch-mpe` erneut ausführen und das Fenster neu laden.

Für den Kopierknopf braucht MPE in den VS-Code-Einstellungen `"markdown-preview-enhanced.enablePreviewScripts": true` und einen vertrauenswürdigen Workspace. `install.sh` kopiert dafür `visual-markdown.js` ins MPE-Verzeichnis und trägt es in `head.html` ein. Kopiert statt verlinkt, weil MPE Links auflöst und Skripte nur aus seinem eigenen Verzeichnis lädt. Nach Änderungen an `visual-markdown.js` deshalb `./install.sh` erneut ausführen. Ohne die Einstellung bleibt der Knopf verborgen, alles andere funktioniert gleich.

`npm test` baut `parser.js` aus `src/` und führt die Tests aus. Das Build-Ergebnis wird mitcommittet, damit die Installation ohne Node funktioniert. `install.sh` verlinkt auch `parser.js` und sichert vorhandene Dateien als `.bak`. Nach Änderungen am Parser in VS Code `Developer: Reload Window` ausführen.

## message

Nachrichten und Agent-Aufträge mit formatierter Vorschau und zwei Kopierknöpfen:

````markdown
```message
to: Victor
---
Hi Victor, is the check in [ASK-11014](https://linear.app/asklio/issue/ASK-11014) active on production?

Could you confirm which request you tested?
```
````

`to:` ist optional und enthält nur den Empfänger. Die eigene Trennzeile `---` ist Pflicht; danach folgt der Nachrichtentext als Markdown. Absätze, Zeilenumbrüche, Listen, Hervorhebungen, Links und Code werden dargestellt. HTML bleibt sichtbarer Text, Bilder werden nicht eingebettet. Für Codeblöcke innerhalb der Nachricht außen eine längere Fence verwenden, etwa vier Backticks um drei innere.

**Nachricht kopieren** schreibt nur den formatierten Inhalt als HTML und Klartext. Links bleiben im HTML anklickbar; im Klartext steht die vollständige Zieladresse neben der Beschriftung. **Markdown kopieren** übernimmt den ursprünglichen Nachrichtentext mit seiner Markdown-Syntax und seinen Abständen. Empfänger, Knöpfe und Rückmeldung werden nicht mitkopiert. Hinweise, Bedingungen und Quellenbelege deshalb außerhalb des Blocks halten; benötigte Ticket- und Datensatzlinks gehören direkt in den Nachrichtentext.

Die Knöpfe erscheinen mit dem oben beschriebenen Preview-Skript. Der Browser-Fallback muss den Kopierbefehl erfolgreich ausführen, bevor „Kopiert“ erscheint. Bei blockiertem Zugriff erscheint eine Fehlermeldung; der Text bleibt manuell markierbar. Im Druck bleibt die Nachricht ohne Knöpfe erhalten. Ob ein Zielprogramm HTML übernimmt, hängt von dessen Einfügefunktion ab.

## steps

Jeder Eintrag trennt Problem beziehungsweise Zweck (Beschreibung), aktuellen Arbeitsstand (`status`) und nächste Aktion (`next`). Nach Ticketanlage oder neuem Ergebnis `status` und `updated` gemeinsam nachziehen und den direkten Link in `status` aufnehmen. Ein angelegtes Ticket belegt noch keinen begonnenen Fix. Bei laufenden Einträgen ist ein konkreter Statustext Pflicht; der Checker warnt, wenn er fehlt.

Die Feldnamen sind Englisch. Ältere deutsche Feldnamen und `visual.stand` bleiben zum Lesen bestehender Dateien unterstützt. Ein `steps`-Block bleibt in der Datei eine lesbare Checkliste. Die Zustände sind `[x]` fertig, `[~]` läuft, `[!]` wartet und `[ ]` offen. Jeder Schritt hat ein festes Kürzel. Optionale Angaben folgen nach ` | `. Eingerückter Text unter der Zeile ist die Beschreibung des Schritts:

| Feld | Bedeutung |
| --- | --- |
| `after` | Kürzel der vorher nötigen Schritte, durch Kommas getrennt |
| `waiting-for` | Externe Rückmeldung oder Bedingung |
| `owner` | Zuständige Person, Team oder `Agent`, als Badge mit Personen- oder Agent-Icon |
| `done-when` | Abschlussbedingung, erscheint als „Ziel“, bei fertigen Schritten ausgeblendet |
| `since` | Zeitpunkt, seit dem der Zustand gilt, bei wartenden Schritten hinter dem Wartegrund |
| `status` | Konkreter aktueller Arbeitsstand, immer direkt in der Zeile sichtbar. Unterstützt Markdown-Links, etwa zum angelegten Ticket. |
| `next` | Konkrete nächste Handlung bei laufender oder startbereiter Arbeit |
| `updated` | Pflichtfeld: Datum der letzten Änderung am Schritt, Format `JJJJ-MM-TT` |
| `workflow` | Strukturierter Fortschritt und Icon, siehe Zustandstabelle unten. Muss zur Checkbox passen; `waiting-for` benötigt `on-hold`. |
| `responsibility` | `self` (Sand, bei mir), `delegated` (violett, abgegeben), `unassigned` (grau, neutral). Bezieht sich auf den nächsten Arbeitsschritt. |
| `ticket` | Direkter Markdown-Link auf das zugeordnete Ticket. Der Renderer ruft es nicht ab. |
| `ticket-status` | Zuletzt nachgelesener originaler Ticketstatus, etwa `In Review`, `Staging` oder `Done (Eng)`. |
| `ticket-owner` | Zuletzt nachgelesener Verantwortlicher des Tickets. Darf vom nächsten lokalen Verantwortlichen abweichen. |
| `ticket-sync` | `true` aktiviert den automatischen Linear-Abgleich für diesen Schritt, sobald der lokale Dienst eingerichtet ist. `false` oder weglassen deaktiviert ihn. Benötigt einen `ticket`-Link. |
| `ticket-checked` | Datum des letzten erfolgreichen Ticketabrufs, Format `JJJJ-MM-TT`. Reine Quellmetadaten, bestätigt keine lokale Arbeit und ersetzt kein `updated`. |
| `priority` | `P1`, `P2` oder `P3`. Sobald ein Schritt im Block eine Priorität hat, wird der Block nach Priorität gruppiert, siehe unten |
| `see` | Ein oder mehrere Markdown-Links zu ausführlicheren Stellen, aufgeklappt unter „Mehr dazu“ |
| `thread` | T3-Code-Thread, in dem ein Agent an dem Schritt arbeitet, als Erwähnung im Format `[Thread: Titel; ref=…]` |

```steps
- [x] prep: Daten vorbereiten | owner: Team | updated: 2026-11-01
- [~] run: Verarbeitung ausführen | next: Stichprobe prüfen | after: prep | done-when: alle Eingaben verarbeitet und Fehler geprüft | owner: Team | updated: 2026-11-01
  Wir ergänzen fehlende Angaben in den ausgelesenen Positionen. Erst danach lassen sich die Preise verschiedener Lieferanten vergleichen.
- [ ] review: Ergebnisse prüfen | after: run | updated: 2026-11-01
- [!] approve: Freigabe einholen | waiting-for: Rückmeldung | updated: 2026-11-01
- [ ] publish: Ergebnisse übernehmen | after: review, approve | updated: 2026-11-01
- [ ] docs: Dokumentation vorbereiten | updated: 2026-11-01
```

Der Titel sagt das Ergebnis des Schritts. Die Beschreibung sagt in ein bis drei Sätzen, was passiert und warum es wichtig ist, und der erste Satz muss allein verständlich sein. Ohne expliziten Statustext wird er in der Übersicht als gekürzte Vorschau gezeigt. Interne Kürzel brauchen eine Erklärung. Mehrere eingerückte Zeilen werden zu einem Absatz zusammengefasst. Ausführliches gehört in einen Abschnitt mit derselben Kennung wie der Schritt, also `## Badges {#badges updated=…}` zum Schritt `badges`. Der Schritt verlinkt dann von selbst darauf.

Sobald ein Schritt im Block `after` hat und keiner eine `priority`, zeigt die Liste die Reihenfolge. Jede Stufe ist eine Gruppe mit Nummer: Stufe 1 sind die Schritte ohne Vorgänger, jeder andere Schritt steht eine Stufe hinter seinem spätesten Vorgänger. Was in einer Stufe steht, kann parallel laufen, das sagt die Gruppenleiste dazu. Die Nummer zählt auch erledigte Vorgänger mit, deshalb verschiebt sie sich nicht, wenn man etwas abhakt. Erledigte Schritte bleiben mit Haken in ihrer Stufe, und eine ganz erledigte Stufe heißt „Erledigt“ und ist eingeklappt. Eine Stufe mit einem Schritt, der jetzt starten kann oder läuft, heißt „Jetzt“, die übrigen „Danach“. So liest man einen Plan von oben nach unten und hakt ihn in dieser Reihenfolge ab.

Ohne `after` gruppiert die Liste nach Fortschritt: Todo, In Progress, In Review, Backlog, On Hold, Done, Canceled und Duplicate. Leere Gruppen entfallen. Jede Gruppenleiste lässt sich per Klick oder mit Enter beziehungsweise Leertaste ein- und ausklappen, auch „Done“. Name und Anzahl bleiben sichtbar. Alle Gruppen starten aufgeklappt; im Druck erscheinen auch eingeklappte Schritte. Die Form des Icons steht für den Fortschritt, seine Farbe und das Zuständigkeitsbadge für den nächsten Verantwortlichen. Blau bedeutet bei mir, violett abgegeben, grau neutral. Das Badge zeigt nur den Namen, ohne diese Begriffe als Präfix. Ohne Namen steht dort „Nicht zugeordnet“, aber nur, wenn im selben Block mindestens ein Schritt einen `owner` hat. Hat keiner einen, entfällt das Badge, weil es in jeder Zeile dasselbe sagen würde. Die Zuständigkeit bleibt als Tooltip erhalten. Die Fortschrittsbeschriftung steht in der Gruppenüberschrift und im Tooltip, in einer Liste nach Priorität zusätzlich als Badge in der Zeile. Die Farben gelten auch für Abhängigkeitslinks. Ein Todo bei einer anderen Person hat kein grünes Startsymbol.

| `workflow` | Checkbox | Anzeige und Icon |
| --- | --- | --- |
| `todo` | `[ ]` | Todo, leerer Kreis |
| `in-progress` | `[~]` | In Progress, Kreis mit gefülltem Viertel |
| `review` | `[~]` | In Review, Kreis mit gefüllter rechter Hälfte |
| `backlog` | `[ ]` | Backlog, fein gepunkteter Kreis |
| `on-hold` | `[!]` | On Hold, Kreis mit gefülltem Dreiviertel |
| `done` | `[x]` | Done, ausgefüllter Kreis mit Haken |
| `canceled` | `[ ]` | Canceled, ausgefüllter Kreis mit Kreuz |
| `duplicate` | `[ ]` | Duplicate, ausgefüllter Kreis mit zwei Schrägstrichen |

Das gemeinsame Schema `src/steps/schema.js` besitzt erlaubte Werte, Checkboxzuordnung, Beschriftungen und Formen. Ohne neue Felder bleiben alte Checkboxen lesbar und die Zuständigkeit neutral. Offene Schritte mit unerfüllten Voraussetzungen erscheinen ohne expliziten Fortschritt als Backlog, sonst als Todo. Ein explizites Backlog sowie abgegebene, wartende oder verworfene Aufgaben sind keine eigenen Startaktionen. Canceled und Duplicate werden aus dem Fortschrittsnenner und den Arbeitswellen genommen, zählen aber nicht als erfolgreich erledigte Voraussetzungen. Abhängige Aufgaben bleiben deshalb blockiert, bis die Abhängigkeit bewusst korrigiert wird.

Jeder Schritt zeigt Titel, „Aktueller Stand“, Zuständigkeit, Fortschritt, Datum und gegebenenfalls Ticketstatus. Der Statustext bleibt aufgeklappt und im PDF sichtbar. Ein Ticket zeigt seinen originalen Status und Verantwortlichen separat, wenn sie vom bereits angezeigten Fortschritt oder Namen abweichen. Großschreibung und Leerraum allein gelten nicht als Abweichung. Gleiche Angaben werden einmal angezeigt und bleiben in den Ticketfeldern gespeichert. `status` ist die fachliche Zusammenfassung, `workflow` der aktuelle lokale Arbeitsschritt. Beispiel: Ein Ticket ist bereits Staging bei Nino, der noch offene Nachtest steht auf Todo bei Dennis. Erst die erfüllte Abschlussbedingung beendet den Canvas-Punkt.

Ein Klick auf die Zeile klappt Beschreibung, nächste Aktion, Ziel, Detailverweise und den verknüpften Abschnitt auf. Im PDF sind die Details sichtbar. Der Kopierknopf kopiert den Verweis ohne Aufklappen. Der `owner` allein ändert weder Zuständigkeit noch Fortschritt. Unbekannte Werte, Checkboxkonflikte und Ticketmetadaten ohne Ticketlink werden als Fehler gemeldet. Ein Ticket ohne nachgelesenen Status und eine abgegebene Aufgabe ohne Verantwortlichen erzeugen Checker-Warnungen.

Mit `priority` wird aus der Arbeitsliste eine Liste nach Dringlichkeit. Die Gruppen heißen dann „P1 · Dringend“, „P2 · Wichtig“ und „P3 · Später“, jede mit einem Signal-Icon wie in Linear, P1 in warmem Orange und P2 in Sand. Schritte ohne Priorität stehen unter „Noch nicht eingestuft“, fertige wie gewohnt am Ende. Das Status-Icon jeder Zeile bleibt, man sieht also weiter, welcher P1-Punkt schon läuft oder wartet. Die Beschreibung heißt aufgeklappt „Beschreibung“, „Als Nächstes“ erscheint bei jedem offenen Schritt, und P1-Zeilen sind schon aufgeklappt. Aufgeklappt verschwindet in jeder Liste die gekürzte Vorschau unter dem Titel, weil die volle Beschreibung darunter steht.

```steps
- [ ] vorgaben: Zeitraum und Währung abgleichen | priority: P1 | next: Angaben von der Quelle bis zum Formular vergleichen | see: [Zeitraum](03_einladung.md#zeitraum), [Währung](04_rfq.md#waehrung) | updated: 2026-11-04
  Falsche Vorgaben erzeugen Angebote auf unterschiedlichen Grundlagen.
```

Positionsnummern gibt es nicht, weil sie sich bei jedem Zustandswechsel verschieben würden. Die Nummer einer Stufe hängt nur an den Abhängigkeiten und ist keine Position. Wie in Linear ist die feste Kennung der Name eines Schritts. Dependencies zeigen deshalb die Kennung, verlinken auf den Schritt und haben seine Zuständigkeitsfarbe: blau bei mir, violett abgegeben, grau neutral. Erfüllte Voraussetzungen verschwinden. Der Thread erscheint als Badge mit seinem Titel. Der Kopierknopf kopiert einen Verweis wie `/pfad/zur/datei.md#enrich` und hängt den Thread an, falls `thread` gesetzt ist. Den Verweis fügt man in den Chat mit einem Agent ein, damit klar ist, über welchen Schritt man spricht.

Bei der Pflege einer Übersicht liest der Agent verknüpfte Linear-Tickets gezielt nach und aktualisiert `ticket-status`, `ticket-owner`, `status`, `updated` und gegebenenfalls den lokalen Fortschritt und Verantwortlichen. Namen und Status müssen aus der Quelle kommen. `Todo` allein beweist keinen begonnenen Fix. Ein abgeschlossenes Ticket ersetzt keinen erforderlichen Nachtest. Ohne eingerichteten Dienst geschieht der Abgleich bei Bearbeitung oder ausdrücklich gewünschter Aktualisierung. Bei fehlendem Zugriff bleibt der zuletzt belegte Stand mit seiner Prüfgrenze erhalten. Ohne Ticket pflegt der Agent den belegten lokalen Stand. Der Renderer bleibt offline und enthält keine Zugangsdaten.

Mit `ticket-sync: true` kann jeder Schritt seinen Ticketabgleich selbst aktivieren. Ein einmal eingerichteter lokaler Dienst findet solche Schritte in den konfigurierten Projektordnern und aktualisiert alle fünf Minuten ausschließlich `ticket-status`, `ticket-owner` und `ticket-checked`. Einzelne Dateien müssen nicht registriert werden. Lokale Fortschritte, Checkboxen, Zuständigkeiten, Statustexte und deren Daten bleiben erhalten. Das Ticket-Prüfdatum wird bei erfolgreichen Abrufen täglich aktualisiert und nur im Markdown gespeichert. Es verändert weder `updated` noch `visual.as-of`. Die Einrichtung, Einmalabrufe und Dienstverwaltung stehen in [Linear automatisch abgleichen](docs/linear-sync.md).

Der Agent pflegt Zustände, Wartegründe, Abschlussbedingungen und Daten in der Datei. Bei jeder Änderung an einem Schritt setzt er dessen `updated` und das `as-of` des Dokuments auf den aktuellen Tag. Der Renderer berechnet daraus die Übersicht, erkennt aber keinen Arbeitsfortschritt außerhalb der Datei. Unterpunkte gibt es bewusst nicht. Braucht ein Schritt selbst mehrere Schritte, bekommt er einen eigenen Canvas, den er über `see` verlinkt. Unbekannte Felder, doppelte Kürzel, fehlende Vorgänger und Zyklen erscheinen als Fehler mit Zeilennummer.

## Badges

Eine Zeile `badges:` unter `visual:` im Frontmatter ordnet festen Wörtern eine Farbe zu:

```yaml
visual:
  badges: { fertig: ok, offen: warn, fehlt: bad, läuft: info, später: muted }
```

Jede Tabellenzelle, deren ganzer Text eines dieser Wörter ist, erscheint dann als getönte Pille mit Punkt, wie die Health-Werte in LioCare. Groß- und Kleinschreibung spielt keine Rolle. Die Farben sind `ok` grün, `warn` gelb, `bad` rot, `info` sandfarben und `muted` grau, andere Werte werden ignoriert. Kopfzeilen, Zellen mit weiterem Text und Tabellen in Codeblöcken bleiben, wie sie sind. In der Datei bleibt die Tabelle eine normale Markdown-Tabelle.

## Karten

Eine Karte ist ein Callout mit `[!card …]` in der ersten Zeile. Danach folgen Icon und Farbe in beliebiger Reihenfolge, dann der Titel. Darunter steht normales Markdown mit Listen, Links und Tabellen:

```markdown
> [!card flag green] E51: Pro Werk anfragen
> Entschieden am 30. Oktober. Wir fragen pro Werk an, weil die Preise je Standort verschieden sind.
```

Icons gibt es aus einer festen Liste: `flag`, `question`, `check`, `warning`, `bulb`, `info`, `pin`, `clock` und `note`. Die Farben sind `green`, `yellow`, `red`, `indigo` und `grey`, wobei `indigo` im Sand-Theme sandfarben erscheint, die Badge-Namen `ok`, `warn`, `bad`, `info` und `muted` gehen auch. Ohne Farbe ist die Karte grau, ohne Icon steht nur der Titel. Unbekannte Wörter werden ignoriert. Eine Karte ersetzt eigene Bausteine für Entscheidungen, Fragen oder Risiken. Auf GitHub erscheint sie als normales Zitat. Normale Zitate und die GitHub-Callouts wie `> [!NOTE]` bleiben, wie sie sind.

## Diagramme

Ein `chart`-Block steht direkt unter der Tabelle mit den Zahlen und sagt nur, welche Spalten wohin gehören. Leerzeilen dazwischen sind erlaubt, anderer Text nicht:

````markdown
| Lieferant | Spend in T€ |
| --- | ---: |
| Lieferant A | 1.240 |
| Lieferant B | 860 |

```chart
type: bar
x: Lieferant
y: Spend in T€
says: Lieferant A macht den größten Teil des Spends aus.
basis: Rechnungen 2025
```
````

| Feld | Bedeutung |
| --- | --- |
| `type` | Pflicht. Der Diagrammtyp aus der Tabelle darunter |
| `x` | Pflicht. Spalte mit den Kategorien, Wochen, Klassen oder Namen. Die Reihenfolge kommt aus der Tabelle |
| `y` | Pflicht. Spalte mit den Zahlen. Mehrere Spalten mit Komma ergeben mehrere Reihen |
| `says` | Pflicht. Die Aussage in einem Satz, steht fett über dem Diagramm |
| `basis` | Pflicht. Worauf die Zahlen beruhen, steht klein darunter als „Grundlage:“ |
| `source` | Wo die Auswertung liegt, am besten als Link. Steht unter der Grundlage als „Quelle:“. Optional, aber `check` warnt, wenn sie fehlt |
| `color` | Spalte, nach der Balken gestapelt oder Linien und Punkte getrennt werden |
| `percent` | `yes` rechnet gestapelte Balken auf 100 % |
| `grouped` | `yes` stellt mehrere Reihen nebeneinander statt gestapelt |
| `orientation` | `horizontal` oder `vertical`. Ohne Angabe liegen Balken quer, wenn ein Name länger als zwölf Zeichen ist oder es mehr als acht Balken sind |
| `target` | Bei `progress` Pflicht: Spalte mit dem Zielwert jeder Zeile |
| `label` | Bei `scatter`: Spalte mit dem Namen, der an jedem Punkt steht |
| `note` | Bei `kpi`: Spalte mit dem kleinen Hinweis unter dem Wert |

Den Typ wählt man danach, was der Leser mit den Zahlen tun soll:

| `type` | Wofür | Tabelle |
| --- | --- | --- |
| `bar` | Größen vergleichen, mit `color` gestapelt, mit `grouped: yes` nebeneinander | Kategorie und eine oder mehrere Zahlenspalten |
| `line` | Verlauf über Zeit | Wochen, Monate oder ISO-Daten und Zahlen |
| `histogram` | Verteilung, schon ausgezählt | Klassen und Anzahl |
| `share` | Ein Ganzes in höchstens sechs Teile, mehr fasst „Sonstige“ zusammen | Teil und Betrag |
| `heatmap` | Matrix, etwa Typ mal Bereich, jede Zelle mit Wert | Zeilen in `x`, Spalten in `y` |
| `waterfall` | Brücke vom Startwert über Zu- und Abgänge zum Ergebnis | Erste Zeile Start, danach Änderungen, Zeilen mit „Gesamt“ oder „Total“ am Anfang für Zwischenstände, etwa „Total in scope“ |
| `pareto` | Wenige große Teile tragen das meiste, mit kumuliertem Anteil und 80-%-Linie | Teil und Betrag, Reihenfolge egal |
| `scatter` | Zusammenhang zweier Zahlen, höchstens drei Farben | Zwei Zahlenspalten, optional `label` und `color` |
| `progress` | Stand gegen Ziel | Name, erledigt, Ziel |
| `kpi` | Wenige Kennzahlen, jede in einer eigenen Karte, Aussage und Grundlage stehen ohne Karte darum. Der Wert steht wie in der Tabelle | Name, Wert, optional Hinweis |

Zeilen, die „Gesamt“, „Summe“ oder „Total“ heißen, lässt jedes Diagramm weg, damit die Summe nicht als eigener Balken erscheint. Nur der Wasserfall nutzt sie als Zwischenstand. Torten- und Ringdiagramme gibt es bewusst nicht, weil Balken Anteile genauer vergleichbar machen. Für ein Ganzes in wenigen Teilen ist `share` gedacht.

Zahlen dürfen deutsch oder englisch geschrieben sein, mit Prozentzeichen, Währung und Größenwort wie `USD 22 m`, `2.23 bn` oder `3,5 Mio. €`. Das Größenwort bleibt Beschriftung: Der Wert ist die Zahl, wie sie dasteht, deshalb gehört die Größe in `basis` oder die Spaltenüberschrift. Leere Zellen und Striche werden übersprungen. Eine einzelne Reihe zeigt ihre Werte an den Balken, Anteile, Heatmap und Wasserfall beschriften jede Fläche. Linien über ISO-Daten oder reine Zahlen bekommen eine echte Zeitachse beziehungsweise Zahlenachse. Der Parser übersetzt Tabelle und Block in einen `vega-lite`-Block, den MPE selbst zu SVG zeichnet, in der Vorschau wie im PDF. Die Farben kommen aus der geprüften Palette des Skills `dataviz` und wechseln im Dunkelmodus auf ihre dunklen Stufen. Fehlt ein Pflichtfeld, eine Spalte oder die Tabelle, steht statt des Diagramms ein Fehlerkasten mit der Zeile. Für Sonderfälle bleibt ein roher `vega-lite`-Block.

## Skalen, Galerien und Vergleiche

Drei kleinere Blöcke für Inhalte, die sonst als Tabelle oder Aufzählung enden. Alle haben optional `says` als Überschrift und zeigen bei Fehlern einen Fehlerkasten mit Zeile.

`scale` zeigt Schwellen und Bereiche als ein Band, etwa Health States oder Toleranzen:

````markdown
```scale
says: Ab 70 Punkten gilt ein Kunde als gesund.
unit: Punkte
- 0–40: Kritisch | bad
- 40–70: Gefährdet | warn
- 70–100: Gesund | ok
marker: 64 | Kunde B
basis: Health Score
```
````

Jede Zeile `- von–bis: Name | Farbe` ist ein Bereich. Statt `–` gehen auch `-`, `..`, `bis` und `to`. Die Bereiche steigen auf und schließen lückenlos aneinander an. Farben sind die Badge-Farben `ok`, `warn`, `bad`, `info` und `muted`, ohne Angabe `muted`. `marker: Wert | Text` setzt eine Markierung über das Band und darf mehrmals vorkommen. Liegen zwei Markierungen dicht beieinander, rückt die zweite eine Zeile höher. `unit` steht hinter der letzten Grenze, `basis` und `source` darunter wie bei Diagrammen.

`gallery` stellt Bilder nebeneinander, etwa Screenshots oder hell und dunkel:

````markdown
```gallery
says: Der Anteilsbalken hell und dunkel.
columns: 2
![Anteile hell](bilder/anteile-hell.png) Helles Theme
![Anteile dunkel](bilder/anteile-dunkel.png) Dunkles Theme
```
````

Jede Zeile ist ein normales Markdown-Bild, der Text dahinter die Bildunterschrift. Ohne Text gilt der Alternativtext. `columns` ist 1 bis 6, ohne Angabe stehen bis zu drei Bilder in einer Reihe. Mehr Bilder als Spalten laufen in weitere Reihen, so wird die Galerie zum Raster. Die Bilder bleiben Markdown, deshalb löst MPE relative Pfade in Vorschau und PDF auf wie bei jedem anderen Bild. Auf GitHub erscheint der Block als Codeblock mit den Bildpfaden.

`compare` stellt zwei bis vier Ansätze nebeneinander:

````markdown
```compare
says: Der Parser-Hook reicht vorerst.
- Parser-Hook in MPE | empfohlen
  Unser Kern läuft vor dem Markdown-Rendering.
  + läuft auch im PDF-Export
  - kein `Intl`
- Eigene VS-Code-Extension
  + volle Kontrolle über das Preview
  - jeder muss sie installieren
```
````

Eine Option beginnt mit `- Titel`. Darunter stehen eingerückt Fließtext, `+ Vorteil` und `- Nachteil`. `| empfohlen` oder `| recommended` markiert höchstens eine Option, sie bekommt das Badge „Empfehlung“. Die Spalten brechen bei schmalen Fenstern um. Eine Begründung gehört in `says` oder in den Text darunter.

## Verweise und Begriffe

Eine Karte, deren Titel mit einer ID beginnt, definiert diese ID. Das gilt für Kürzel mit Zahl wie `E51`, `ER-4` oder `Q12` und für Wort und Zahl wie `Frage 6`, jeweils gefolgt von einem Doppelpunkt:

````markdown
> [!card flag green] E51: Pro Werk anfragen
> Wir fragen pro Werk an, weil die Preise je Standort verschieden sind.
````

Steht `E51` sonst irgendwo im Fließtext, in Listen, Tabellen oder Karten, wird es zum Link auf die Karte, und beim Hovern erscheint ihr Titel. IDs ohne Karte bleiben Text.

Begriffe stehen in einem `glossary`-Block, eine Zeile je Begriff:

````markdown
```glossary
PO: Bestellung im SAP, eine Nummer kann mehrere Positionen haben
MPE: Markdown Preview Enhanced
```
````

Der Block erscheint als Tabelle mit Begriff und Bedeutung. Im Text wird ein Begriff beim ersten Auftreten pro Abschnitt zum Link auf seine Zeile, beim Hovern steht die Erklärung. Groß- und Kleinschreibung zählen, und nur ganze Wörter werden erkannt, `PO` also nicht in `POS`. In Überschriften, Code, Links, HTML und in `steps`-Blöcken wird nichts verlinkt.

Definitionen gelten nur in ihrer eigenen Datei, weil der Parser keine anderen Dateien lesen kann. Doppelte IDs oder Begriffe meldet das Check-Skript, verlinkt wird dann die erste Stelle.

## Wasserzeichen

Seiten mit Kundendaten tragen `share: intern` unter `visual:` im Frontmatter, auf Englisch geht auch `internal`. Im Preview zeigt das Stand-Band dann ein rotes Badge „Intern“ mit Schloss, damit man es vor dem Export sieht. Im PDF steht oben rechts auf jeder Seite eine kleine rote Zeile „INTERN · nicht weitergeben · Stand …“ mit dem Datum aus `as-of`. Sie sitzt im Seitenrand und überdeckt deshalb keinen Inhalt. Mit `lang: en` heißt es „INTERNAL · do not share“. Andere Werte von `share` ändern nichts. Das Wasserzeichen schützt nicht gegen Absicht, sondern gegen Versehen. Dass das Feld auf Kundenseiten nicht fehlt, prüft das Check-Skript.

## Abschnitte

Ein Abschnitt bekommt eine feste Kennung und das Datum seiner letzten Änderung direkt in die Überschrift:

```markdown
## Regeln für das Format {#format updated=2026-11-01}
```

Im Preview verschwinden die geschweiften Klammern. Unter der Überschrift stehen dann das Datum als Badge und ein Kopierknopf für `pfad.md#format`. Die Kennung selbst erscheint nicht, sie steckt im kopierten Verweis. Ein altes oder fehlendes Datum erscheint wie bei Schritten in Warnfarbe. Überschriften ohne Klammern bleiben unverändert. Auf GitHub sind die Klammern als Text sichtbar.

Die Kennungen sind die Übersicht für Agents. `grep -n '^## ' datei.md` zeigt pro Abschnitt eine Zeile mit Kennung, Datum und Titel, ohne dass die ganze Datei gelesen werden muss. Bevor ein Agent etwas ergänzt, liest er diese Liste, schreibt in den zuständigen Abschnitt und setzt dessen `updated` auf heute. Einen neuen Abschnitt legt er nur für ein Thema an, das noch keiner abdeckt.

## Toggles und Divider

Ein `toggle`-Block fasst ergänzenden Inhalt hinter einem aufklappbaren Titel zusammen:

````markdown
```toggle
title: Technischer Kontext, Vorbereitung und Kopiertexte
---
Hier stehen **Details**, Listen, Tabellen und [Quellen](details.md).
```
````

`title:` ist Pflicht. Mit `open: true` vor der Trennzeile beginnt der Toggle aufgeklappt, sonst bleibt er geschlossen. Der Inhalt nach `---` ist Markdown, HTML wird als Text angezeigt. Für Codeblöcke im Inhalt außen vier Backticks verwenden. Öffnen und Schließen funktionieren auch per Tastatur und ohne Preview-Skripte. Im PDF bleibt der Inhalt sichtbar. Bestehende HTML-Toggles ohne eigene CSS-Klasse (`<details><summary>…</summary>…</details>`) bekommen dieselbe Gestaltung. Die aufklappbaren Gruppen und Zeilen der Schrittliste behalten ihre eigene Darstellung.

Ein alleinstehendes `---`, `***` oder `___` mit Leerzeilen davor und danach ergibt einen dezenten Divider über die ganze Textbreite. Importierte einzelne Langstriche (`—` oder `–`) werden ebenfalls als Divider dargestellt. Striche im Fließtext und in Codeblöcken bleiben Text.

## Prüfen

```bash
npm run check -- datei.md ordner/
node scripts/check.mjs --strict datei.md
```

Das Check-Skript nutzt dieselben Parser wie der Renderer. Im Quell-Repository dafür einmal `npm install` ausführen; die Nachrichten-Vorschau verwendet das bereits eingebundene `markdown-it`. Fehler sind Blöcke, die im Preview als Fehlerkasten erscheinen würden. Warnungen sind fehlende Daten, offene Schritte ohne Beschreibung, Diagramme ohne `source`, ein Stand älter als sieben Tage, ein `as-of` älter als das neueste `updated`, unbekannte Wörter in Karten und Badges, doppelt definierte IDs und Begriffe und Dateien unter `Customers/` ohne `share: intern`. Der Exit-Code ist 1 bei Fehlern, mit `--strict` auch bei Warnungen. Agents lassen es nach dem Schreiben laufen, so steht es im Skill `visual-markdown`.

## Mermaid-Diagramme

Das Theme nutzt Farb-Variablen (`--m-node`, `--m-cluster`, `--m-stroke`, `--m-line`, `--m-text`) für hell und dunkel, sodass sich Farben an einer Stelle ändern lassen.

Zusätzlich gibt es zwei Klassen, die man im Diagramm setzen kann:

```mermaid
flowchart LR
    A["<b>Normal</b>"] --> B["<b>Hervorgehoben</b><br/>Zweite Zeile"]:::accent
    S(( )):::dot --> A
```

- `:::accent`: in Sand hervorgehobene Box
- `:::dot`: gefüllter Punkt, zum Beispiel für Start und Ende
- `:::ok`, `:::warn`, `:::bad`: grün, gelb, rot für Status
- `:::code`, `:::llm`, `:::human`, `:::gate`, `:::store`: Knotenarten (Code, Modell, Mensch, Entscheidung, Ablage), jeweils mit hellem und dunklem Farbpaar

Das Theme erzwingt Füllung, Rand und Textfarbe mit `!important`. Ein `classDef`, `style` oder `color:` im Diagramm hilft deshalb nicht. Diagramme weisen nur Klassen zu. `npm run check` meldet Farben, unbekannte Klassen, Knoten ohne Klasse, Rauten und zu lange Beschriftungen.

Boxen mit Titel und Beschreibung schreibt man als `["<b>Titel</b><br/>Beschreibung"]`.

Unter jedes Diagramm setzt der Renderer eine Legende der Knotenarten, die darin vorkommen, sobald es mindestens zwei sind. Er liest sie aus `:::art` und `class a,b art`. Eine Legende in Worten ist deshalb nur noch für `ok`, `warn`, `bad` und `accent` nötig, weil deren Bedeutung je nach Diagramm wechselt.

## flow

Ein Ablauf, bei dem ein Knoten mehr als seinen Namen braucht. Oben steht ein normales Mermaid-Flowchart mit kurzen Knotennamen, nach der Trennzeile `---` eine Notiz je Knoten. Mermaid zeichnet die Form wie bisher, auch Abzweigungen und Schleifen.

````markdown
```flow
says: Je Lieferant, Position für Position.
flowchart LR
  daten["Datenfehler prüfen"]:::code --> was{{"Was tun?"}}:::gate
  was -->|nicht erklärt| ziel["Zielpreis an Lieferant"]:::human
  was -->|erklärt| ann(["Annehmen"])
---
daten: Einheit, Incoterm und Menge müssen zur Baseline passen. | von Hand
was: Den Zielpreis ändern darf nur der Category Owner.
ziel: Ziel ist die Baseline als Dollarbetrag. | Idee
```
````

| Teil | Bedeutung |
| --- | --- |
| `says:` | Optional, Aussage über dem Diagramm |
| Diagramm | Ab der Zeile mit `flowchart` oder `graph` bis `---`, Klassen wie unter [Mermaid-Diagramme](#mermaid-diagramme) |
| `knoten: Text \| Badge` | Notiz zu einem Knoten des Diagramms. Der Badge nach dem letzten ` \| ` ist optional und bekommt seine Farbe aus `visual.badges`, sonst grau. Eingerückte Zeilen gehören zur Notiz darüber |

Jeder Knoten mit Notiz bekommt im Diagramm die Nummer seiner Notiz vor den Namen. Darunter folgen die Legende und die Notizen: Nummer in der Farbe der Knotenart im Stil der Badges, Knotenname, Art, Badge, Erklärung. Haben die Pfeile eines Knotens Beschriftungen, erscheinen sie als Ausgänge mit Ziel, etwa „nicht erklärt → 3 Zielpreis an Lieferant“. Man schreibt sie also nur einmal. Eine Notiz zu einem Knoten, den es im Diagramm nicht gibt, ist ein Fehler.

Abgrenzung: Ein Diagramm, dessen Knoten mit ihrem Namen auskommen, bleibt ein normaler `mermaid`-Block. Arbeit mit Zuständigen und Stand bleibt `steps`.

## Bekannte Grenzen

- Mermaid rundet Rauten nicht ab und setzt Abzweigungen immer eine Ebene tiefer. Für Entscheidungen sind deshalb Sechsecke `{{"..."}}` mit etwas Padding im Label im Einsatz.
- Die Schriftgröße der Diagramme kommt aus `config.js`. Per CSS geändert, wird Text abgeschnitten, weil Mermaid die Boxbreite vor dem Styling misst.
- Ob das Layout bei neuen Mermaid-Versionen stabil bleibt, ist ungeprüft. Getestet ist die Version aus MPE 0.8.39.
- Ein Klick auf einen Knoten im `flow` springt nicht zur Notiz. Mermaid erlaubt Klick-Links nur mit `securityLevel: loose`, und das würde Skripte in Diagrammen zulassen. Die Nummer verbindet Knoten und Notiz.
