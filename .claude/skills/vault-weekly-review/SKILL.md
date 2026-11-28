---
name: vault-weekly-review
description: Produce the weekly review note for the project vault covering shipped work, decisions, risks, agent activity and what needs a human. Use at the end of each week.
---

# Weekly review

1. `node scripts/vault.mjs new weekly "Week review"` creates `09-Journal/Weekly/YYYY-Www.md` with the week set.
2. **Gather** with `node scripts/vault.mjs orient` and `Grep` over frontmatter:
   - Work items with `status: done` and `updated` within the last 7 days.
   - ADRs and decisions with `decided` this week; plans approved; releases.
   - Open incidents and incidents resolved this week.
   - Work items `in-progress` with no log line for 3 days or more; blocked items and what blocks them.
   - Agent notes with `reviewed: false`, open handoffs, session logs marked `partial` or `blocked`.
3. **Fill the sections:** Wins and Work shipped (link, do not describe), Decisions (link), Risks and blockers, Agent review (what is waiting for the human and why it matters), Next week (three priorities at most).
4. Keep it under a page. Facts and links, not a transcript of the week.
5. **Do not change other notes** as part of the review, except to release a clearly dead claim (`status: ready`, `assignee: unassigned`, with a log line saying why).
6. Lint and finish with a session log.
