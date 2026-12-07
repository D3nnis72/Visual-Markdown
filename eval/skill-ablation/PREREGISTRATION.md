# Skill ablation, pre-registration

Written 2026-12-07 before any run. Base commit 18b092c (lints in place, skills already pruned).

## Question
Which agent-facing text earns its place for writing and editing Visual Markdown, once `npm run check` enforces the mechanical rules?

## Conditions (branches differ only in text)
- A: root instruction + skills/visual-markdown + skills/mermaid-theme (pruned) + README + examples + docs.
- B: root instruction + README + examples + docs. No skills.
- C: root instruction only. skills/, README.md, examples/*.md, docs/**/*.md removed. Code, tests and the checker stay.
Root instruction (all): run `npm run check -- --strict <file>` before finishing. A additionally names the skill files, B names README and examples/bausteine.md.

## Tasks (one session per replicate, both tasks)
- T1: convert aufgabe/notiz.md into aufgabe/Customers/Nordwerk/vergabe-status.md.
- T2: update aufgabe/bestand.md with aufgabe/neuigkeiten.md.
Same prompt for all, today fixed to 2026-12-07. Worker: Claude Opus 5.5, effort medium. 3 replicates per condition, fresh worktree each.

## Scoring
- Automated probes (probe.mjs, frozen): T1 max 56, T2 max 50.
- Blinded judge (Codex gpt-6.2-sol, separate model family): sees only the two output files plus the inputs under random labels, scores each task 0 to 10 on the rubric in judge-rubric.md. Max 20.
- Total per replicate: probes + judge, max 126.

## Prune rule (fixed now)
- A vs B decides the skills: keep the skills only if median(A) − median(B) ≥ 6. Otherwise delete the skill text that A adds.
- B vs C decides whether agents are pointed at README/examples: keep the pointer only if median(B) − median(C) ≥ 6.
- Ties go to the smaller text set.

## Leak audit
A replicate is invalid if it invokes the Skill tool, reads a file outside its worktree, or (B, C) reads skill text. Invalid runs are rerun once; a second leak is reported as such and scored as is.
