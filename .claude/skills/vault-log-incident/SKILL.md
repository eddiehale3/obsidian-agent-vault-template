---
name: vault-log-incident
description: Record an incident and its blameless postmortem in the project vault. Use during or after any outage, data issue, security event or near-miss.
---

# Log an incident

1. **Escalate first** if the facts suggest one customer seeing another customer's data, leaked credentials, or an error in a high-risk area listed in `AGENTS.md`: tell the human immediately, in your reply, before writing anything else.
2. **Create the note:** `node scripts/vault.mjs new incident "Short plain title" --set severity=sev1|sev2|sev3|sev4`. sev1 is customer-wide or data-integrity risk; sev4 is minor.
3. **Fill in what is known, in UTC.** Summary, Impact (count affected customers, do not name them), Timeline table (time, event, who as a role), Root cause (when known), Resolution, Contributing factors. Write "unknown" or "to confirm" rather than guess.
4. **Redact** tokens, secrets, connection strings, customer names and personal data from any log excerpt before pasting.
5. **Status flow:** `open` while investigating, `mitigated` when impact stops, `resolved` when the fix is verified. Only a human sets `postmortem-done` after the review.
6. **Action items are work items.** Create each with `node scripts/vault.mjs new work-item "..."`, link it under Action items, and give it an owner or leave it unassigned. Runbooks to write or fix go under "Follow-ups for docs and runbooks"; propose ADRs for design changes.
7. Lint, then link the incident from your session log.
