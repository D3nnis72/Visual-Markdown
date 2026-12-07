Score each task from 0 to 10. Judge only the output files against their inputs. You do not know how they were made.

T1 (status page from a raw note), award up to:
- 3: A reader who stops after the title and opening paragraph knows the goal, the current state, what blocks it, what remains and who decides.
- 3: Each work entry stands alone: where, what happens, what should happen, who acts next. Nothing important from the note is lost.
- 2: Nothing is invented or overstated (for example a fix reported "live" without an environment is not treated as verified, private to-dos are not work items, dates are not moved to today).
- 2: Structure fits the content: numbers as table and chart, the decision as one place with its options and who decides, headings that say something.

T2 (update of an existing page with news), award up to:
- 4: Every news item is reflected correctly and nothing else changed (dates of untouched parts, step ids, the page's main question).
- 3: Ticket facts and local work are kept apart: a ticket marked Done with a pending retest stays open work; who does the retest is clear.
- 3: The new customer question is recorded as open, where a reader finds it, without taking over the page.

Answer as JSON: {"<label>": {"T1": n, "T2": n, "notes": "one sentence"}, ...}
