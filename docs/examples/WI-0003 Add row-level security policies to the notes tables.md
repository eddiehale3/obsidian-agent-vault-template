---
type: work-item
status: done
created: 2026-03-04
updated: 2026-03-09
author: agent:eng-backend
reviewed: false
reviewed_by: ""
tags: [task, security]
related: ["[[ADR-0001 Isolate workspaces with PostgreSQL row-level security]]", "[[PLAN-0001 Workspace invitations]]"]
priority: p1
project: ""
assignee: agent:eng-backend
area: backend
sprint: ""
due: ""
estimate: M
blocked_by: []
repo_refs: [tidepool-api:migrations, tidepool-api:src/db]
pr: "tidepool-api#41"
---

## Outcome
Every workspace-scoped table has a row-level security policy, and a test proves one workspace can't read another's rows.

## Acceptance criteria
- [x] Policies on `notes`, `folders`, `comments` and `attachments`, keyed on `app.workspace_id`.
- [x] The request middleware sets `app.workspace_id` for every query; a query without it returns no rows.
- [x] Integration test: a user in workspace A gets zero rows from B for select, update and delete.
- [x] The migration runs on a production-sized copy in under a minute.

## Context
Step 1 of [[PLAN-0001 Workspace invitations]]. Decision: [[ADR-0001 Isolate workspaces with PostgreSQL row-level security]].

## Notes and log
2026-03-06 agent:eng-backend claimed; plan approved by the owner on 2026-03-06.
2026-03-07 agent:eng-backend decided alone: one policy per table instead of a shared function, because it reads more clearly in migrations.
2026-03-08 agent:eng-backend opened tidepool-api#41. Data isolation is on the escalate list, so the PR waits for owner review; set in-review.
2026-03-09 agent:eng-backend owner approved and merged #41; set done. Follow-up: background jobs need an audited cross-workspace mode, see the handoff to eng-frontend for the screens.
