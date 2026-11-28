---
type: adr
status: accepted
created: 2026-03-02
updated: 2026-03-04
author: agent:eng-backend
reviewed: true
reviewed_by: human
tags: [security, privacy]
related: ["[[PLAN-0001 Workspace invitations]]"]
area: backend
deciders: [human]
decided: 2026-03-04
supersedes: ""
superseded_by: ""
---

## Context
Tidepool stores every workspace's notes in one PostgreSQL database. Today each query filters by `workspace_id` in application code. A single missed filter would show one customer's notes to another, and data isolation is on our high-risk list (`AGENTS.md`, section 8). We are about to add invitations and shared links, which add new query paths.

## Decision
We will enforce workspace isolation in the database with row-level security policies keyed on a per-request `app.workspace_id` setting, and keep the application filters as a second layer.

## Options considered
- **Application filters only (current).** Simple, no migration. Lost because a missed filter fails open and review is the only defence.
- **One schema per workspace.** Strong isolation. Lost because migrations multiply with every customer and connection pooling gets harder.
- **Row-level security (chosen).** Fails closed when the setting is missing; one schema; tests can prove isolation.

## Consequences
- Positive: a query without the workspace setting returns nothing instead of everything.
- Negative: every connection must set `app.workspace_id`; background jobs need an explicit, audited way to act across workspaces.
- Follow-up: [[WI-0003 Add row-level security policies to the notes tables]].

## Revisit when
We move to a database that doesn't support row-level policies, or a customer needs physical isolation.
