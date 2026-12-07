# Welcher Agent-Text sich lohnt

Seit `npm run check` die mechanischen Schreibregeln prüft, bringt zusätzlicher Text für Agents nur noch wenig, aber verlässlich etwas. Neun Läufe mit drei Textständen haben je zwei echte Aufgaben gelöst: eine rohe Notiz in eine Statusseite umwandeln und eine bestehende Seite mit Neuigkeiten aktualisieren. Der volle Skill lag in jedem Lauf vorn, aber nur 3 Punkte vor der README und 8 vor der Minimalanweisung. Die vorher festgelegte Schwelle waren 6 Punkte je Stufe. Nach der Regel wäre der Skilltext entfallen. Behalten wird trotzdem Stand A, siehe Ergebnis. Die gefundenen Fehlerbilder sind jetzt Prüfungen im Check.

## Aufbau

Vor dem ersten Lauf festgelegt, siehe [PREREGISTRATION.md](PREREGISTRATION.md). Basis war Commit `18b092c`, also schon mit den neuen Prüfungen und dem gekürzten Skill. Die drei Stände unterschieden sich nur im Text:

| Stand | Text für Agents |
| --- | --- |
| A | Root-Anweisung, Skills `visual-markdown` und `mermaid-theme`, README, Beispiele, Canvasse |
| B | Root-Anweisung, README, Beispiele, Canvasse |
| C | Nur die Root-Anweisung: jede Datei mit `npm run check -- --strict` prüfen |

Jeder Lauf war Claude Opus 5.5 (effort medium) in einem eigenen Worktree, auf einem Branch ohne Historie mit neutralem Namen. Bewertet haben die Proben in [probe.mjs](probe.mjs), maximal 106 Punkte, und ein Modell einer anderen Familie (GPT 6.2 Sol). Es bekam nur die Ausgaben unter Zufallskennungen und vergab nach [judge-rubric.md](judge-rubric.md) maximal 20 Punkte.

## Ergebnis

| Stand | Läufe (Proben + Bewertung) | Median | Proben | Bewertung |
| --- | --- | ---: | --- | --- |
| A | 123, 125, 124 | 124 | 106, 106, 106 | 17, 19, 18 |
| B | 121, 121, 121 | 121 | 104, 104, 104 | 17, 17, 17 |
| C | 117, 116, 116 | 116 | 104, 102, 102 | 13, 14, 14 |

A minus B ist 3, B minus C ist 5, beides liegt unter der Schwelle von 6. Nach der vorab festgelegten Regel wären der Skilltext und der Verweis auf README und Beispiele entfallen. Weil A jeden einzelnen Lauf gewonnen hat und der Abstand beim Urteil des Bewerters liegt, also genau dort, wo kein Check hilft, hat Dennis am 7. Dezember entschieden, Stand A zu behalten. Gelöscht bleiben nur die Testszenarien, die kein Lauf geöffnet hat. Die Ausgaben jedes Laufs liegen unter [results/](results/).

## Wo Text geholfen oder geschadet hat

- **Erstellungsdatum.** Alle drei B-Läufe haben `created` auf den Tag der Übernahme gesetzt, alle A- und C-Läufe auf das Datum der Notiz. Hier hat die README geschadet, weil sie nur „Erstellungsdatum“ sagte. Der Check warnt jetzt, wenn `created` nach `as-of` liegt, und die README sagt es genauer.
- **Unveränderte Schritte.** Zwei von drei C-Läufen haben das Datum eines Schritts hochgesetzt, an dem sie nichts geändert hatten. Der Check vergleicht eine bearbeitete Datei jetzt mit der committeten Version und meldet das.
- **Umgangene Warnung.** Alle drei A-Läufe haben die Warnung zum gemeinsamen `next:` umgangen und denselben Text stattdessen in den `status` jedes Eintrags geschrieben. Der Check meldet jetzt auch drei gleiche `status`.
- **Lesbarkeit.** Den größten Abstand gab es beim Urteil des Bewerters. Ohne Text haben C-Läufe Zuständige ohne Grundlage eingetragen und eine offene Frage zur Voraussetzung gemacht. Das ist der Teil, den kein Check fängt, und er hat B gegenüber C im Schnitt gut 3 Punkte gebracht.
- **Wissen aus Code.** C-Läufe haben 13 bis 16 Dateien aus `src/` gelesen und das Format daraus gelernt, A- und B-Läufe höchstens 3.

## Nie geöffnet

Kein Lauf hat `skills/visual-markdown/tests/*.md`, `skills/visual-markdown-feedback/SKILL.md`, `docs/linear-sync.md` oder `docs/playbook/canvases/flow-block.md` gelesen. Die Testszenarien sind gelöscht. Der Feedback-Skill bleibt, weil keine der Aufgaben Feedback betraf. Getestet ist er damit nicht. Die beiden Doku-Dateien sind für Menschen geschrieben und bleiben.

## Prüfung auf Lecks

Kein Lauf hat das Skill-Tool benutzt, in die Git-Historie geschaut oder Dateien außerhalb seines Worktrees gelesen. Die einzigen Pfade außerhalb waren Zwischendateien, in denen das Tool die Ausgabe eigener Befehle ablegt. Gelesen wurde nur über Befehle und das Read-Tool. Der Skill-Katalog mit den Beschreibungen stand in allen Ständen gleich im Systemprompt.

## Grenzen

Es waren zwei Aufgaben aus einem Themenfeld, mit drei Läufen je Stand und einem Modell. Der ursprüngliche, ungekürzte Skill war nicht im Test, nur der schon gekürzte. Mit den neuen Prüfungen bewertet, fallen A auf 100 und B auf 98 Proben-Punkte, C bleibt bei 102 bis 104, weil die Proben jetzt die gefundenen Fehlerbilder mitzählen. Bei einem C-Lauf (`esche`) zieht die Probe für das Datum der Bestellung zu Unrecht ab, weil der Lauf den Schritt inhaltlich ergänzt hat.

## Wiederholen

Die Eingaben liegen in [fixtures/](fixtures/). `node eval/skill-ablation/probe.mjs <ordner mit status.md und bestand.md>` bewertet einen Lauf.
