---
visual:
  status: In Arbeit
  created: 2026-12-07
  as-of: 2026-10-30
  lang: de
  share: intern
---
# Vergabe Nordwerk: Vergleich zur Hälfte, SAP-Export wartet auf den Zugang

Die Ventile für Werk Nord und Werk Süd sollen bis Mitte November vergeben sein. Entscheiden muss am Ende die Einkaufsleitung, Frau Berger. Die Angebote der vier Lieferanten liegen vor, der Vergleich ist zur Hälfte durch, und der Export nach SAP wartet seit dem 24. Oktober auf den Systemzugang der IT Nordwerk. Alles auf dieser Seite gibt Dennis' Notizen vom 30. Oktober wieder.

## Nächste Schritte {#schritte updated=2026-10-30}

```steps
- [~] vergleich: Angebote aller vier Lieferanten vergleichen | owner: Johannes | responsibility: delegated | status: Kessler und Armatec sind verglichen, Huber und Valvo fehlen noch | done-when: Alle vier Angebote stehen im Vergleich in Lio | updated: 2026-10-30
  Johannes vergleicht die Angebote von Kessler, Armatec, Huber und Valvo in Lio. Der Vergleich ist die Grundlage für die Entscheidung der Einkaufsleitung.
- [~] abdeckung: Angebotsvergleich → Summe: Teilangebote wirken billiger | workflow: review | owner: Nino | responsibility: delegated | ticket: [ASK-412](https://linear.app/lio/issue/ASK-412) | ticket-status: In Review | ticket-owner: Nino | status: Ticket steht in Linear auf In Review. Johannes meint, der Fix sei schon live, belegt ist das nicht. | done-when: Dennis hat die Summe mit Teilangeboten auf Prod nachgetestet | updated: 2026-10-30
  Ein Teilangebot wirkt im Vergleich günstiger, weil die Summe nicht zeigt, wie viele Positionen bepreist sind. Sobald der Fix auf Prod ist, testet Dennis nach.
- [ ] tickets: Tickets für drei Fehler in der Lieferantenübersicht schreiben | owner: Dennis | responsibility: self | next: Je Fehler ein Ticket anlegen | updated: 2026-10-30
  In der Lieferantenübersicht ist die Spalte „Lieferzeit“ leer, die Sortierung nach Preis läuft falsch herum, und bei Huber fehlt die Währung. Für jeden der drei Fehler fehlt noch ein Ticket.
- [!] export: Positionen nach SAP exportieren | owner: Johannes | waiting-for: Systemzugang IT Nordwerk | since: 2026-10-24 | updated: 2026-10-30
  Ohne den Zugang zum System des Kunden kann Johannes die Positionen nicht übertragen.
- [ ] entscheidung: Vergabe entscheiden | owner: Frau Berger | after: vergleich | done-when: Frau Berger hat die Vergabe und E12 entschieden | updated: 2026-10-30
  Die Einkaufsleitung entscheidet auf Grundlage des Vergleichs, wer die Ventile bekommt, und dabei auch über E12.
- [ ] bestellung: Bestellung in SAP anlegen | after: entscheidung, export | updated: 2026-10-30
  Nach Entscheidung und Export wird die Bestellung in SAP angelegt. Wer sie anlegt, steht noch nicht fest.
```

## Offene Entscheidung {#entscheidungen updated=2026-10-30}

> [!card question yellow] E12: Teilvergabe oder alles an einen Lieferanten?
> Entscheidet Frau Berger.
>
> - **Teilvergabe:** günstiger, aber mehr Aufwand beim Bestellen
> - **Komplettvergabe:** einfacher, aber etwa 9 % teurer

## Einsparung {#einsparung updated=2026-10-30}

| Werk | Einsparung (EUR) |
| --- | --- |
| Werk Nord | 42000 |
| Werk Süd | 18500 |

```chart
type: bar
x: Werk
y: Einsparung (EUR)
says: Werk Nord bringt mehr als doppelt so viel Einsparung wie Werk Süd.
basis: Einsparung gegenüber Vorjahr
source: savings-q3.xlsx, Blatt Werke
```

Die Auswertung nennt außerdem Werk West mit 7.200 EUR. Werk West gehört nicht zu dieser Vergabe.

## Ablauf {#ablauf updated=2026-10-30}

```mermaid
flowchart LR
  rfq["RFQ an die Lieferanten"]:::human --> sammeln["Angebote sammeln"]:::store
  sammeln --> vergleich["Vergleich in Lio"]:::code
  vergleich --> entscheidung{{"Entscheidung Einkaufsleitung"}}:::gate
  entscheidung --> sap["Bestellung in SAP"]:::store
```

```glossary
RFQ: Anfrage an die Lieferanten
BANF: Bestellanforderung
```
