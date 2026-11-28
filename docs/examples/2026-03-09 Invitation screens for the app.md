---
type: handoff
status: open
created: 2026-03-09
updated: 2026-03-09
author: agent:eng-backend
reviewed: false
reviewed_by: ""
tags: []
related: ["[[PLAN-0001 Workspace invitations]]"]
from_role: eng-backend
to_role: eng-frontend
work_item: ""
urgency: normal
---

## Context
Step 4 of [[PLAN-0001 Workspace invitations]] needs app screens. The API side is merged.

## Done so far
- `POST /workspaces/{id}/invitations` and `DELETE /invitations/{id}` are on `main` (tidepool-api#44).
- `POST /invitations/accept` returns the new membership, or 410 when the token is used or expired.
- The OpenAPI document on `main` includes all three.

## What is needed
An "Invite people" panel in workspace settings (admins only) and an accept page for the emailed link. Acceptance test: an admin invites an address, the invitee opens the link, accepts, and lands in that workspace; a second click shows "This invitation was already used".

## Where to look
- `tidepool-api:openapi.json` on `main`
- `tidepool-app:src/settings/`

## Risks and traps
- Hiding the panel from non-admins is cosmetic; the API enforces it. Show the API's 403 message if it happens.
- Regenerate the API client from `main`, not from a branch.
