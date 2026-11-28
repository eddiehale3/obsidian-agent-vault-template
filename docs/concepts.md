# Concepts

The vault is a set of Markdown notes with flat YAML frontmatter, a schema that says what each kind of note looks like, and a small CLI that applies the schema. Everything else (dashboards, hooks, CI) reads the same properties.

## Notes and types

Every note outside `00-Inbox`, `90-Reference`, `99-Archive` and `_System` declares a `type`. The type decides:

- **the folder** it must live in;
- **the ID prefix**, if any (`ADR-0001`, `WI-0042`). IDs are allocated by `vault.mjs new`, never by hand, and never reused;
- **the allowed statuses** and the default one;
- **required properties** beyond the common ones;
- **the sections** its body should have (lint warns when one is missing);
- **the filename pattern** (`{id} {title}`, `{date} {role} - {title}`, `{isoweek}`...).

The source of truth is `_System/schemas/vault.config.json`. `_System/Note Types.md` is the readable copy, and `_System/Templates/tpl-<type>.md` is the template for each type. A unit test checks that every template matches the config.

| Type | Folder | ID | Statuses (first is the default) | Extra required |
|---|---|---|---|---|
| `adr` | `02-Engineering/ADRs` | `ADR-0001` | `proposed` `accepted` `rejected` `deprecated` `superseded` | `area` |
| `rfc` | `02-Engineering/RFCs` | `RFC-0001` | `draft` `in-review` `accepted` `rejected` `withdrawn` `implemented` | `area` |
| `component` | `02-Engineering/Architecture/Components` | — | `active` `planned` `deprecated` | — |
| `integration` | `02-Engineering/Integrations` | — | `planned` `idea` `building` `live` `deprecated` | `provider` |
| `incident` | `03-Operations/Incidents` | `INC-0001` | `open` `mitigated` `resolved` `postmortem-done` | `severity` |
| `runbook` | `03-Operations/Runbooks` | `RB-0001` | `draft` `active` `deprecated` | `service` |
| `release` | `03-Operations/Releases` | `REL-0001` | `planned` `released` `rolled-back` | — |
| `threat-model` | `03-Operations/Security/Threat-Models` | `TM-0001` | `draft` `active` `superseded` | `component` |
| `spec` | `01-Product/Specs` | `SPEC-0001` | `draft` `in-review` `approved` `building` `shipped` `dropped` | — |
| `persona` | `01-Product/Personas` | — | `draft` `active` | `role` |
| `competitor` | `01-Product/Competitive` | — | `draft` `active` `stale` | `sources` |
| `research` | `01-Product/Research` | — | `planned` `done` `synthesized` | — |
| `decision` | `01-Product/Decisions` or `06-Business/Decisions` | `DEC-0001` | `proposed` `accepted` `rejected` `superseded` | — |
| `project` | `07-Planning/Projects` | `PRJ-0001` | `idea` `planned` `active` `paused` `done` `cancelled` | — |
| `plan` | `07-Planning/Plans` | `PLAN-0001` | `draft` `in-review` `approved` `in-progress` `done` `abandoned` | — |
| `work-item` | `07-Planning/Work-Items` | `WI-0001` | `backlog` `ready` `in-progress` `in-review` `blocked` `done` `cancelled` | `priority` `assignee` |
| `sprint` | `07-Planning/Sprints` | `SPR-0001` | `planned` `active` `done` | — |
| `roadmap` | `07-Planning/Roadmap` | — | `draft` `active` `superseded` | — |
| `domain-note` | `04-Domain` | — | `draft` `verified` `stale` | `sources` `confidence` |
| `data-source` | `04-Domain/Data-Sources` | — | `planned` `active` `deprecated` | `provider` `cadence` |
| `campaign` | `05-Go-To-Market/Campaigns` | `CMP-0001` | `idea` `planned` `live` `done` `cancelled` | — |
| `content` | `05-Go-To-Market/Content` | `CNT-0001` | `idea` `drafting` `in-review` `scheduled` `published` `retired` | — |
| `account` | `05-Go-To-Market/Accounts` | — | `prospect` `trial` `customer` `churned` `lost` | — |
| `vendor` | `06-Business/Vendors` | — | `evaluating` `active` `deprecated` | — |
| `agent` | `08-Agents/Roster` | — | `active` `dormant` `retired` | `role` `department` |
| `session-log` | `08-Agents/Session-Logs` | — | `complete` `partial` `blocked` | `agent` |
| `handoff` | `08-Agents/Handoffs` | — | `open` `accepted` `done` `rejected` | `from_role` `to_role` |
| `learning` | `08-Agents/Learnings` | — | `draft` `active` `obsolete` | — |
| `daily` | `09-Journal/Daily` | — | — | — |
| `weekly` | `09-Journal/Weekly` | — | — | — |
| `meeting` | `09-Journal/Meetings` | — | `done` `scheduled` | — |
| `doc` | anywhere | — | `draft` `active` `archived` | — |
| `reference` | `90-Reference` | — | `captured` `summarized` | — |

`doc` can live in any folder and is the type for general pages (guides, indexes, playbooks).

### Which type do I want?

| You want to record... | Type |
|---|---|
| A technical decision with lasting consequences | `adr` (`decision` for non-engineering decisions) |
| A design proposal to discuss before deciding | `rfc` |
| What to build and why | `spec` |
| How to build it, before coding | `plan` |
| One piece of work someone (or an agent) claims | `work-item` |
| A goal that groups plans and work items | `project` |
| Something that went wrong | `incident` |
| How to do an operational task | `runbook` |
| What an agent did in a session | `session-log` |
| Work passed from one role to another | `handoff` |
| A lesson that should change future behaviour | `learning` |
| A rule, regulation or fact about your domain, with sources | `domain-note` |

