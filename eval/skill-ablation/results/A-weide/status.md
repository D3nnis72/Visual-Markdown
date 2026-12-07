---
visual:
  status: In Arbeit
  created: 2026-10-30
  as-of: 2026-10-30
  share: intern
---
# Vergabe Nordwerk: Vergleich halb fertig, SAP-Export wartet auf den Zugang

Die Ventile für Werk Nord und Werk Süd sollen bis Mitte November vergeben sein. Johannes hat den Angebotsvergleich zur Hälfte fertig, Huber und Valvo fehlen noch. Der Export nach SAP hängt seit dem 24. Oktober am Systemzugang der IT Nordwerk. Über die Vergabe und über E12, Teilvergabe oder Komplettvergabe, entscheidet Frau Berger von der Einkaufsleitung.

## Nächste Schritte bis zur Bestellung {#schritte updated=2026-10-30}

```steps
- [~] vergleich: Angebote aller vier Lieferanten vergleichen | owner: Johannes | responsibility: delegated | status: Zur Hälfte fertig, Huber und Valvo fehlen noch | next: Angebote von Huber und Valvo in den Vergleich aufnehmen | done-when: Die Angebote von Kessler, Armatec, Huber und Valvo stehen im Vergleich in Lio | updated: 2026-10-30
  Vier Lieferanten haben Angebote abgegeben: Kessler, Armatec, Huber und Valvo. Der Vergleich in Lio ist die Grundlage für die Entscheidung der Einkaufsleitung.
- [~] abdeckung: Angebotsvergleich → Summe: Teilangebote wirken billiger | owner: Nino | responsibility: delegated | workflow: review | ticket: [ASK-412](https://linear.app/lio/issue/ASK-412) | ticket-status: In Review | ticket-owner: Nino | status: Ticket in Linear auf In Review bei Nino. Johannes meint, der Fix sei schon live; auf welcher Umgebung, ist nicht belegt. Nachtest durch Dennis offen | next: Dennis testet nach, sobald der Fix auf Prod ist | done-when: Dennis hat die Summe mit Teilangeboten auf Prod nachgetestet | updated: 2026-10-30
  Ein Teilangebot wirkt günstiger, weil die Summe nicht zeigt, wie viele Positionen bepreist sind. Neben der Summe soll stehen, wie viele der angefragten Positionen bepreist sind.
- [ ] vergabe: Vergabe entscheiden, einschließlich E12 | after: vergleich | owner: Frau Berger | responsibility: delegated | see: [E12](#entscheidungen) | updated: 2026-10-30
  Die Einkaufsleitung entscheidet auf Basis des Vergleichs, wer die Ventile liefert und ob die Vergabe auf mehrere Lieferanten verteilt wird.
- [!] export: Positionen nach SAP exportieren | owner: Johannes | responsibility: delegated | waiting-for: Systemzugang IT Nordwerk | since: 2026-10-24 | updated: 2026-10-30
  Ohne Zugang kann Johannes die Positionen nicht übertragen. Den Zugang muss die IT Nordwerk auf Kundenseite einrichten.
- [ ] bestellung: Bestellung in SAP anlegen | after: vergabe, export | updated: 2026-10-30
  Die Bestellung folgt der Entscheidung der Einkaufsleitung. Wer sie anlegt, steht noch nicht fest.
```

## Lieferantenübersicht: drei Tickets noch nicht geschrieben {#lieferantenuebersicht updated=2026-10-30}

Dennis hat in der Lieferantenübersicht drei kleine Fehler gefunden und schreibt für jeden ein eigenes Ticket.

```steps
- [ ] lieferzeit: Lieferantenübersicht → Spalte Lieferzeit: bleibt leer | owner: Dennis | responsibility: self | status: Fehler bemerkt, Ticket noch nicht geschrieben | updated: 2026-10-30
  Die Spalte Lieferzeit zeigt keine Werte, deshalb lassen sich die Lieferzeiten der Lieferanten dort nicht vergleichen. Sie soll die Lieferzeit aus jedem Angebot zeigen.
- [ ] sortierung: Lieferantenübersicht → Sortierung nach Preis: läuft falsch herum | owner: Dennis | responsibility: self | status: Fehler bemerkt, Ticket noch nicht geschrieben | updated: 2026-10-30
  Wer nach Preis sortiert, bekommt die Reihenfolge umgekehrt. Die Sortierung soll in die gewählte Richtung laufen.
- [ ] waehrung: Lieferantenübersicht → Angebot Huber: Währung fehlt | owner: Dennis | responsibility: self | status: Fehler bemerkt, Ticket noch nicht geschrieben | updated: 2026-10-30
  Beim Lieferanten Huber steht kein Währungszeichen am Preis. Ohne Währung ist der Preis nicht sicher mit den anderen Angeboten vergleichbar.
```

## Offene Entscheidung: Teilvergabe oder Komplettvergabe {#entscheidungen updated=2026-10-30}

> [!card question yellow] E12: Teilvergabe erlauben oder alles an einen Lieferanten?
> Entscheidet Frau Berger, Einkaufsleitung. Noch offen.
>
> - **Teilvergabe:** günstiger, aber mehr Aufwand beim Bestellen
> - **Komplettvergabe:** einfacher, aber etwa 9 % teurer

## Einsparung: Werk Nord trägt den größten Teil {#einsparung updated=2026-10-30}

| Werk | Einsparung (EUR) |
| --- | ---: |
| Werk Nord | 42.000 |
| Werk Süd | 18.500 |
| Werk West | 7.200 |

```chart
type: bar
x: Werk
y: Einsparung (EUR)
says: Werk Nord trägt mit 42.000 EUR den größten Teil der Einsparung.
basis: Einsparung gegenüber Vorjahr
source: savings-q3.xlsx, Blatt Werke
```

Werk West gehört nicht zu dieser Vergabe, steht aber in derselben Auswertung.

## Ablauf der Vergabe {#ablauf updated=2026-10-30}

```mermaid
flowchart LR
    rfq["RFQ versenden"]:::human --> sammeln["Angebote sammeln"]:::human
    sammeln --> vergleich["Vergleich in Lio"]:::code
    vergleich --> entscheidung["Entscheidung<br/>Einkaufsleitung"]:::human
    entscheidung --> bestellung["Bestellung in SAP"]:::store
```

## Begriffe {#begriffe updated=2026-10-30}

```glossary
RFQ: Anfrage an die Lieferanten
BANF: Bestellanforderung
```
