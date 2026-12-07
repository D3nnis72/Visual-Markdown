# Hinweise für Agents

Prüfe jede Markdown-Datei, die du schreibst oder änderst, mit `npm run check -- --strict <datei.md>` (vorher einmal `npm ci`, falls node_modules fehlt), und behebe jeden Fund oder sag, warum er bleibt. Was der Check nicht prüfen kann, steht in `skills/visual-markdown/SKILL.md`, für Mermaid in `skills/mermaid-theme/SKILL.md`. Neue Regeln werden möglichst Prüfungen im Check, nicht neuer Text ([eval/skill-ablation](eval/skill-ablation/README.md)).
