---
name: mermaid-theme
description: Use whenever you write or edit a Mermaid diagram (flowchart, sequence, state) in Markdown, canvases, READMEs or docs that Dennis previews with the MPE Notion theme. The theme already defines all node colors as classes, so diagrams only assign a class and never define colors.
---

# Mermaid Theme

The theme (`style.less` in the Visual-Markdown repo) colors Mermaid nodes by class, for light and dark. Diagrams assign a class with `:::name` or `class A,B name` and never define colors. `node <repo root>/scripts/check.mjs file.md` flags colors, unknown classes, nodes without a class, diamonds and labels over 40 characters without `<br/>`.

Pick the class by what the node is:

| Class | Meaning |
|---|---|
| `code` | Deterministic code: parsers, joins, rules, checks |
| `llm` | Model step: LLM calls, judging, extraction |
| `human` | A person reviews, approves or decides |
| `gate` | Branching question, written as a hexagon `{{"…"}}` |
| `store` | Persistent artifact: rule book, tables, files |
| `accent` | The one node the reader must not miss |
| `ok` / `warn` / `bad` | Green, yellow, red outcomes |
| `dot` | Start or end, `S(( )):::dot` |

The renderer adds the legend for `code`, `llm`, `human`, `gate` and `store`. Only `ok`, `warn`, `bad` and `accent` need a one-line legend in words, because their meaning changes per diagram. A new meaning needs a new class in `style.less` first. When nodes need explanations, a state badge or what each exit means, use a `flow` block (skill `visual-markdown`) instead of long labels.
