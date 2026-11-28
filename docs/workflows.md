# Workflows

How the vault is used day to day. Every workflow ends the same way: `lint --changed` shows zero errors, and agents write a session log.

## Capture and triage

- **Capture** anything into `00-Inbox/`: a thought, a pasted doc, a meeting scrap. No frontmatter needed. In Obsidian, new notes land there by default.
- **Triage** daily or weekly, as a human or with the librarian (`vault-triage-inbox` skill, or the `vault-librarian` subagent). Each item is **filed** as a typed note, **merged** into an existing note, **left** for a decision (with the question), or **archived**.
- Anything containing secrets or personal data stays where it is and is reported to you; it's never copied.

## From idea to shipped

```
spec (what and why)  →  plan (how, before code)  →  work items  →  PRs  →  done
          ↑                       ↑
   RFC / ADR when a design decision is needed
```

1. **Spec** (`product-pm` or you): `new spec "..."`. Problem, users, numbered requirements (R1, R2...), acceptance criteria. Link it to a `project`.
2. **Design decisions:** a larger design gets an `rfc` (`draft` → `in-review`). A lasting choice gets an `adr` (`vault-new-adr` skill), left `proposed` for you to accept.
3. **Plan** (`vault-plan-feature` skill): goal, constraints, approach, ordered steps, risks, test strategy, rollback, definition of done. The agent creates one work item per step and sets the plan to `in-review`. **High-risk plans wait for you** to set `approved` before any code.
4. **Work items:** set them `ready` when they can be picked up. Agents claim, build, open a PR, merge on green CI unless the item is escalated, set it `done` with a log line, and move to the next. Use the prompt in `08-Agents/Playbooks/Pick up a work item.md`.
5. **Release** (`release-deploy`): a `release` note with migrations, verification and rollback.

Statuses:

| Type | Flow |
|---|---|
| `spec` | `draft` → `in-review` → `approved` → `building` → `shipped` (or `dropped`) |
| `rfc` | `draft` → `in-review` → `accepted` / `rejected` / `withdrawn` → `implemented` |
| `adr`, `decision` | `proposed` → `accepted` / `rejected`; later `deprecated` or `superseded` |
| `plan` | `draft` → `in-review` → `approved` → `in-progress` → `done` (or `abandoned`) |
| `work-item` | `backlog` → `ready` → `in-progress` → `in-review` → `done`; side exits `blocked`, `cancelled` |
| `handoff` | `open` → `accepted` → `done` (or `rejected`) |

## Reviewing agent work (your part)

Open **Needs Review** (on Home). For each note:

1. Read it. Before accepting ADRs, plans or domain notes, ask the `vault-reviewer` subagent for a pre-review: it checks schema, citations, contradictions with accepted decisions, and privacy.
2. Correct what's wrong, directly in the note.
3. Set `reviewed: true`, `reviewed_by: <you>`, and move `status` on: ADR `accepted` with `decided: <date>`, plan `approved`, domain note `verified` with `last_verified` and `verified_by`.
4. To reject, add a dated line saying why, and set `status: rejected` (or back to `draft`).

You can also tell an agent "I approve PLAN-0003". It records the approval for you, with a log line quoting you.

**Vault Health** shows what's slipping: an inbox backlog, work in progress with no log line for days, old unreviewed agent notes, and accepted notes nobody reviewed.

## Handoffs between roles

When an agent's next step belongs to another role (or to you), it writes `new handoff "..."` with `from_role`, `to_role`, `work_item`, what's done, what's needed with an acceptance test, where to look, and traps. If an item can't proceed, its `blocked_by` points at the handoff. The receiver sets it `accepted`, does the work, and sets it `done`. **Agent Activity** lists open handoffs.

Items for you are work items with `assignee: human`, and handoffs with `to_role: human`.

## Incidents

1. As soon as something is wrong: `vault-log-incident` skill or the `incident-scribe` subagent. Possible data exposure or leaked credentials get escalated in the reply before anything is written.
2. `new incident "..." --set severity=sev2`. Facts only, timeline in UTC, affected customers counted rather than named, log excerpts redacted.
3. `open` → `mitigated` (impact stopped) → `resolved` (fix verified). Only a human sets `postmortem-done`, after the review.
4. Each action item becomes a work item. Runbook gaps become runbooks or work items, and design changes become ADR proposals.

## Session logs and learnings

- Every agent session ends with `new session-log "topic"`: goal, what it did, decisions, notes changed (links), open items, handoffs. Logs are history: never edited, only appended.
- When something should change future behaviour (a pitfall, a convention), the agent drafts a `learning`. You promote it to `active` or mark it `obsolete`.
- The `vault-session-wrapup` skill does all of this.

## Weekly review

On Fridays, run the `vault-weekly-review` skill (or schedule it). It writes `09-Journal/Weekly/YYYY-Www.md`:
- wins and work shipped;
- decisions made;
- risks and blockers;
- what's waiting for you and why;
- at most three priorities for next week.

It changes no other notes, except to release a clearly dead claim.

## Housekeeping cadence

| When | What |
|---|---|
| Daily | Inbox triage |
| Weekly | Weekly review; clear Needs Review; release stale claims |
| Monthly | Re-verify `stale` domain notes; refresh competitor notes; retire obsolete learnings; `lint --strict` and fix warnings |
