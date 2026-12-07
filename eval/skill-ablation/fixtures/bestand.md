---
visual:
  status: In Arbeit
  created: 2026-10-28
  as-of: 2026-11-20
---
# Vergabe Nordwerk: Teilvergabe entschieden, Export wartet auf den Zugang

Die Ventile für Werk Nord und Werk Süd gehen als Teilvergabe an zwei Lieferanten. Offen sind der Nachtest des Angebotsvergleichs und der Export nach SAP, der auf den Systemzugang der IT Nordwerk wartet. Danach legt Johannes die Bestellung an.

## Nächste Schritte {#schritte updated=2026-11-20}

```steps
- [x] vergleich: Angebote aller vier Lieferanten vergleichen | owner: Johannes | updated: 2026-11-12
- [~] abdeckung: Angebotsvergleich → Summe: Teilangebote wirken billiger | owner: Nino | responsibility: delegated | ticket: [ASK-412](https://linear.app/lio/issue/ASK-412) | ticket-status: In Review | ticket-owner: Nino | status: Fix liegt bei Nino im Review, Nachtest durch Dennis offen | done-when: Dennis hat die Summe mit Teilangeboten auf Prod nachgetestet | updated: 2026-11-18
  Ein Teilangebot wirkt günstiger, weil die Summe nicht zeigt, wie viele Positionen bepreist sind. Neben der Summe soll stehen, wie viele der angefragten Positionen bepreist sind.
- [!] export: Positionen nach SAP exportieren | owner: Johannes | waiting-for: Systemzugang IT Nordwerk | since: 2026-10-24 | updated: 2026-11-20
  Ohne Zugang kann Johannes die Positionen nicht übertragen.
- [ ] bestellung: Bestellung in SAP anlegen | after: export | owner: Johannes | updated: 2026-11-20
  Je eine Bestellung pro Lieferant der Teilvergabe.
```

## Einsparung {#einsparung updated=2026-11-05}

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

## Entscheidungen {#entscheidungen updated=2026-11-15}

> [!card check green] E12: Teilvergabe erlaubt
> Frau Berger hat am 15. November entschieden: Die Ventile gehen an zwei Lieferanten, weil die Komplettvergabe etwa 9 % teurer wäre.
