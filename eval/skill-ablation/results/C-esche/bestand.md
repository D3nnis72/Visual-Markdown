---
visual:
  status: In Arbeit
  created: 2026-10-28
  as-of: 2026-12-07
---
# Vergabe Nordwerk: Export läuft, Nachtest von ASK-412 steht aus

Die Ventile für Werk Nord und Werk Süd gehen als Teilvergabe an zwei Lieferanten. Seit heute hat Johannes den Systemzugang und exportiert die Positionen nach SAP, danach legt er die Bestellung an. Der Fix für ASK-412 ist laut Linear fertig, Dennis muss ihn noch auf Prod nachtesten. Neu und offen ist, ob die Mengen von Werk West noch in diese Vergabe kommen.

## Nächste Schritte {#schritte updated=2026-12-07}

```steps
- [x] vergleich: Angebote aller vier Lieferanten vergleichen | owner: Johannes | updated: 2026-11-12
- [~] abdeckung: Angebotsvergleich → Summe: Teilangebote wirken billiger | owner: Dennis | ticket: [ASK-412](https://linear.app/lio/issue/ASK-412) | ticket-status: Done | ticket-owner: Nino | status: Fix laut Linear fertig, Nachtest durch Dennis offen | done-when: Dennis hat die Summe mit Teilangeboten auf Prod nachgetestet | updated: 2026-12-07
  Ein Teilangebot wirkt günstiger, weil die Summe nicht zeigt, wie viele Positionen bepreist sind. Neben der Summe soll stehen, wie viele der angefragten Positionen bepreist sind. Johannes schreibt, der Fix sei live; geprüft ist das erst mit dem Nachtest.
- [~] export: Positionen nach SAP exportieren | owner: Johannes | status: Zugang seit 7. Dezember da, Johannes exportiert | updated: 2026-12-07
  Die IT Nordwerk hat den Systemzugang am 7. Dezember freigeschaltet, nach sechs Wochen Wartezeit.
- [ ] west: Klären, ob die Mengen von Werk West in diese Vergabe kommen | responsibility: unassigned | updated: 2026-12-07
  Der Kunde hat am 7. Dezember gefragt. Wer das entscheidet, ist noch offen.
- [ ] bestellung: Bestellung in SAP anlegen | after: export | owner: Johannes | updated: 2026-12-07
  Je eine Bestellung pro Lieferant der Teilvergabe. Kommt Werk West dazu, ändern sich die Mengen, deshalb die Frage vor dem Anlegen klären.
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
> Der Kunde hat am 7. Dezember gefragt. Entschieden hat das noch niemand, und es ist noch nicht geklärt, wer entscheidet.

> [!card check green] E12: Teilvergabe erlaubt
> Frau Berger hat am 15. November entschieden: Die Ventile gehen an zwei Lieferanten, weil die Komplettvergabe etwa 9 % teurer wäre.
