---
type: plan
status: approved
created: 2026-03-05
updated: 2026-03-06
author: agent:eng-backend
reviewed: true
reviewed_by: human
tags: []
related: ["[[ADR-0001 Isolate workspaces with PostgreSQL row-level security]]"]
project: ""
spec: ""
rfc: ""
area: backend
work_items: ["[[WI-0003 Add row-level security policies to the notes tables]]"]
---

## Goal
A workspace admin can invite someone by email, and the invitee joins only that workspace (spec R1 to R3).

## Context and constraints
- Isolation follows [[ADR-0001 Isolate workspaces with PostgreSQL row-level security]]: the policies land first (WI-0003), then the invitation tables.
- Touches auth and data isolation, both high-risk, so this plan waited for human approval.

## Approach
An `invitations` table (workspace-scoped, under the same policies), a signed one-time token, and an accept endpoint that creates the membership in one transaction. Code: `tidepool-api:src/invitations/`, `tidepool-api:migrations/`.

## Steps
1. Row-level security on existing tables: [[WI-0003 Add row-level security policies to the notes tables]].
2. Invitations table and create/revoke endpoints.
3. Accept endpoint and membership creation.
4. App screens (handoff to `eng-frontend`).

## Risks and mitigations
- Token reuse: one-time tokens, expiry, revoked on accept.
- A job without the workspace setting sees nothing: the job runner sets it explicitly and logs which workspace it acted on.

## Test strategy
Unit tests for tokens; integration tests that a member of workspace A cannot read, list or accept anything in workspace B; a migration test on a copy of production-shaped data.

## Rollback
Each migration has a down step. The policies can be disabled per table without losing data.

## Definition of done
All steps merged with isolation tests, the runbook for revoking invitations written, and the component note updated.
