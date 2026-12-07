---
visual:
  status: In Arbeit
  share: intern
  created: 2026-10-30
  as-of: 2026-10-30
---
# Vergabe Nordwerk: Vergleich halb durch, Export wartet auf den Zugang

Die Ventile für Werk Nord und Werk Süd sollen bis Mitte November vergeben sein. Johannes hat die Angebote von Kessler und Armatec verglichen, Huber und Valvo fehlen noch. Der Export nach SAP wartet seit dem 24. Oktober auf den Systemzugang der IT Nordwerk. Ob die Ventile an einen oder an zwei Lieferanten gehen, entscheidet Frau Berger aus der Einkaufsleitung (E12).

## Nächste Schritte {#schritte updated=2026-10-30}

```steps
- [~] vergleich: Angebote der vier Lieferanten vergleichen | owner: Johannes | status: Kessler und Armatec verglichen, Huber und Valvo fehlen | updated: 2026-10-30
  Angebote liegen von Kessler, Armatec, Huber und Valvo vor. Der Vergleich läuft in Lio.
- [~] abdeckung: Angebotsvergleich → Summe: Teilangebote wirken billiger | owner: Nino | responsibility: delegated | ticket: [ASK-412](https://linear.app/lio/issue/ASK-412) | ticket-status: In Review | ticket-owner: Nino | status: Fix liegt bei Nino im Review. Johannes hält ihn für live, Linear zeigt das noch nicht | done-when: Dennis hat die Summe mit Teilangeboten auf Prod nachgetestet | updated: 2026-10-30
  Ein Teilangebot wirkt günstiger, weil die Summe nicht zeigt, wie viele Positionen bepreist sind. Den Nachtest macht Dennis, sobald der Fix auf Prod ist.
- [ ] tickets: Tickets für drei Fehler in der Lieferantenübersicht schreiben | owner: Dennis | updated: 2026-10-30
  Die Spalte „Lieferzeit“ ist leer, die Sortierung nach Preis läuft falsch herum, und bei Huber fehlt die Währung.
- [!] entscheidung: E12 entscheiden: Teilvergabe oder Komplettvergabe | after: vergleich | waiting-for: Frau Berger | updated: 2026-10-30
  Die Optionen stehen unten unter Entscheidungen.
- [!] export: Positionen nach SAP exportieren | owner: Johannes | waiting-for: Systemzugang IT Nordwerk | since: 2026-10-24 | updated: 2026-10-30
  Ohne Zugang kann Johannes die Positionen nicht übertragen.
- [ ] bestellung: Bestellung in SAP anlegen | after: entscheidung, export | updated: 2026-10-30
  Letzter Schritt der Vergabe. Wer sie anlegt, ist noch nicht festgelegt.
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
says: Werk Nord bringt gut zwei Drittel der Einsparung.
basis: Einsparung gegenüber Vorjahr
source: savings-q3.xlsx, Blatt Werke
```

Die Auswertung nennt außerdem 7.200 EUR für Werk West. Werk West gehört nicht zu dieser Vergabe.

## Entscheidungen {#entscheidungen updated=2026-10-30}

> [!card question yellow] E12: Teilvergabe erlauben oder alles an einen Lieferanten?
> Entscheidet Frau Berger aus der Einkaufsleitung.

```compare
says: Teilvergabe spart Geld, die Komplettvergabe spart Aufwand beim Bestellen.
- Teilvergabe
  + günstiger
  - mehr Aufwand beim Bestellen
- Komplettvergabe
  + einfacher
  - etwa 9 % teurer
```

## Ablauf {#ablauf updated=2026-10-30}

```mermaid
flowchart LR
  anfrage["Anfrage raus"]:::ok --> angebote["Angebote sammeln"]:::ok
  angebote --> vergleich["Vergleich in Lio"]:::accent
  vergleich --> entscheidung["Entscheidung Einkaufsleitung"]:::human
  entscheidung --> bestellung["Bestellung in SAP"]:::code
```
