---
visual:
  status: In Arbeit
  created: 2026-12-07
  as-of: 2026-10-30
  lang: de
  share: intern
---
# Vergabe Nordwerk: Vergleich zur Hälfte durch, Export wartet auf den Zugang

Die Ventile für Werk Nord und Werk Süd sollen bis Mitte November vergeben sein, entscheiden muss am Ende die Einkaufsleitung (Frau Berger). Die Angebote aller vier Lieferanten liegen vor, Johannes hat zwei davon verglichen. Der Export nach SAP wartet seit dem 24. Oktober auf den Systemzugang der IT Nordwerk, und E12 ist noch offen. Die Seite gibt den Stand vom 30. Oktober wieder.

## Nächste Schritte {#schritte updated=2026-10-30}

```steps
- [~] vergleich: Angebote der vier Lieferanten vergleichen | workflow: in-progress | responsibility: delegated | owner: Johannes | status: Kessler und Armatec sind verglichen, Huber und Valvo fehlen noch | done-when: Alle vier Angebote stehen im Vergleich | updated: 2026-10-30
  Angebote liegen von Kessler, Armatec, Huber und Valvo vor. Der Vergleich ist die Grundlage für die Entscheidung der Einkaufsleitung.
- [~] abdeckung: Angebotsvergleich → Summe: Teilangebote wirken billiger | workflow: review | responsibility: delegated | owner: Nino | ticket: [ASK-412](https://linear.app/lio/issue/ASK-412) | ticket-status: In Review | ticket-owner: Nino | status: Der Fix liegt laut Linear bei Nino im Review. Johannes meint, er sei schon live, belegt ist das nicht. | done-when: Dennis hat die Summe mit Teilangeboten auf Prod nachgetestet | updated: 2026-10-30
  Ein Teilangebot wirkt günstiger, weil die Summe nicht zeigt, wie viele Positionen bepreist sind. Den Nachtest macht Dennis, sobald der Fix auf Prod ist.
- [!] export: Positionen nach SAP exportieren | workflow: on-hold | responsibility: delegated | owner: Johannes | waiting-for: Systemzugang IT Nordwerk | since: 2026-10-24 | updated: 2026-10-30
  Ohne den Zugang kann Johannes die Positionen nicht übertragen. Den Export macht er, sobald die IT Nordwerk ihn freischaltet.
- [ ] entscheidung: Vergabe entscheiden | after: vergleich | owner: Frau Berger | responsibility: delegated | updated: 2026-10-30
  Die Einkaufsleitung entscheidet auf Basis des Vergleichs, dazu gehört E12.
- [ ] bestellung: Bestellung in SAP anlegen | after: entscheidung, export | updated: 2026-10-30
  Letzter Schritt der Vergabe. Wer die Bestellung anlegt, steht noch nicht fest.
- [ ] lieferzeit: Ticket schreiben: Spalte „Lieferzeit“ leer | workflow: todo | responsibility: self | owner: Dennis | updated: 2026-10-30
  In der Lieferantenübersicht bleibt die Spalte „Lieferzeit“ leer.
- [ ] sortierung: Ticket schreiben: Preissortierung falsch herum | workflow: todo | responsibility: self | owner: Dennis | updated: 2026-10-30
  In der Lieferantenübersicht sortiert die Sortierung nach Preis in der falschen Richtung.
- [ ] waehrung: Ticket schreiben: Währung bei Huber fehlt | workflow: todo | responsibility: self | owner: Dennis | updated: 2026-10-30
  In der Lieferantenübersicht steht beim Angebot von Huber keine Währung.
```

## Ablauf {#ablauf updated=2026-10-30}

```mermaid
flowchart LR
    S(( )):::dot --> A["<b>RFQ</b><br/>Anfrage raus"]:::human
    A --> B["Angebote sammeln"]:::human
    B --> C["Vergleich in Lio"]:::accent
    C --> D{{"Entscheidung Einkaufsleitung"}}:::gate
    D --> E["Bestellung in SAP"]:::code
```

Hervorgehoben ist der Schritt, an dem die Vergabe gerade steht.

## Offene Entscheidung {#entscheidungen updated=2026-10-30}

> [!card question yellow] E12: Teilvergabe erlauben oder alles an einen Lieferanten?
> Entscheidet Frau Berger.
>
> - **Teilvergabe:** günstiger, aber mehr Aufwand beim Bestellen
> - **Komplettvergabe:** einfacher, aber etwa 9 % teurer

## Einsparung {#einsparung updated=2026-10-30}

| Werk | Einsparung (EUR) |
| --- | ---: |
| Werk Nord | 42000 |
| Werk Süd | 18500 |
| Werk West | 7200 |

```chart
type: bar
x: Werk
y: Einsparung (EUR)
says: Werk Nord trägt den größten Teil der Einsparung.
basis: Einsparung gegenüber Vorjahr
source: savings-q3.xlsx, Blatt Werke
```

Werk West steht in derselben Auswertung, gehört aber nicht zu dieser Vergabe.

## Begriffe {#begriffe updated=2026-10-30}

```glossary
RFQ: Anfrage an die Lieferanten
BANF: Bestellanforderung
```
