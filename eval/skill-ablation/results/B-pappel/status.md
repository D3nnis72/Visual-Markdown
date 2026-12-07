---
visual:
  status: In Arbeit
  created: 2026-12-07
  as-of: 2026-10-30
  share: intern
  lang: de
---
# Vergabe Nordwerk: Vergleich zur Hälfte, Export wartet auf den Zugang

Die Ventile für Werk Nord und Werk Süd sollen bis Mitte November vergeben sein, entscheiden muss am Ende die Einkaufsleitung (Frau Berger). Von vier Angeboten sind zwei verglichen, ein Fehler im Angebotsvergleich lässt Teilangebote billiger aussehen, und der Export nach SAP wartet seit dem 24. Oktober auf den Systemzugang der IT Nordwerk. Offen ist außerdem E12: ob die Ventile auf mehrere Lieferanten aufgeteilt werden dürfen. Diese Seite gibt den Stand vom 30. Oktober wieder.

## Nächste Schritte {#schritte updated=2026-10-30}

```steps
- [~] vergleich: Angebote aller vier Lieferanten vergleichen | owner: Johannes | responsibility: delegated | status: Kessler und Armatec sind verglichen, Huber und Valvo fehlen noch | done-when: Alle vier Angebote stehen im Vergleich in Lio | updated: 2026-10-30
  Der Vergleich ist die Grundlage für die Entscheidung der Einkaufsleitung. Angebote liegen von Kessler, Armatec, Huber und Valvo vor.
- [~] abdeckung: Angebotsvergleich → Summe: Teilangebote wirken billiger | workflow: review | owner: Nino | responsibility: delegated | ticket: [ASK-412](https://linear.app/lio/issue/ASK-412) | ticket-status: In Review | ticket-owner: Nino | status: Fix liegt bei Nino im Review. Johannes hält ihn für live, Linear zeigt noch In Review | done-when: Dennis hat die Summe mit Teilangeboten auf Prod nachgetestet | updated: 2026-10-30
  Ein Teilangebot wirkt günstiger, weil die Summe nicht zeigt, wie viele Positionen bepreist sind. Sobald der Fix auf Prod ist, testet Dennis nach.
- [!] export: Positionen nach SAP exportieren | owner: Johannes | responsibility: delegated | waiting-for: Systemzugang IT Nordwerk | since: 2026-10-24 | updated: 2026-10-30
  Ohne Zugang zum System des Kunden kann Johannes die Positionen nicht übertragen.
- [ ] e12: Entscheiden, ob Teilvergabe erlaubt ist | after: vergleich | owner: Frau Berger | responsibility: delegated | see: [Offene Entscheidung](#entscheidung) | updated: 2026-10-30
  Die Einkaufsleitung entscheidet, ob die Ventile an mehrere Lieferanten gehen oder alle an einen.
- [ ] lieferzeit: Ticket schreiben: Spalte „Lieferzeit“ ist leer | owner: Dennis | responsibility: self | updated: 2026-10-30
  In der Lieferantenübersicht bleibt die Spalte „Lieferzeit“ leer.
- [ ] sortierung: Ticket schreiben: Sortierung nach Preis falsch herum | owner: Dennis | responsibility: self | updated: 2026-10-30
  In der Lieferantenübersicht sortiert „nach Preis“ in die falsche Richtung.
- [ ] waehrung: Ticket schreiben: Währung bei Huber fehlt | owner: Dennis | responsibility: self | updated: 2026-10-30
  In der Lieferantenübersicht steht beim Angebot von Huber keine Währung.
```

## Offene Entscheidung {#entscheidung updated=2026-10-30}

> [!card question yellow] E12: Teilvergabe erlauben oder alles an einen Lieferanten?
> Entscheidet Frau Berger (Einkaufsleitung). Die Teilvergabe ist günstiger, macht aber mehr Aufwand beim Bestellen.

```compare
says: Teilvergabe spart Geld, Komplettvergabe Aufwand.
- Teilvergabe
  Die Ventile gehen an mehrere Lieferanten.
  + günstiger
  - mehr Aufwand beim Bestellen
- Komplettvergabe
  Alle Ventile gehen an einen Lieferanten.
  + einfacher
  - etwa 9 % teurer
```

## Einsparung {#einsparung updated=2026-10-30}

| Werk | Einsparung (EUR) |
| --- | ---: |
| Werk Nord | 42000 |
| Werk Süd | 18500 |

```chart
type: bar
x: Werk
y: Einsparung (EUR)
says: Werk Nord bringt gut zwei Drittel der Einsparung dieser Vergabe.
basis: Einsparung gegenüber Vorjahr je Werk
source: savings-q3.xlsx, Blatt Werke
```

Dieselbe Auswertung nennt für Werk West 7.200 EUR. Werk West gehört nicht zu dieser Vergabe.

## Ablauf {#ablauf updated=2026-10-30}

Wir stehen beim Vergleich in Lio.

```mermaid
flowchart LR
    rfq["<b>Anfrage raus</b><br/>RFQ"]:::human --> sammeln["Angebote sammeln"]:::store
    sammeln --> vergleich["<b>Vergleich in Lio</b><br/>hier stehen wir"]:::accent
    vergleich --> entscheidung{{"Entscheidung Einkaufsleitung"}}:::gate
    entscheidung --> bestellung["Bestellung in SAP"]:::code
```

```glossary
RFQ: Anfrage an die Lieferanten (Request for Quotation)
BANF: Bestellanforderung
```