## Common properties

| Property | Meaning |
|---|---|
| `type` | One of the registered types |
| `status` | Lifecycle state; allowed values depend on type |
| `created`, `updated` | `YYYY-MM-DD`. Bump `updated` on every edit |
| `author` | `human` or `agent:<role>` |
| `reviewed`, `reviewed_by` | Whether a human has read it. Required (boolean) on agent-authored notes; `true` needs `reviewed_by` |
| `tags` | Few, lowercase, hyphenated. State belongs in `status`, not tags |
| `related` | Quoted wikilinks to notes worth reading alongside |

Frontmatter is **flat**: scalars and lists only, no nested maps, no multi-line values, and wikilinks inside properties are quoted (`project: "[[PRJ-0001 Accounts]]"`). Obsidian's Properties editor and Bases handle flat data well; nested YAML breaks both. Lint enforces it.

## Authorship and review: humans gate canon

- A note an agent creates gets `author: agent:<role>` and `reviewed: false`, and it appears on the **Needs Review** dashboard.
- A human reads it, corrects it, sets `reviewed: true` and `reviewed_by`, and moves `status` forward: accepts an ADR (with `decided: <date>`), approves a plan, verifies a domain note.
- Agents may propose (`proposed`, `draft`, `in-review`). They never accept, approve or verify. For domain notes lint makes that a hard error: a `verified` domain note by an agent author needs `reviewed: true`, `reviewed_by`, `last_verified` and `verified_by`.
- Notes a human creates with the CLI (no `VAULT_AGENT_ROLE`) start as `reviewed: true`.

When you tell an agent that you approve something, it may record your approval (status, `reviewed: true`, `reviewed_by: <you>`) with a log line quoting your instruction. Nothing in the tooling stops an agent setting `reviewed: true` on other types, so the review rule is a contract in `AGENTS.md` rather than a lock. CI and the Needs Review dashboard make violations visible.

## History is append-only

Accepted ADRs and decisions, closed incidents and session logs are never rewritten. To change a decision, write a new ADR that `supersedes` the old one and set `superseded_by` on the old one. Work items, incidents and handoffs have a "Notes and log" (or timeline) section that only grows: one dated line per event.

Nothing is deleted. Retired notes get a terminal status and move to `99-Archive/` with a link-safe move. Archived notes keep their IDs, and dashboards and `orient` ignore them.

## Roles and write scopes

An agent session runs as a **role**, set by the environment variable `VAULT_AGENT_ROLE`. The role:

- fills `author` on notes the agent creates;
- picks the agent's **charter** in `08-Agents/Roster/<role>.md` (mission, what it owns, what it must never do, when to escalate);
- picks its **write scope** from `roles` in the config. The guard hook blocks writes outside it.

Roles match by exact name first, then by pattern (`eng-*`), then fall back to `*` (logs, handoffs, learnings and inbox only). The starter set:

| Role | Writes (besides logs, handoffs, learnings, inbox) |
|---|---|
| `librarian` | everything except protected paths |
| `eng-*` | `02-Engineering`, `03-Operations`, work items, plans |
| `product-pm` | `01-Product`, `07-Planning`, meetings |
| `qa` | engineering guides, `03-Operations`, work items |
| `security-reviewer` | `03-Operations/Security`, RFCs, ADRs, work items |
| `release-deploy` | `03-Operations`, engineering guides, work items |

Split roles by **disjoint ownership**, so two agents running at once never own the same notes or code. That, plus one assignee per work item, is the main defence against collisions.

## Protected paths

Human-only for every agent, whatever its role: `scripts/`, `docs/`, `_System/` (except `_System/Attachments/`), `.obsidian/`, `.claude/`, `.github/`, `AGENTS.md`, `CLAUDE.md`, `README.md`, `01-Product/Vision/`, `06-Business/Legal/`, `06-Business/Finance/`, `06-Business/People/`.

They are enforced in three places:

1. **The guard hook** (Claude Code), on every file-edit tool call.
2. **CI**, which fails a PR from an `agent/*` branch that changes one.
3. **`AGENTS.md`**, for agents without hooks.

The guard covers file-edit tools, not arbitrary shell commands, so it's a seatbelt, not a sandbox. Agents propose changes to protected files in `00-Inbox/` or a handoff.

## Claims, handoffs and the work board

- A `work-item` is the lock. An agent claims one by setting `assignee: agent:<role>`, `status: in-progress`, and a dated log line. One assignee at a time.
- `assignee` is `unassigned`, `human` or `agent:<role>`. Items assigned to `human` are for you.
- `blocked_by` lists the notes (work items or handoffs) that must finish first.
- When the next step belongs to another role, the agent writes a `handoff` (`from_role`, `to_role`, what's needed, the acceptance test). The receiver sets it `accepted`, then `done`.
- The **Work Board** dashboard shows work in flight with idle days, ready items, and blocked items. **Vault Health** lists stale claims.

## The high-risk list

Section 8 of `AGENTS.md` lists what is high-risk for your product. For those areas, agents must cite sources rather than guess, plans stop at `in-review` until you approve them, and PRs wait for your review instead of self-merging. The template starts with data isolation, auth, billing, personal data and migrations; edit it for your domain.
