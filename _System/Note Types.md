# Note types

Mirrors `_System/schemas/vault.config.json` (the config is the source of truth; update this table when you change it). Every note outside `00-Inbox`, `90-Reference`, `99-Archive` and `_System` must declare one of these `type` values and live in the matching folder.

Common required properties for every typed note: `type`, `created`, `updated`, `author`, plus `status` where the type has statuses. See [[Conventions]].

| type | folder | ID | statuses | extra required | template |
|---|---|---|---|---|---|
| `adr` | `02-Engineering/ADRs` | `ADR-0001` | `proposed` `accepted` `rejected` `deprecated` `superseded` | `area` | [[tpl-adr]] |
| `rfc` | `02-Engineering/RFCs` | `RFC-0001` | `draft` `in-review` `accepted` `rejected` `withdrawn` `implemented` | `area` | [[tpl-rfc]] |
| `component` | `02-Engineering/Architecture/Components` | — | `planned` `active` `deprecated` | — | [[tpl-component]] |
| `integration` | `02-Engineering/Integrations` | — | `idea` `planned` `building` `live` `deprecated` | `provider` | [[tpl-integration]] |
| `incident` | `03-Operations/Incidents` | `INC-0001` | `open` `mitigated` `resolved` `postmortem-done` | `severity` | [[tpl-incident]] |
| `runbook` | `03-Operations/Runbooks` | `RB-0001` | `draft` `active` `deprecated` | `service` | [[tpl-runbook]] |
| `release` | `03-Operations/Releases` | `REL-0001` | `planned` `released` `rolled-back` | — | [[tpl-release]] |
| `threat-model` | `03-Operations/Security/Threat-Models` | `TM-0001` | `draft` `active` `superseded` | `component` | [[tpl-threat-model]] |
| `spec` | `01-Product/Specs` | `SPEC-0001` | `draft` `in-review` `approved` `building` `shipped` `dropped` | — | [[tpl-spec]] |
| `persona` | `01-Product/Personas` | — | `draft` `active` | `role` | [[tpl-persona]] |
| `competitor` | `01-Product/Competitive` | — | `draft` `active` `stale` | `sources` | [[tpl-competitor]] |
| `research` | `01-Product/Research` | — | `planned` `done` `synthesized` | — | [[tpl-research]] |
| `decision` | `01-Product/Decisions`<br>`06-Business/Decisions` | `DEC-0001` | `proposed` `accepted` `rejected` `superseded` | — | [[tpl-decision]] |
| `project` | `07-Planning/Projects` | `PRJ-0001` | `idea` `planned` `active` `paused` `done` `cancelled` | — | [[tpl-project]] |
| `plan` | `07-Planning/Plans` | `PLAN-0001` | `draft` `in-review` `approved` `in-progress` `done` `abandoned` | — | [[tpl-plan]] |
| `work-item` | `07-Planning/Work-Items` | `WI-0001` | `backlog` `ready` `in-progress` `in-review` `blocked` `done` `cancelled` | `priority` `assignee` | [[tpl-work-item]] |
| `sprint` | `07-Planning/Sprints` | `SPR-0001` | `planned` `active` `done` | — | [[tpl-sprint]] |
| `roadmap` | `07-Planning/Roadmap` | — | `draft` `active` `superseded` | — | [[tpl-roadmap]] |
| `domain-note` | `04-Domain` | — | `draft` `verified` `stale` | `sources` `confidence` | [[tpl-domain-note]] |
| `data-source` | `04-Domain/Data-Sources` | — | `planned` `active` `deprecated` | `provider` `cadence` | [[tpl-data-source]] |
| `campaign` | `05-Go-To-Market/Campaigns` | `CMP-0001` | `idea` `planned` `live` `done` `cancelled` | — | [[tpl-campaign]] |
| `content` | `05-Go-To-Market/Content` | `CNT-0001` | `idea` `drafting` `in-review` `scheduled` `published` `retired` | — | [[tpl-content]] |
| `account` | `05-Go-To-Market/Accounts` | — | `prospect` `trial` `customer` `churned` `lost` | — | [[tpl-account]] |
| `vendor` | `06-Business/Vendors` | — | `evaluating` `active` `deprecated` | — | [[tpl-vendor]] |
| `agent` | `08-Agents/Roster` | — | `active` `dormant` `retired` | `role` `department` | [[tpl-agent]] |
| `session-log` | `08-Agents/Session-Logs` | — | `complete` `partial` `blocked` | `agent` | [[tpl-session-log]] |
| `handoff` | `08-Agents/Handoffs` | — | `open` `accepted` `done` `rejected` | `from_role` `to_role` | [[tpl-handoff]] |
| `learning` | `08-Agents/Learnings` | — | `draft` `active` `obsolete` | — | [[tpl-learning]] |
| `daily` | `09-Journal/Daily` | — | — | — | [[tpl-daily]] |
| `weekly` | `09-Journal/Weekly` | — | — | — | [[tpl-weekly]] |
| `meeting` | `09-Journal/Meetings` | — | `scheduled` `done` | — | [[tpl-meeting]] |
| `doc` | anywhere | — | `draft` `active` `archived` | — | [[tpl-doc]] |
| `reference` | `90-Reference` | — | `captured` `summarized` | — | [[tpl-reference]] |

