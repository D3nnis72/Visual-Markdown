---
name: visual-markdown-feedback
description: Use when processing feedback notes from the Visual Markdown viewer, when Dennis asks for a learning pass ("Lernrunde", "geh das Feedback durch") on how Visual Markdown pages look or read, or when `npm run feedback` in the Visual-Markdown repo lists open notes.
---

# Visual Markdown feedback

In the Visual Markdown viewer in VS Code, every block of a page has a small button in its left margin, and ⌘K offers "Feedback zum Dokument". A note records what the reader stumbled over. The extension appends it to `feedback/inbox.jsonl` in the Visual-Markdown repo (not committed, it quotes customer documents). Each note has the file and line, the section, the block kind (`table`, `steps`, `chart`, `mermaid`, `card`, `p`, …), an excerpt of the block and the comment.

A learning pass turns these notes into lasting changes, so the next page is better without anyone repeating the note. The repo root is `git -C <this skill's directory> rev-parse --show-toplevel`.

## The pass

1. Run `npm run feedback` in the repo root. It prints the open notes grouped by block kind.
2. Read each note together with its file at the given line. The excerpt only shows where; the page around it often explains the complaint.
3. Decide where the fix belongs, in this order of preference:
   - **A writing rule** in `skills/visual-markdown/SKILL.md`, when an agent wrote something the reader did not want: wrong block for the data, missing owner or decision, a heading that does not state the finding. Write the general rule, not the case, and put it in the section that owns the topic.
   - **A check** in `src/check.js` with a test in `test/check.test.js`, when the rule can be tested mechanically, so `npm run check` catches it before a person sees it.
   - **The renderer or theme** (`src/`, `style.less`, the viewer in `src/viewer/`), when the content was right and the display was wrong. Run `npm test` and look at the result in the viewer or with `npm run preview`.
   - **The document itself**, when the note is about that one page only. Fix it in its project and leave the skill alone.
4. Several notes about the same thing are one change. A note you disagree with still gets an answer: say why in its resolution.
5. Mark each handled note with `npm run feedback -- --done <id> <what changed and where>`.
6. Commit the repo changes as usual and report to Dennis which notes led to which rule, check or fix, and which ones you only answered.

Notes that need a decision from Dennis, such as a new block or a change to the format, stay open. List them in the report with your proposal.
