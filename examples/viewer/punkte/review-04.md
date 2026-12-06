---
visual:
  created: 2026-12-05
  as-of: 2026-12-05
  lang: de
---
# Paket zum Versand vorbereiten

workflow: review

Eine Übergabe ist abgenommen, wenn die Auswahl geprüft ist und der Entwurf die bestätigten Positionen enthält.

```flow
flowchart LR
  A["Paket prüfen"]:::human --> B{{"Auswahl bestätigt?"}}:::gate
  B -->|Ja| C["Entwurf anlegen"]:::code
  B -->|Offen| A
---
A: Prüfe Positionen und Lieferanten gemeinsam.
B: Nur die bestätigte Auswahl geht in den Entwurf.
C: Vergleiche die Positionen des Entwurfs mit der Paketprüfung.
```
