---
type: doc
status: active
created: 2026-11-28
updated: 2026-12-06
author: human
reviewed: true
reviewed_by: human
tags: []
related: []
audience: humans and agents
---

## Summary
Index of agent roles. Charters describe each role's mission, ownership and limits; write scopes are enforced from `_System/schemas/vault.config.json` (section `roles`). Launch with `VAULT_AGENT_ROLE=<role> claude`. See [[Multi-Agent Protocol]].

| Role | Department | Status | Charter | Writes (besides logs, handoffs, learnings, inbox) |
|---|---|---|---|---|
| `librarian` | knowledge | active | [[librarian]] | everything except protected paths |
| `eng-*` (any `eng-` role) | technology | active | [[eng-core]] | `02-Engineering`, `03-Operations`, work items, plans |
| `product-pm` | product | active | [[product-pm]] | `01-Product`, `07-Planning`, meetings |
| `dispatcher` | operations | optional | [[dispatcher]] | work items (status, assignee, log lines only); needs the local swarm |
| `researcher` | product | optional | [[researcher]] | research notes, draft domain notes (scheduled, headless) |
| `reviewer` | engineering | optional | [[reviewer]] | handoffs and session logs only (scheduled, headless) |
| `qa` | quality | active | [[qa]] | engineering guides, `03-Operations`, work items |
| `security-reviewer` | security | active | [[security-reviewer]] | `03-Operations/Security`, RFCs, ADRs, work items |
| `release-deploy` | technology | active | [[release-deploy]] | `03-Operations`, engineering guides, work items |
| anything else | — | — | — | logs, handoffs, learnings and inbox only |

To add a role, see "Adding a role" in [[Multi-Agent Protocol]]. Split roles by disjoint ownership, so two agents running at once never own the same notes or code.

Executable subagents (separate from charters) live in `.claude/agents/`: `vault-librarian`, `vault-reviewer`, `incident-scribe`.
