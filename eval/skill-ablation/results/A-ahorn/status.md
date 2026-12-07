---
visual:
  status: In Arbeit
  created: 2026-10-30
  as-of: 2026-10-30
  lang: de
  share: intern
---
# Vergabe Nordwerk: Vergleich halb durch, SAP-Export wartet auf Zugang

Die Ventile für Werk Nord und Werk Süd sollen bis Mitte November vergeben sein. Johannes hat die Angebote von Kessler und Armatec verglichen, Huber und Valvo fehlen noch. Der Export der Positionen nach SAP wartet seit dem 24. Oktober auf den Systemzugang der IT Nordwerk. Offen ist außerdem E12, ob die Ventile als Teilvergabe oder komplett an einen Lieferanten gehen. Das entscheidet die Einkaufsleitung, Frau Berger.

## Vergabe: Vergleich läuft, Export blockiert {#schritte updated=2026-10-30}

```steps
- [~] vergleich: Angebote aller vier Lieferanten vergleichen | owner: Johannes | status: Kessler und Armatec verglichen, Huber und Valvo fehlen noch | next: Angebote von Huber und Valvo in den Vergleich aufnehmen | done-when: alle vier Angebote sind verglichen | updated: 2026-10-30
  Johannes vergleicht in Lio die Angebote von Kessler, Armatec, Huber und Valvo. Der Vergleich ist die Grundlage für die Entscheidung der Einkaufsleitung.
- [~] abdeckung: Angebotsvergleich → Summe: Teilangebote wirken billiger | owner: Nino | responsibility: delegated | ticket: [ASK-412](https://linear.app/lio/issue/ASK-412) | ticket-status: In Review | ticket-owner: Nino | status: Fix liegt bei Nino, ASK-412 steht in Linear auf In Review. Johannes meint, der Fix sei schon live, eine Umgebung nannte er nicht. Nachtest durch Dennis offen | next: Sobald der Fix auf Prod ist, testet Dennis die Summe mit Teilangeboten nach | done-when: Dennis hat die Summe mit Teilangeboten auf Prod nachgetestet | updated: 2026-10-30
  Ein Teilangebot wirkt im Angebotsvergleich günstiger, weil die Summe nicht zeigt, wie viele Positionen bepreist sind. Neben der Summe soll stehen, wie viele der angefragten Positionen bepreist sind.
- [!] export: Positionen nach SAP exportieren | owner: Johannes | waiting-for: Systemzugang IT Nordwerk | since: 2026-10-24 | updated: 2026-10-30
  Ohne den Zugang vom Kunden kann Johannes die Positionen nicht nach SAP übertragen. Sobald er da ist, macht Johannes den Export.
- [ ] e12: Einkaufsleitung entscheidet über Teilvergabe | owner: Frau Berger | after: vergleich | see: [E12](#entscheidungen) | updated: 2026-10-30
  Frau Berger entscheidet, ob die Ventile an mehrere Lieferanten oder komplett an einen gehen. Die Optionen stehen bei E12.
- [ ] tickets: Tickets für die drei Fehler in der Lieferantenübersicht schreiben | owner: Dennis | responsibility: self | next: Je ein Ticket für Lieferzeit, Sortierung und Währung anlegen | see: [Fehler](#lieferantenuebersicht) | updated: 2026-10-30
  In der Lieferantenübersicht sind drei Fehler aufgefallen, für die es noch keine Tickets gibt. Erst mit Ticket kann jemand sie beheben.
```

## Lieferantenübersicht: drei Fehler ohne Ticket {#lieferantenuebersicht updated=2026-10-30}

Für jeden der drei Fehler fehlt noch ein Ticket. Die schreibt Dennis, siehe Schritt `tickets` oben.

```steps
- [ ] lieferzeit: Lio → Lieferantenübersicht: Spalte „Lieferzeit“ bleibt leer | status: Fehler bekannt, Ticket noch nicht angelegt | updated: 2026-10-30
  In der Lieferantenübersicht ist die Spalte „Lieferzeit“ leer. Dort soll die Lieferzeit aus dem jeweiligen Angebot stehen.
- [ ] sortierung: Lio → Lieferantenübersicht: Sortierung nach Preis falsch herum | status: Fehler bekannt, Ticket noch nicht angelegt | updated: 2026-10-30
  Sortiert man die Lieferantenübersicht nach Preis, kommt die Reihenfolge verkehrt herum. Aufsteigend soll der günstigste Lieferant oben stehen.
- [ ] waehrung: Lio → Lieferantenübersicht: bei Huber fehlt die Währung | status: Fehler bekannt, Ticket noch nicht angelegt | updated: 2026-10-30
  Bei Huber steht in der Lieferantenübersicht keine Währung neben den Preisen. Ohne Währung lassen sich seine Preise nicht sicher mit den anderen vergleichen.
```

## Entscheidung E12: Teilvergabe oder Komplettvergabe {#entscheidungen updated=2026-10-30}

> [!card question yellow] E12: Teilvergabe erlauben oder alles an einen Lieferanten?
> Offen. Entscheidet Frau Berger aus der Einkaufsleitung.
>
> - **Teilvergabe:** günstiger, aber mehr Aufwand beim Bestellen
> - **Komplettvergabe:** einfacher, aber etwa 9 % teurer

## Einsparung: Werk Nord bringt den größten Teil {#einsparung updated=2026-10-30}

| Werk | Einsparung (EUR) |
| --- | ---: |
| Werk Nord | 42.000 |
| Werk Süd | 18.500 |
| Werk West | 7.200 |

```chart
type: bar
x: Werk
y: Einsparung (EUR)
says: Werk Nord bringt mehr als die Hälfte der Einsparung.
basis: Einsparung gegenüber Vorjahr
source: savings-q3.xlsx, Blatt Werke
```

## Ablauf der Vergabe {#ablauf updated=2026-10-30}

```mermaid
flowchart LR
    A["RFQ an die Lieferanten"]:::human --> B[("Angebote sammeln")]:::store
    B --> C["Vergleich in Lio"]:::code
    C --> D["Entscheidung<br/>Einkaufsleitung"]:::human
    D --> E[("Bestellung in SAP")]:::store
```

## Begriffe {#begriffe updated=2026-10-30}

```glossary
RFQ: Anfrage an die Lieferanten
BANF: Bestellanforderung
SAP: System des Kunden, in dem die Bestellungen angelegt werden
Teilvergabe: Die Positionen gehen an mehrere Lieferanten statt alle an einen
```
