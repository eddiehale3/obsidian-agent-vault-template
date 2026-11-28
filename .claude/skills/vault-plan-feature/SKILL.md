---
name: vault-plan-feature
description: Write an implementation plan in the project vault before coding a feature, and break it into work items. Use at the start of any non-trivial change; stop for human approval when it touches data isolation, auth, billing, migrations or a high-risk area.
---

# Plan before you build

1. **Find the inputs.** The spec (`01-Product/Specs`), the project (`07-Planning/Projects`), the work item you were given, accepted ADRs for the area, and domain notes the feature depends on. Run `node scripts/vault.mjs orient` to see related work in progress.
2. **Create the plan:** `node scripts/vault.mjs new plan "Short title" --set project="[[PRJ-000N Title]]" --set area=<area>` (add `spec` and `rfc` if they exist).
3. **Fill the sections:**
   - Goal: what is true when done, citing spec requirements (R1, R2...).
   - Context and constraints: link ADRs and domain notes; call out data isolation, auth and any high-risk area listed in `AGENTS.md`.
   - Approach: one page. Name the files and modules you expect to change (`repo:path`).
   - Steps: ordered and small; each becomes a work item.
   - Risks and mitigations, Test strategy (include isolation and permission tests for customer-scoped data), Rollback, Definition of done (docs, runbooks, dashboards).
4. **Create the work items:** `node scripts/vault.mjs new work-item "Step title" --set project="[[PRJ-...]]" --set area=<area>`; set `priority`; leave `assignee: unassigned` unless you are claiming it. Link them in the plan's `work_items`.
5. **Set `status: in-review`** and stop. Tell the human what to approve. If the change touches data isolation, auth, billing, data migrations or a high-risk area, do not start coding until a human sets the plan to `approved`.
6. Lint, then record the plan in your session log.
