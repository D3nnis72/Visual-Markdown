---
visual:
  status: In Arbeit
  created: 2026-10-28
  as-of: 2026-12-07
---
# Vergabe Nordwerk: Zugang ist da, Export nach SAP läuft

Die Ventile für Werk Nord und Werk Süd gehen als Teilvergabe an zwei Lieferanten. Die IT Nordwerk hat am 7. Dezember den Systemzugang freigeschaltet, Johannes startet den Export nach SAP und legt danach die Bestellungen an. Offen sind der Nachtest des Angebotsvergleichs durch Dennis und die neue Kundenfrage, ob Werk West noch in diese Vergabe kommt.

## Nächste Schritte {#schritte updated=2026-12-07}

```steps
- [x] vergleich: Angebote aller vier Lieferanten vergleichen | owner: Johannes | updated: 2026-11-12
- [ ] abdeckung: Angebotsvergleich → Summe: Teilangebote wirken billiger | owner: Dennis | responsibility: self | ticket: [ASK-412](https://linear.app/lio/issue/ASK-412) | ticket-status: Done | ticket-owner: Nino | done-when: Dennis hat die Summe mit Teilangeboten auf Prod nachgetestet | updated: 2026-12-07
  Ein Teilangebot wirkte günstiger, weil die Summe nicht zeigte, wie viele Positionen bepreist sind. Nino hat ASK-412 auf Done gesetzt, laut Johannes ist der Fix live. Jetzt fehlt der Nachtest auf Prod durch Dennis.
- [~] export: Positionen nach SAP exportieren | owner: Johannes | status: Zugang seit 7. Dezember freigeschaltet, Johannes startet den Export | updated: 2026-12-07
  Die IT Nordwerk hat den Systemzugang nach sechs Wochen Warten freigeschaltet.
- [ ] bestellung: Bestellung in SAP anlegen | after: export | owner: Johannes | updated: 2026-12-07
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

> [!card question yellow] Offen: Kommen die Mengen von Werk West noch in diese Vergabe?
> Der Kunde hat am 7. Dezember gefragt. Entschieden hat das noch niemand. Die Teilvergabe aus E12 gilt bisher nur für Werk Nord und Werk Süd.

> [!card check green] E12: Teilvergabe erlaubt
> Frau Berger hat am 15. November entschieden: Die Ventile gehen an zwei Lieferanten, weil die Komplettvergabe etwa 9 % teurer wäre.
