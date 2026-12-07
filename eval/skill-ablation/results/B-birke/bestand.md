---
visual:
  status: In Arbeit
  created: 2026-10-28
  as-of: 2026-12-07
---
# Vergabe Nordwerk: Export nach SAP läuft, Nachtest von ASK-412 offen

Die Ventile für Werk Nord und Werk Süd gehen als Teilvergabe an zwei Lieferanten. Die IT Nordwerk hat den Systemzugang am 7. Dezember freigeschaltet, Johannes startet den Export nach SAP und legt danach die Bestellung an. Offen sind der Nachtest des Angebotsvergleichs und die Frage des Kunden, ob die Mengen von Werk West noch in diese Vergabe kommen.

## Nächste Schritte {#schritte updated=2026-12-07}

```steps
- [x] vergleich: Angebote aller vier Lieferanten vergleichen | owner: Johannes | updated: 2026-11-12
- [ ] abdeckung: Angebotsvergleich → Summe: Teilangebote wirken billiger | workflow: todo | owner: Dennis | responsibility: self | ticket: [ASK-412](https://linear.app/lio/issue/ASK-412) | ticket-status: Done | ticket-owner: Nino | status: Nino hat ASK-412 in Linear auf Done gesetzt, laut Johannes ist der Fix live. Der Nachtest durch Dennis steht aus. | next: Summe mit Teilangeboten auf Prod nachtesten | done-when: Dennis hat die Summe mit Teilangeboten auf Prod nachgetestet | updated: 2026-12-07
  Ein Teilangebot wirkt günstiger, weil die Summe nicht zeigt, wie viele Positionen bepreist sind. Neben der Summe soll stehen, wie viele der angefragten Positionen bepreist sind.
- [~] export: Positionen nach SAP exportieren | workflow: in-progress | owner: Johannes | responsibility: delegated | status: Die IT Nordwerk hat den Systemzugang am 7. Dezember freigeschaltet, Johannes startet den Export. | updated: 2026-12-07
  Johannes überträgt die Positionen der Teilvergabe nach SAP. Erst danach lässt sich die Bestellung anlegen.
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

## Entscheidungen {#entscheidungen updated=2026-12-07}

> [!card question yellow] Offen: Mengen von Werk West in diese Vergabe?
> Der Kunde hat am 7. Dezember gefragt, ob die Mengen von Werk West noch in diese Vergabe können. Entschieden hat das noch niemand.

> [!card check green] E12: Teilvergabe erlaubt
> Frau Berger hat am 15. November entschieden: Die Ventile gehen an zwei Lieferanten, weil die Komplettvergabe etwa 9 % teurer wäre.
