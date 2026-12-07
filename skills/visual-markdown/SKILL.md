---
name: visual-markdown
description: Use when writing, converting or updating a document people look at in Markdown Preview Enhanced or the Visual Markdown viewer, such as a canvas, project status page, decision or question list or report; when a Markdown file has a `visual:` front matter key, a `steps`, `chart`, `scale`, `gallery`, `compare`, `glossary`, `message` or `flow` code block, headings like `## Title {#id updated=…}` or `> [!card …]` callouts; and whenever you write or edit a Mermaid diagram for Dennis.
---

# Visual Markdown

Visual Markdown is plain `.md` that the renderer in the Visual-Markdown repo shows as status band, work lists, cards and charts, with Mermaid nodes colored by theme classes. The repo root is `git -C <this skill's directory> rev-parse --show-toplevel`; the parser in its `src/` is the reference for every block.

Before you finish, run `node <repo root>/scripts/check.mjs --strict <file.md>` on every file you wrote or changed. Fix each finding, or say in your reply why it stays. For a tracked file the check also compares your edit with the committed version.
