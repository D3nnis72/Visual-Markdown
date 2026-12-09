---
name: visual-markdown
description: Use when writing, converting or updating a document people look at in Markdown Preview Enhanced, such as a canvas, project status page, decision or question list or report, and when a Markdown file has a `visual:` front matter key, a `steps`, `chart`, `scale`, `gallery`, `compare`, `glossary`, `message` or `flow` code block, headings like `## Title {#id updated=…}` or `> [!card …]` callouts.
---

# Visual Markdown

Visual Markdown is plain `.md` that the MPE parser and theme from this repo render as status band, work list, cards and charts. The file holds content and state; the renderer adds all visuals. **The [README](../../README.md) owns the format**, every field of every block. Read the parts you need before writing. [examples/bausteine.md](../../examples/bausteine.md) shows every block once. The repo root is `git -C <this skill's directory> rev-parse --show-toplevel`.

Not for knowledge docs that mainly agents read: those stay plain Markdown.

`node <repo root>/scripts/check.mjs --strict file.md` checks everything that can be checked mechanically: broken blocks, dates, missing descriptions and statuses, title length, language, Mermaid classes and more. For a tracked file it also compares your edit with the committed version. Run it before you finish and fix every finding, or say in your reply why one stays. This skill only holds what the check cannot judge.

## Hand off a document for reading

