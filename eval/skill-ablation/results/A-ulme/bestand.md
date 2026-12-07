---
visual:
  status: In Arbeit
  created: 2026-10-28
  as-of: 2026-12-07
---
# Vergabe Nordwerk: Teilvergabe entschieden, Export nach SAP läuft

Die Ventile für Werk Nord und Werk Süd gehen als Teilvergabe an zwei Lieferanten. Die IT Nordwerk hat den Systemzugang am 7. Dezember freigeschaltet, Johannes startet den Export nach SAP und legt danach die Bestellungen an. Offen ist noch Dennis' Nachtest des Angebotsvergleichs auf Prod. Neu ist die Frage des Kunden, ob die Mengen von Werk West noch in diese Vergabe kommen; entschieden hat das noch niemand.

## Nächste Schritte {#schritte updated=2026-12-07}

```steps
- [x] vergleich: Angebote aller vier Lieferanten vergleichen | owner: Johannes | updated: 2026-11-12
- [ ] abdeckung: Angebotsvergleich → Summe: Teilangebote wirken billiger | owner: Dennis | responsibility: self | workflow: todo | ticket: [ASK-412](https://linear.app/lio/issue/ASK-412) | ticket-status: Done | ticket-owner: Nino | status: Nino hat ASK-412 am 7. Dezember auf Done gesetzt. Johannes schreibt, der Fix sei live; ob er auf Prod ist, ist nicht bestätigt. Nachtest durch Dennis offen | next: Auf Prod prüfen, ob neben der Summe die Zahl der bepreisten Positionen steht | done-when: Dennis hat die Summe mit Teilangeboten auf Prod nachgetestet | updated: 2026-12-07
  Ein Teilangebot wirkt günstiger, weil die Summe nicht zeigt, wie viele Positionen bepreist sind. Neben der Summe soll stehen, wie viele der angefragten Positionen bepreist sind.
- [~] export: Positionen nach SAP exportieren | owner: Johannes | status: Systemzugang am 7. Dezember von der IT Nordwerk freigeschaltet, Johannes startet den Export | done-when: Alle Positionen sind in SAP | updated: 2026-12-07
  Erst mit den Positionen in SAP kann Johannes die Bestellungen anlegen.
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

## Entscheidungen und offene Fragen {#entscheidungen updated=2026-12-07}

> [!card check green] E12: Teilvergabe erlaubt
> Frau Berger hat am 15. November entschieden: Die Ventile gehen an zwei Lieferanten, weil die Komplettvergabe etwa 9 % teurer wäre.

> [!card question yellow] Kommen die Mengen von Werk West noch in diese Vergabe?
> Der Kunde hat am 7. Dezember gefragt. Entschieden hat das noch niemand, und wer es entscheidet, ist offen.
