---
visual:
  status: In Arbeit
  created: 2026-10-30
  as-of: 2026-10-30
  share: intern
---
# Vergabe Nordwerk: Vergleich zur Hälfte, Export wartet auf den Zugang

Die Ventile für Werk Nord und Werk Süd sollen bis Mitte November vergeben sein. Johannes hat zwei der vier Angebote verglichen, der Export nach SAP wartet seit dem 24. Oktober auf den Systemzugang der IT Nordwerk. Am Ende entscheidet Frau Berger aus der Einkaufsleitung, ob die Vergabe auf mehrere Lieferanten aufgeteilt werden darf (E12).

## Nächste Schritte {#schritte updated=2026-10-30}

```steps
- [~] vergleich: Angebote der vier Lieferanten vergleichen | owner: Johannes | status: Kessler und Armatec verglichen, Huber und Valvo fehlen noch | updated: 2026-10-30
  Angebote liegen von Kessler, Armatec, Huber und Valvo vor. Der Vergleich läuft in Lio.
- [~] abdeckung: Angebotsvergleich → Summe: Teilangebote wirken billiger | owner: Nino | responsibility: delegated | ticket: [ASK-412](https://linear.app/lio/issue/ASK-412) | ticket-status: In Review | ticket-owner: Nino | status: Fix liegt bei Nino im Review. Johannes hält ihn für live, Linear sagt noch In Review | done-when: Dennis hat die Summe mit Teilangeboten auf Prod nachgetestet | updated: 2026-10-30
  Ein Teilangebot wirkt günstiger, weil die Summe nicht zeigt, wie viele Positionen bepreist sind. Den Nachtest macht Dennis, sobald der Fix auf Prod ist.
- [!] export: Positionen nach SAP exportieren | owner: Johannes | waiting-for: Systemzugang IT Nordwerk | since: 2026-10-24 | updated: 2026-10-30
  Ohne Zugang kann Johannes die Positionen nicht übertragen.
- [ ] tickets: Drei Tickets zur Lieferantenübersicht schreiben | owner: Dennis | responsibility: self | updated: 2026-10-30
  Die Spalte „Lieferzeit“ ist leer, die Sortierung nach Preis läuft falsch herum und bei Huber fehlt die Währung.
- [ ] entscheidung: E12 entscheiden: Teilvergabe oder Komplettvergabe | after: vergleich | owner: Frau Berger | updated: 2026-10-30
  Frau Berger aus der Einkaufsleitung entscheidet auf Grundlage des Vergleichs, die Optionen stehen unter E12.
- [ ] bestellung: Bestellung in SAP anlegen | after: entscheidung, export | updated: 2026-10-30
  Wer die Bestellung anlegt, steht noch nicht fest.
```

## Ablauf {#ablauf updated=2026-10-30}

Die Vergabe steht beim Vergleich in Lio. Anfrage und Angebote sind durch.

```mermaid
flowchart LR
  A["Anfrage an Lieferanten"]:::human --> B["Angebote sammeln"]:::store
  B --> C["Vergleich in Lio"]:::code
  C --> D{{"Entscheidung<br/>Einkaufsleitung"}}:::gate
  D --> E["Bestellung in SAP"]:::store
```

## Entscheidung E12 {#entscheidungen updated=2026-10-30}

> [!card question yellow] E12: Teilvergabe erlauben oder alles an einen Lieferanten?
> Offen. Frau Berger entscheidet, sobald der Vergleich steht.

```compare
says: Die Teilvergabe ist günstiger, macht aber mehr Aufwand beim Bestellen.
- Teilvergabe
  + günstiger
  - mehr Aufwand beim Bestellen
- Komplettvergabe
  + einfacher zu bestellen
  - etwa 9 % teurer
```

## Einsparung {#einsparung updated=2026-10-30}

| Werk | Einsparung (EUR) |
| --- | --- |
| Werk Nord | 42000 |
| Werk Süd | 18500 |

```chart
type: bar
x: Werk
y: Einsparung (EUR)
says: Werk Nord trägt den größten Teil der Einsparung.
basis: Einsparung gegenüber Vorjahr
source: savings-q3.xlsx, Blatt Werke
```

Die Auswertung nennt auch Werk West mit 7.200 EUR. Werk West gehört nicht zu dieser Vergabe und fehlt deshalb im Diagramm.