When the user is meant to read a Visual Markdown document, regenerate its [temporary HTML preview](../../README.md#temporaere-vorschau) with `npm run --silent view:temp -- <absolute-path>` from the renderer repository. Link the printed path first as “Open preview”. Pass `--workspace` when the viewer needs files outside the document's directory and `--point` when pointing to a specific case. Use `--open` on macOS when the user asks you to open it. Link the Markdown source when the user needs to edit it.

For a reading preview the user may open in VS Code's integrated browser, pass `--preview-dir` with an existing Git-ignored scratch folder inside the trusted workspace, then link the path printed by that run. If the project has no suitable scratch folder, use the system temporary preview in the default browser.

When the user wants to switch from the preview to the original Markdown in VS Code, link the Markdown itself and use **Visual Markdown Viewer**. Its source menu opens the original document in a text editor beside the preview. The HTML preview's source link can open a browser tab in VS Code's integrated browser. If the user is already there, they can copy the source path and open it with VS Code Quick Open (`⌘P`).

## Shape the page before you write it

People read the page top to bottom in the preview, and as a canvas in the viewer: the `##` headings form its outline and every `steps` entry becomes a row that opens its own page. Pick the shape by what the reader does with the page:

| Reader's job | Shape |
| --- | --- |
| Follow work until it is done | Opening paragraph, then one `steps` block per group of work. Detail sections only for what a step's description cannot hold |
| Understand a result or decide | Opening paragraph with the answer, then sections in the order result, reasons, details, next steps, sources |
| Look up one of several similar units, such as tickets, suppliers or findings | Overview table that links to one `##` section per unit, each with the same subheadings in the same order. The viewer opens each linked section as its own page, so everything about a unit goes into its section and the part above keeps only the answer, the table and the next steps |
| Work through items that each need a page of their own | `.canvas.md` with one point file per item, see the README section Canvas-Viewer |

1. The title names the question or the result: "Was bei der Vergabe in Lio noch fehlt", not "Vergabe".
2. The opening paragraph gives the answer, what blocks it, what remains and who decides. A reader who stops after it knows where things stand.
3. A `##` heading states its section's finding when it has one ("Savings: Lio misst die Teilvergabe nicht"), so the outline reads as a summary. Four to ten `##` sections; finer structure goes into `###`.
4. Each fact appears in one form. A set of numbers is one table with its chart, not also a row of KPIs. A decision is one card with its options and who decides; the step that obtains it links to the card in `see:`.
5. A step title puts the distinguishing words first. What all entries of a block share goes into the heading above the block.

## Pick the block by the content

| Content | Block |
| --- | --- |
| Status and dates of the page | `visual:` front matter, shown as the band |
| Work with owners, states and dependencies | `steps` |
| A plan worked through in order | `steps` with `after` on every step that has to wait, also when the order seems obvious; the renderer then shows numbered stages. Each step is one result that can be finished. A step that needs sub-steps gets its own canvas, linked in `see:` |
| A method repeated per case, such as "per supplier, check A, then B" | Numbered table with a `badges:` column for how far each method step is. Not `steps`: a method step is never done once. The concrete work behind it goes into a separate `steps` block |
| A list by urgency | `steps` with `priority:`, following the entry recipe below |
| Decision, question, risk, idea | `> [!card icon color] Title`, with its ID first (`E51: …`). Only the file that owns the ID makes the card, others link to it |
| Terms a team reader would not know | `glossary` |
| Numbers worth seeing | Table, then `chart` below it; pick the `type` by what the reader must do with the numbers (README, Diagramme) |
| Thresholds and ranges | `scale` |
| Screenshots side by side | `gallery` |
| A process whose nodes need explanation or a state | `flow`; a diagram clear from its node names stays `mermaid` (skill `mermaid-theme`) |
| A ready-to-copy message or agent prompt | `message`, notes and conditions outside it |
| Supplementary context opened when needed | `toggle`, with status and next action outside it |
| Two to four approaches with pros and cons | `compare` |
| A topic someone will point at | `## Title {#id updated=YYYY-MM-DD}` |

Everything else stays normal Markdown. The renderer adds the legend of node kinds under every diagram, so do not write one. `steps` shows the project's work across everyone; one person's own to-dos stay in their task tool.

## Write each entry so it stands alone

The reader of a list should know where each issue occurs, what happens and how it should work without opening a detail page. For problem and review lists:

1. **Title:** `<Agent or product> → <page or section>: <concrete problem>`, with the real names from the interface. Ordinary tasks name their outcome instead. If a screenshot does not identify the page, say its exact location is unconfirmed.
2. **Description:** problem, consequence and desired result in two or three sentences.
3. **`status:`** the latest established working state, separate from the description and `next:`: what is investigated, assigned, built, released and tested, what remains, what is unknown. Give date and environment for a reported release or test; "live" without an environment does not establish production. A created ticket does not mean work has started.
4. **`next:`, `owner:`, `responsibility:`, `see:`** for the action, the person, their relation to the reader and the evidence.

```steps
- [ ] coverage: Procurement Agent → RFQ → Supplier overview: Offer totals omit item coverage | priority: P1 | status: Issue documented; implementation and retest pending | see: [Details](details.md#coverage) | updated: 2026-11-06
  A partial offer can appear cheaper because its total does not show how many requested items were priced. Show priced versus requested items beside the total. Retest coverage against the submitted lines.
```

Split issues that occur on different pages or can be finished independently; keep one entry per problem. Preserve step IDs and links when rewriting. In a priority overview, explain what makes a problem urgent and leave urgency out when it is not established. A repaired example or reported fix does not establish that the whole flow works.

## Ownership and linked tickets

Responsibility follows the person actually responsible, not a name on the page or the existence of a ticket; leave it neutral until established. When you create a ticket or update an overview, read each linked Linear issue's current status and assignee through the connector and store them in `ticket-status` and `ticket-owner`, with their exact names (In Review, Done (Eng), Staging).

On a case point page, put the direct Linear issue and the Teams thread where the reader acts in the [header metadata](../../README.md#falllinks). Label them with the issue ID or the conversation so the destination is clear. Use the existing `ticket` field for steps. Add `component` only when the affected product area is known. Put supporting links with the relevant evidence, and keep the links a recipient needs inside any copyable message.

A finished ticket does not meet `done-when`: a pending local retest keeps the step open with the retest owner. Canceled or duplicate work does not unblock what depends on it. If Linear is not reachable, keep the last checked facts and name the gap in `status`. Do not add `ticket-sync: true` or install the sync service unless asked; see `docs/linear-sync.md`.

## Dates mean "content last changed or confirmed"

`updated` and `as-of` are what a reader trusts. Changing a step or section sets its `updated` and the page's `as-of` to today; a section or step you did not touch keeps its date. Converting a page into the format without new facts keeps the source's date ("Stand: 30.10." becomes `2026-10-30`), because a format change is not new information. `created` is the date the document was first written; if the source does not say, use the oldest date you know and say so.

## Editing an existing page

1. `grep -n '^##' file.md` lists the sections. Write into the one that owns the topic.
2. The page's main question stays at the top. A sub-question the user raises gets its own section or card under it; only the user changes the main question.
3. Move steps through their states instead of rewriting them: `[ ]` → `[~]` → `[x]`, `[!]` with `waiting-for` and `since` while blocked.
4. Mark a step done only when its `done-when` is reported as met. If the news is vaguer, keep the workflow and write what was reported into `status`.

## Do not invent

`thread` only with a real thread mention. A chart's `basis` names the real source. Decision and question numbers come from the source. When something is unknown, leave the field out and name the gap in your reply.
