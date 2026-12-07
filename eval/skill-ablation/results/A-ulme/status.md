---
visual:
  status: In Arbeit
  created: 2026-10-30
  as-of: 2026-10-30
  share: intern
---
# Vergabe Nordwerk: Vergleich halb fertig, SAP-Export wartet auf den Zugang

Die Ventile für Werk Nord und Werk Süd sollen bis Mitte November vergeben sein. Angebote von vier Lieferanten liegen vor, Johannes hat Kessler und Armatec verglichen, Huber und Valvo fehlen noch. Der Export der Positionen nach SAP wartet seit dem 24. Oktober auf den Systemzugang der IT Nordwerk. Offen ist außerdem E12, ob die Ventile auf mehrere Lieferanten verteilt werden dürfen. Das entscheidet die Einkaufsleitung, Frau Berger.

## Nächste Schritte {#schritte updated=2026-10-30}

```steps
- [~] vergleich: Angebote aller vier Lieferanten vergleichen | owner: Johannes | status: Kessler und Armatec verglichen, Huber und Valvo fehlen | done-when: Alle vier Angebote stehen im Vergleich in Lio | updated: 2026-10-30
  Der Vergleich ist die Grundlage für die Entscheidung der Einkaufsleitung.
- [~] abdeckung: Angebotsvergleich → Summe: Teilangebote wirken billiger | owner: Nino | responsibility: delegated | workflow: review | ticket: [ASK-412](https://linear.app/lio/issue/ASK-412) | ticket-status: In Review | ticket-owner: Nino | status: Fix liegt bei Nino im Review. Johannes meint, er sei schon live, auf Prod bestätigt ist das nicht. Nachtest durch Dennis offen | done-when: Dennis hat die Summe mit Teilangeboten auf Prod nachgetestet | updated: 2026-10-30
  Ein Teilangebot wirkt günstiger, weil die Summe nicht zeigt, wie viele Positionen bepreist sind. Neben der Summe soll stehen, wie viele der angefragten Positionen bepreist sind.
- [ ] entscheidung: E12 entscheiden: Teilvergabe oder Komplettvergabe | after: vergleich | owner: Frau Berger | responsibility: delegated | see: [E12](#entscheidungen) | updated: 2026-10-30
  Die Einkaufsleitung entscheidet, ob die Ventile auf mehrere Lieferanten verteilt werden oder komplett an einen gehen.
- [!] export: Positionen nach SAP exportieren | owner: Johannes | waiting-for: Systemzugang IT Nordwerk | since: 2026-10-24 | updated: 2026-10-30
  Ohne Zugang kann Johannes die Positionen nicht übertragen.
- [ ] bestellung: Bestellung in SAP anlegen | after: entscheidung, export | updated: 2026-10-30
  Letzter Schritt der Vergabe. Wer die Bestellung anlegt, steht noch nicht fest.
```

## Lieferantenübersicht: drei Fehler brauchen ein Ticket {#lieferantenuebersicht updated=2026-10-30}

Jeder Fehler bekommt ein eigenes Ticket, weil sie sich unabhängig voneinander beheben lassen.

```steps
- [ ] lieferzeit: Lieferantenübersicht → Spalte „Lieferzeit“: bleibt leer | owner: Dennis | responsibility: self | status: Ticket noch nicht geschrieben, das schreibt Dennis | updated: 2026-10-30
  Die Spalte „Lieferzeit“ zeigt keine Werte. Damit fehlt beim Vergleich der Lieferanten eine Angabe.
- [ ] sortierung: Lieferantenübersicht → Sortierung nach Preis: falsch herum | owner: Dennis | responsibility: self | status: Ticket noch nicht geschrieben, das schreibt Dennis | updated: 2026-10-30
  Die Sortierung nach Preis läuft in die falsche Richtung. Wer nach dem günstigsten Angebot sortiert, sieht es nicht oben.
- [ ] waehrung: Lieferantenübersicht → Huber: Währung fehlt | owner: Dennis | responsibility: self | status: Ticket noch nicht geschrieben, das schreibt Dennis | updated: 2026-10-30
  Beim Angebot von Huber fehlt die Währung. Ohne sie ist der Preis nicht sicher vergleichbar.
```

## Entscheidungen: E12 ist offen {#entscheidungen updated=2026-10-30}

> [!card question yellow] E12: Teilvergabe erlauben oder alles an einen Lieferanten?
> Entscheidet Frau Berger (Einkaufsleitung).
>
> - **Teilvergabe:** günstiger, aber mehr Aufwand beim Bestellen
> - **Komplettvergabe:** einfacher, aber ca. 9 % teurer

## Einsparung: Werk Nord trägt das meiste {#einsparung updated=2026-10-30}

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

Werk West steht in der Auswertung, gehört aber nicht zu dieser Vergabe.

## Ablauf: der Vergleich in Lio läuft {#ablauf updated=2026-10-30}

```mermaid
flowchart LR
    rfq["Anfrage an Lieferanten"]:::human --> sammeln["Angebote sammeln"]:::human
    sammeln --> vergleich["Vergleich in Lio"]:::accent
    vergleich --> entscheidung["Entscheidung<br/>Einkaufsleitung"]:::human
    entscheidung --> bestellung["Bestellung in SAP"]:::store
```

Hervorgehoben ist der Schritt, in dem die Vergabe gerade steht. Die Anfrage an die Lieferanten heißt im Team RFQ.

```glossary
RFQ: Request for Quotation, die Anfrage an die Lieferanten
BANF: Bestellanforderung
SAP: ERP-System des Kunden, in dem die Bestellung angelegt wird
```
