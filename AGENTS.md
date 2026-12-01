# AGENTS.md — Project Vault

<!-- TODO(setup): replace the paragraph below with one or two sentences about your product. -->
Shared knowledge base for **your product**: what it is, who it serves, and how it is built. Humans use it in Obsidian; agents use it as plain Markdown in git. This file is the contract. Detail lives in `_System/Conventions.md` and `_System/Multi-Agent Protocol.md`.

<!-- TODO(setup): list your code repositories. -->
The product code lives in other repos (for example `my-app`, `my-app-api`). This vault holds knowledge **about** the product: decisions, plans, incidents, domain, go-to-market. Reference code as `repo:path/to/file.ts`; never paste more than a short snippet.

## 1. Start every session

1. Run `node scripts/vault.mjs orient` (Claude Code does it automatically via a SessionStart hook). It shows work in progress, items ready to claim, open incidents, and agent notes awaiting human review.
2. Know your role: `$VAULT_AGENT_ROLE` (for example `eng-backend`). Read your charter at `08-Agents/Roster/<role>.md` (an `eng-*` role without its own charter uses `eng-core.md`) and `_System/Autonomy.md`. No role set means general assistant.
3. Look before you write. Search by `type:` and title, read neighbouring notes, and link to what exists. Extend or link; never duplicate.
4. Claim work before starting it (section 6).

## 2. Where things live

| Folder | Holds |
|---|---|
| `00-Inbox` | Unsorted captures and agent drafts awaiting triage |
| `01-Product` | Specs, personas, competitive, research, product decisions. `Vision/` is human-only |
| `02-Engineering` | ADRs, RFCs, architecture and components (code map), integrations, guides |
| `03-Operations` | Incidents and postmortems, runbooks, releases, threat models, infrastructure |
| `04-Domain` | Knowledge about the problem space (rules, regulations, how customers work), with citations; external data sources |
| `05-Go-To-Market` | Positioning, campaigns, content, accounts, pricing |
| `06-Business` | Vendors, business decisions. `Legal/`, `Finance/`, `People/` are human-only |
| `07-Planning` | Roadmap, projects, plans, work items, sprints |
| `08-Agents` | Roster, session logs, handoffs, learnings, playbooks |
| `09-Journal` | Daily, weekly, meetings (human-centred) |
| `90-Reference`, `99-Archive`, `_System` | Clipped sources, retired notes, templates/dashboards/config |

Every folder has a `_README.md` with its purpose, note types and naming. The type registry is `_System/Note Types.md`.

<!-- TODO(setup): replace with your own areas. ADRs, RFCs, plans and work items use them in `area`. -->
**Areas** (the `area` property): `backend`, `frontend`, `data`, `platform`, `security`, `process`.

## 3. Hard rules

1. **No secrets and no personal data.** Never write credentials, tokens, API keys, `.env` values, customer or production data, or personal details of individuals (names, emails, phone numbers). Org-level business facts only. If you encounter any, do not copy it; flag it in a handoff to the human.
2. **Never invent facts in high-risk areas.** Regulations, legal or compliance rules, standards, and anything listed in section 8 need a citation (statute or section, standard, official publication, vendor doc) in `sources`. If you cannot cite it, say so and mark confidence `low`.
3. **Declare authorship.** Every note you create has `author: agent:<your-role>` and `reviewed: false`. Never set `reviewed: true` or `status: verified` yourself; only a human does that (with `reviewed_by`).
4. **Respect protected paths.** You cannot write `scripts/`, `_System/`, `docs/`, `.obsidian/`, `.claude/`, `.github/`, `AGENTS.md`, `CLAUDE.md`, `README.md`, `01-Product/Vision/`, `06-Business/{Legal,Finance,People}/`. A hook blocks it. Propose changes in `00-Inbox/` or a handoff.
5. **History is immutable.** Accepted ADRs/decisions, closed incidents and session logs are never rewritten. Supersede with a new note and set `superseded_by`. Append, do not edit, in logs and "Notes and log" sections.
6. **Never delete.** Set `status` to a terminal value and move to `99-Archive/` using a link-safe move (Obsidian CLI `move`, or fix links and run lint). Do not use plain `mv` on notes without re-running lint.
7. **IDs are allocated by the script.** Use `node scripts/vault.mjs new <type> "Title"`; never pick an ID by hand.
8. **Frontmatter is flat YAML.** Scalars and lists only; no nested objects; wikilinks in properties must be quoted (`"[[Note]]"`). No inline `key:: value` fields and no Dataview queries: dashboards are `.base` files.
9. **One topic per note, link don't copy.** Use `[[Note Name]]` wikilinks. ID-prefixed notes are linked by full filename (`[[ADR-0001 Use PostgreSQL]]`).
10. **Bump `updated:`** (YYYY-MM-DD) on every edit you make.
11. **No new tooling.** Do not install plugins, skills, MCP servers or hooks, or change settings. Propose them in `00-Inbox/`.
12. **Finish clean.** Before you stop: `node scripts/vault.mjs lint --changed` shows zero errors, and a session log exists (section 7).

## 4. Frontmatter contract

Every typed note starts with:

```yaml
---
type: adr                  # from _System/Note Types.md
status: proposed           # allowed values depend on type
created: 2026-01-15
updated: 2026-01-15
author: agent:eng-backend  # or human
reviewed: false
reviewed_by: ""
tags: []
related: []                # quoted wikilinks
---
```

