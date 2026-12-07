---
visual:
  status: In Arbeit
  share: intern
  created: 2026-10-30
  as-of: 2026-10-30
  badges: { erledigt: ok, läuft: info, offen: warn, wartet: bad }
---
# Vergabe Nordwerk: Vergleich zur Hälfte durch, Export wartet auf den Zugang

Die Ventile für Werk Nord und Werk Süd sollen bis Mitte November vergeben sein. Johannes vergleicht die Angebote von vier Lieferanten, zwei fehlen noch. Der Export nach SAP wartet seit dem 24. Oktober auf den Systemzugang der IT Nordwerk. Am Ende entscheidet Frau Berger (Einkaufsleitung) über E12, ob die Vergabe geteilt wird.

## Nächste Schritte {#schritte updated=2026-10-30}

```steps
- [~] vergleich: Angebote aller vier Lieferanten vergleichen | owner: Johannes | status: Kessler und Armatec verglichen, Huber und Valvo fehlen | updated: 2026-10-30
  Angebote liegen von Kessler, Armatec, Huber und Valvo vor. Der Vergleich ist die Grundlage für E12.
- [~] abdeckung: Angebotsvergleich → Summe: Teilangebote wirken billiger | owner: Nino | responsibility: delegated | ticket: [ASK-412](https://linear.app/lio/issue/ASK-412) | ticket-status: In Review | ticket-owner: Nino | status: Fix liegt bei Nino im Review, Nachtest durch Dennis offen | done-when: Dennis hat die Summe mit Teilangeboten auf Prod nachgetestet | updated: 2026-10-30
  Ein Teilangebot wirkt günstiger, weil die Summe nicht zeigt, wie viele Positionen bepreist sind. Johannes meint, der Fix sei schon live. Linear zeigt noch In Review, deshalb gilt er bis zum Nachtest als nicht ausgeliefert.
- [!] export: Positionen nach SAP exportieren | owner: Johannes | waiting-for: Systemzugang IT Nordwerk | since: 2026-10-24 | updated: 2026-10-30
  Ohne Zugang kann Johannes die Positionen nicht übertragen.
- [ ] e12: Frau Berger entscheidet über die Teilvergabe | after: vergleich, abdeckung | owner: Frau Berger | updated: 2026-10-30
  Optionen und Abwägung stehen unter E12. Der Nachtest von ASK-412 sollte vorher durch sein, sonst sehen Teilangebote im Vergleich zu günstig aus.
- [ ] bestellung: Bestellung in SAP anlegen | after: export, e12 | owner: Johannes | updated: 2026-10-30
  Bei einer Teilvergabe je eine Bestellung pro Lieferant.
- [ ] lieferzeit: Ticket: Spalte Lieferzeit in der Lieferantenübersicht ist leer | owner: Dennis | updated: 2026-10-30
  In der Lieferantenübersicht bleibt die Spalte Lieferzeit bei allen Lieferanten leer.
- [ ] sortierung: Ticket: Sortierung nach Preis ist falsch herum | owner: Dennis | updated: 2026-10-30
  Die Lieferantenübersicht sortiert nach Preis in der falschen Richtung.
- [ ] waehrung: Ticket: Bei Huber fehlt die Währung | owner: Dennis | updated: 2026-10-30
  In der Lieferantenübersicht steht bei Huber der Preis ohne Währung.
```

## Entscheidung E12 {#entscheidungen updated=2026-10-30}

> [!card question yellow] E12: Teilvergabe erlauben oder alles an einen Lieferanten?
> Offen. Frau Berger entscheidet, sobald der Angebotsvergleich steht.

```compare
says: Die Teilvergabe ist günstiger, die Komplettvergabe macht weniger Arbeit beim Bestellen.
- Teilvergabe
  Die Ventile gehen an mehrere Lieferanten.
  + günstiger
  - mehr Aufwand beim Bestellen, eine Bestellung pro Lieferant
- Komplettvergabe
  Alle Ventile gehen an einen Lieferanten.
  + einfacher beim Bestellen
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
basis: Angebote gegen Vorjahrespreise
source: savings-q3.xlsx, Blatt Werke
```

Dieselbe Auswertung nennt für Werk West 7.200 EUR. Werk West gehört nicht zu dieser Vergabe und fehlt deshalb im Diagramm.

## Ablauf {#ablauf updated=2026-10-30}

```flow
says: Die Vergabe steht beim Vergleich, die Entscheidung kommt danach.
flowchart LR
  rfq[Anfrage raus]:::human --> angebote[Angebote sammeln]:::human
  angebote --> vergleich[Vergleich in Lio]:::accent
  vergleich --> entscheidung[Entscheidung Einkaufsleitung]:::gate
  entscheidung --> bestellung[Bestellung in SAP]:::store
---
rfq: RFQ an Kessler, Armatec, Huber und Valvo | erledigt
angebote: Alle vier Angebote liegen vor | erledigt
vergleich: Johannes ist zur Hälfte durch, Huber und Valvo fehlen | läuft
entscheidung: Frau Berger entscheidet E12 | offen
bestellung: Wartet zusätzlich auf den Systemzugang für den Export | wartet
```

## Begriffe {#begriffe updated=2026-10-30}

```glossary
RFQ: Anfrage an die Lieferanten
BANF: Bestellanforderung
Teilvergabe: Die Ventile gehen an mehrere Lieferanten statt an einen
```
