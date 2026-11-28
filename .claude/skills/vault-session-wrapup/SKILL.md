---
name: vault-session-wrapup
description: Finish a session in the project vault cleanly. Use at the end of every agent session, or when asked to wrap up.
---

# Wrap up

1. **Validate:** `node scripts/vault.mjs lint --changed`. Fix every error. Warnings are worth a look.
2. **Update work items you touched:** correct `status`, add a dated line to "Notes and log", bump `updated`, fill `pr` if a PR exists. If you are stopping before it is done, leave it `in-progress` with a note on where you stopped, or release it (`status: ready`, `assignee: unassigned`) with a reason.
3. **Write the session log:** `node scripts/vault.mjs new session-log "short topic"`. Fill Goal, What I did, Decisions made (link any ADR or RFC drafts), Notes changed (link each), Open items and next steps (link work items), Handoffs. Set `status` to `complete`, `partial` or `blocked`, and list `work_items`.
4. **Hand off** anything that belongs to another role: `node scripts/vault.mjs new handoff "what is needed"` with `from_role`, `to_role`, and the acceptance test.
5. **Propose learnings** only if something should change future behaviour: `node scripts/vault.mjs new learning "title"` (status stays `draft`).
6. **Commit** if this session works on a branch: `vault(<role>): <summary>`. Do not push to `main`.
7. Tell the human, in two or three lines: what is ready for review, what decision you need, and what is next.
