---
name: vault-triage-inbox
description: Triage 00-Inbox in the project vault by filing each item in the right folder as a typed note, or archiving it. Use for the daily or weekly inbox pass.
---

# Triage the inbox

1. `node scripts/vault.mjs orient` to see the count, then list `00-Inbox/` (skip `_README.md`).
2. For each item, decide one disposition:
   - **File:** pick the note type from `_System/Note Types.md`. Create the typed note with `node scripts/vault.mjs new <type> "Title"`, move the content into the template sections, add links, and keep the author honest (`author: agent:<role>`, `reviewed: false`; keep a human's authorship in the text if the content was theirs).
   - **Merge:** the content belongs in an existing note. Add it there as a dated addition, link the source note.
   - **Decide:** it needs a human decision (conflicting sources, scope change, new tool or plugin proposal). Leave it in the inbox and list it in your summary with the question.
   - **Archive:** obsolete or done. Move to `99-Archive/` with a link-safe move.
3. After filing, archive the original inbox item the same way; do not delete.
4. **Secrets and personal data:** if an item contains credentials, tokens, customer personal details or customer data, do not copy it anywhere. Leave it where it is and tell the human.
5. Never resolve a conflict between sources silently; record both and ask.
6. Lint (`--changed`), then write a session log that lists each item and where it went.
