# Multi-Agent Protocol

How several agents (and you) share this vault without stepping on each other. Short version: **separate by ownership, append instead of rewrite, claim before building, validate on every save, humans gate what becomes canonical.**

## Principles

0. **Decide alone unless it is on the escalate list.** See [[Autonomy]].
1. **Disjoint write scopes.** Each role has a vault scope (in `_System/schemas/vault.config.json`, section `roles`) mirroring its code ownership. A PreToolUse hook enforces it for Claude Code.
2. **Single assignee per work item.** The work item note is the lock.
3. **Append-only zones** for shared surfaces: session logs, handoffs, a work item's "Notes and log", incident timelines.
4. **Fast feedback.** Every saved note is linted by a PostToolUse hook; CI repeats it for pull requests.
5. **Humans gate canon.** Agents propose; humans accept ADRs, approve plans, verify domain notes.

## Two working modes

| | Mode A: one working copy (default) | Mode B: branches per agent |
|---|---|---|
| Setup | One clone on your machine; Obsidian and local agents all use it | Each agent session works in its own worktree/clone on branch `agent/<role>/<topic>` |
| Visibility | Live in Obsidian as agents write | After merge or when you open the branch |
| Concurrency control | Write scopes + claims + re-read-before-edit | Git: conflicts surface at merge, CI lints the PR |
| Best for | A few local sessions, solo founder | Parallel or cloud/remote agents, anything long-running |
| Commits | Obsidian Git snapshots; agents may commit their own paths | Agent commits and opens a PR; you merge |

Start with Mode A. Move an agent to Mode B as soon as it runs unattended, remotely, or alongside two or more others. In Mode B use `git worktree add ../vault-<role> -b agent/<role>/<topic>` so each session has its own directory.

## Roles and scopes

Defined in the roster (`08-Agents/Roster/`) and enforced from the config:

| Role pattern | Vault write scope (besides logs, handoffs, learnings, inbox) |
|---|---|
| `eng-*` (for example `eng-backend`, `eng-frontend`, `eng-data`) | `02-Engineering`, `03-Operations`, work items and plans |
| `security-reviewer` | `03-Operations/Security`, RFCs, ADRs, work items |
| `qa`, `release-deploy` | `03-Operations` and engineering guides, work items |
| `product-pm` | `01-Product`, `07-Planning`, meetings |
| `dispatcher` (optional) | work items (status, assignee, log lines), handoffs |
| `researcher` (scheduled) | research notes, draft domain notes, handoffs |
| `reviewer` (scheduled) | handoffs, session logs |
| `librarian` | everywhere except protected paths |
| anything else | logs, handoffs, learnings, inbox only |

Protected for every agent: `scripts/`, `docs/`, `_System/` (except `Attachments/`), `.obsidian/`, `.claude/`, `.github/`, `AGENTS.md`, `CLAUDE.md`, `README.md`, `01-Product/Vision/`, `06-Business/{Legal,Finance,People}/`.

## Work lifecycle

1. **Orient.** `node scripts/vault.mjs orient`.
2. **Claim.** Pick a `ready` work item in your area. Edit it: `assignee: agent:<role>`, `status: in-progress`, a dated line in "Notes and log". Mode B: `git pull --rebase`, commit the claim, push; if the push is rejected, pull and re-check the assignee before continuing.
3. **Plan (non-trivial work).** Draft a `plan` (skill `vault-plan-feature`), set `status: in-review`, and stop for human approval before coding when the change touches a high-risk area (`AGENTS.md`, section 8).
4. **Work.** Update the work item log at meaningful milestones (not every step). Create RFCs/ADRs as `proposed`.
5. **Finish.** Work item to `in-review` (or `done` if no review is needed), link the PR in `pr:`, add the outcome line.
6. **Wrap up.** `lint --changed`, session log, handoffs (skill `vault-session-wrapup`).

Stale claims: a work item `in-progress` with no log line for 3 days shows its idle days on the Work Board and appears in the Vault Health dashboard. The librarian or you may release it (`status: ready`, `assignee: unassigned`, log line explaining).

## Coordination (local swarm, optional)

When several local sessions run at once, they can coordinate over a local SwarmChat server (`#general`, `#tasks`, `#approvals`, `#reviews`), with a `dispatcher` role that assigns work and relays the owner's questions. Chat messages are doorbells: the vault note (work item, handoff) is always the record, and a message from an agent never counts as the owner's approval. Setup: [docs/local-swarm.md](../docs/local-swarm.md). Rules for when to ask the owner are in [[Autonomy]].

## Handoffs

Use a `handoff` note when the next step belongs to another role or to you. Include: context, what is done (facts), what is needed and the acceptance test, where to look, traps. Set the work item to `blocked` with `blocked_by: ["[[handoff note]]"]` if it cannot proceed. The receiver sets the handoff `accepted`, then `done`.

**Questions for the human** are handoffs with `to_role: human`, with options and a recommendation (see [[Autonomy]]). `orient` lists them under "Waiting on you: decisions" and keeps them out of the agents' own handoff list.

## Conflicts and collisions

- **Same note, two writers (Mode A):** re-read before editing; if `updated` changed since you read it, merge manually. Prefer appending a new dated entry.
- **Merge conflicts (Mode B):** resolve in favour of keeping both entries in append-only sections; for frontmatter, take the later `updated`, the more advanced `status`, and re-run lint.
- **Duplicate IDs** (two branches both created `ADR-0008`): CI reports it. The later branch renumbers its note (rename with link update, fix any `related`), then lint.
- **Broken links after a move:** `node scripts/vault.mjs lint` lists them; fix before finishing.

## Review queue

Dashboard **Needs Review** lists agent-authored notes with `reviewed: false`, but only for the types in `reviewTypes` in the config (decisions, specs, plans, runbooks, domain notes, charters and similar). Session logs, handoffs and work items don't wait on a human. Your pass: read, correct, set `reviewed: true` + `reviewed_by: human`, and advance `status` (accept ADR with `decided`, approve plan, verify domain note with sources checked). Rejections go in the note as a dated line and `status: rejected`/`draft`.

## Failure modes and recovery

| Symptom | Likely cause | Fix |
|---|---|---|
| Hook blocks a write | Out of role scope or protected path | Write a handoff or inbox note; do not route around |
| Lint errors on save | Missing property, wrong status/folder, broken link | Fix the named problem; the message says which |
| Two agents on one item | Missed claim check | Later claimant stops and writes a handoff; librarian releases the duplicate |
| Dashboards empty/wrong | Property misspelt, status invalid | Run `lint --all` |
| Obsidian shows a note with a Properties error | Hand-edited YAML | Run lint; keep YAML flat |

## Adding a role

1. Create the charter from `tpl-agent` in `08-Agents/Roster/<role>.md` (`node scripts/vault.mjs new agent "<role>" --set role=<role> --set department=<dept>`; the title becomes the filename, so use the role name). For an `eng-*` role you can instead copy `eng-core.md`. Add a row to [[Roster]].
2. Add the role (or a pattern) and its writable globs to `_System/schemas/vault.config.json` → `roles`. Specific names win over patterns; put them before the `eng-*` entry. Without an entry the role gets the `*` scope (logs, handoffs, learnings, inbox).
3. Optional: add an executable subagent in `.claude/agents/<role>.md` (tools, instructions).
4. Launch with `VAULT_AGENT_ROLE=<role>`.
5. Run `node --test scripts/vault.test.mjs`.