## What each type is for

- **`adr`** — Architecture Decision Record. One decision, its context, options and consequences. Immutable once accepted.
- **`rfc`** — Engineering design proposal circulated for review before a plan is written.
- **`component`** — Architecture component / service / package note. The code map agents use to find the right place.
- **`integration`** — External integration (payments, auth provider, email, analytics, partner APIs). Contract, failure modes, cost.
- **`incident`** — Incident report and blameless postmortem in one note. One note per incident, from detection to follow-ups.
- **`runbook`** — Operational procedure that a tired person (or agent) can follow at 3am.
- **`release`** — Release record: what shipped, migrations, verification, rollback.
- **`threat-model`** — Threat model for a component or flow (data isolation, admin access, integrations).
- **`spec`** — Product feature spec: problem, users, requirements, acceptance criteria.
- **`persona`** — User/customer persona with jobs, pains and permissions mapping.
- **`competitor`** — Competitor profile: positioning, pricing, strengths, gaps. Sources required.
- **`research`** — User research: interview, survey or analysis. Roles only, no personal data.
- **`decision`** — Non-engineering decision record (product scope, pricing, hiring, vendor). Engineering uses adr.
- **`project`** — Project hub: objective, scope, success criteria. Work items and plans link here via the project property.
- **`plan`** — Implementation plan written BEFORE coding: approach, ordered steps, tests, rollback. Human approves.
- **`work-item`** — Unit of work (task, bug, chore). Claimed by one assignee at a time. Status drives the Work Board.
- **`sprint`** — Time-boxed iteration (weekly or two-weekly).
- **`roadmap`** — Roadmap note (now / next / later) for a horizon.
- **`domain-note`** — Domain knowledge (rules, regulations, standards, how the business works) with citations. Agents may draft; only humans verify.
- **`data-source`** — External data source the product consumes (public datasets, partner feeds, third-party APIs used as data).
- **`campaign`** — Marketing or outreach campaign with goal, audience, channels and results.
- **`content`** — A piece of content (blog, post, email, landing copy) through its lifecycle.
- **`account`** — Organization-level prospect/customer record (CRM-lite). No personal contact details.
- **`vendor`** — Vendor/tool we depend on (cloud, auth, payments...). Cost, lock-in, alternatives.
- **`agent`** — Agent role charter: mission, ownership, write scope, escalation. Knowledge doc; the executable agent lives in .claude/agents.
- **`session-log`** — What an agent did in one session. Written at the end of every session. Append-only history.
- **`handoff`** — Agent-to-agent (or agent-to-human) handoff with everything the receiver needs.
- **`learning`** — A durable lesson agents should apply next time (pitfall, convention, workaround).
- **`daily`** — Daily note (human).
- **`weekly`** — Weekly review: outcomes, decisions, risks, agent activity roll-up.
- **`meeting`** — Meeting or call notes (roles, not personal data).
- **`doc`** — General documentation page. Allowed in any folder.
- **`reference`** — Clipped or imported external material (Web Clipper target).