Type-specific properties (for example `area`, `priority`, `assignee`, `severity`, `sources`) are in the type's template at `_System/Templates/tpl-<type>.md`. `00-Inbox`, `90-Reference`, `99-Archive` and `_System` are exempt from the frontmatter requirement; everything else is linted.

## 5. Creating and changing notes

```bash
node scripts/vault.mjs new adr "Use PostgreSQL" --set area=backend
node scripts/vault.mjs new work-item "Add sign-up endpoint" --set project="[[PRJ-0001 Accounts]]" --set area=backend
node scripts/vault.mjs next-id rfc
node scripts/vault.mjs lint --changed
```

`new` allocates the ID, renders the template, sets `author`/`reviewed` from `$VAULT_AGENT_ROLE`, and prints required properties you still have to fill. Fill each section; delete the HTML-comment guidance as you go. A `PostToolUse` hook lints every note you save and returns errors to you immediately.

Write tiers:

| Tier | Where | What you may do |
|---|---|---|
| Free | `08-Agents/Session-Logs`, `Handoffs`, `Learnings`, `00-Inbox`, work items you own | Create and edit |
| Propose | ADRs, RFCs, specs, plans, runbooks, GTM content, domain notes, roadmap | Create with `status: proposed`/`draft` and `reviewed: false`; a human accepts. Edit existing ones only inside your role's area and while not accepted |
| Read-only | Protected paths, accepted decisions, verified domain notes | Read; propose a change via inbox or handoff |

## 6. Working alongside other agents

- **Claim** a work item before building: set `assignee: agent:<role>`, `status: in-progress`, add a dated line under "Notes and log". One assignee at a time. If it is already assigned, pick another or write a handoff.
- **Stay in your lane.** Your charter lists what you own. For anything outside it, create a handoff (`node scripts/vault.mjs new handoff "..."`) and set the work item to `blocked` with `blocked_by`.
- **Re-read before editing** any note you did not just create. If its `updated` changed since you read it, merge, do not overwrite.
- **Parallel sessions on separate branches:** branch `agent/<role>/<topic>`, `git pull --rebase` before you start, open a PR; CI runs the same lint. See `_System/Multi-Agent Protocol.md`.
- **How much to decide alone:** follow `_System/Autonomy.md`. It applies to every role.
- Humans review proposals through the **Needs Review** dashboard. Make their job easy: link sources, state the decision needed, keep notes short.

## 7. End of session

1. `node scripts/vault.mjs lint --changed` → zero errors.
2. Create a session log: `node scripts/vault.mjs new session-log "short topic"`. Fill goal, actions, notes changed (links), open items, handoffs.
3. Update work items you touched (`status`, log line, `updated`).
4. If you learned something that should change future behaviour, draft a `learning` note.

## 8. High-risk areas

<!-- TODO(setup): list what is high-risk for your product. Examples: payments, personal or health data, data isolation between customers, auth and permissions, anything regulated in your industry, anything where a wrong answer can hurt someone. -->
Treat these as high-risk: **data isolation between customers, authentication and permissions, billing and payments, personal data, and data migrations.**

- Domain notes: cite sources, set `confidence`, leave `status: draft`. Only a human marks `verified`.
- Specs, plans and content must link the domain note a rule comes from. No unlinked compliance claims.
- Plans that touch a high-risk area stop at `in-review` until a human sets them `approved`.
- Marketing and sales content makes no safety, security or regulatory claim unless a verified domain note supports it.
- Prefer boring, proven approaches; flag uncertainty instead of guessing.

## 9. Tools

| Need | Use |
|---|---|
| Find, read, edit notes | Your file tools (`Glob`, `Grep`, `Read`, `Edit`, `Write`) on this directory |
| Create notes, next ID, lint, orient | `node scripts/vault.mjs ...` (zero dependencies, Node 20+) |
| Link-aware move/rename, backlinks, unresolved links | Obsidian CLI (`obsidian help`) if the desktop app is running; otherwise lint after any move |
| Obsidian syntax (Bases, canvas, callouts) | The `obsidian-markdown`, `obsidian-bases`, `json-canvas` skills from `kepano/obsidian-skills`, if installed |
| Vault procedures | Skills `vault-new-adr`, `vault-plan-feature`, `vault-log-incident`, `vault-session-wrapup`, `vault-triage-inbox`, `vault-weekly-review` |
| Diagrams | Mermaid fenced blocks or `.canvas` (open JSON). Excalidraw is human-only |

The guard hook is a seatbelt, not a sandbox: it covers file-edit tools, not arbitrary shell writes. Do not use shell commands to bypass it.

## 10. Autonomy and asking the owner

`_System/Autonomy.md` decides when you act alone and when you ask. Read it at the start of every session; it applies to every role, and your charter can only add to its escalate list. In short:

- Decide, do and log everything except the escalate list: secrets and personal data, third-party configuration, high-risk areas (section 8), anything hard to undo or in production, and real decisions (new dependencies or tools, going against an accepted ADR or owner decision, product changes, rules in a regulated domain).
- Questions for the owner go in one place: a handoff with `to_role: human`, with options and a recommendation. Carry on with unblocked work while you wait.
- Also ask when sources conflict (record it in `00-Inbox/` rather than choosing silently) or you find a possible incident.
