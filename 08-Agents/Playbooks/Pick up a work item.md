---
type: doc
status: active
created: 2026-11-28
updated: 2026-11-28
author: human
reviewed: true
reviewed_by: human
tags: [playbook]
related: ["[[Multi-Agent Protocol]]", "[[Agent Setup]]"]
audience: humans launching agents, and the agents
---

## Summary
How to start an agent session on work items: where to start it, the launch command, how much the agent decides alone, how remote agents share the vault, and a prompt to paste. A session works through items one after another instead of stopping after each one. Items with `assignee: human` are not for agents.

## Where to start and which role
Start the session in the repo the item changes, so that repo's own `AGENTS.md` or `CLAUDE.md` loads, with the vault attached. Start vault-only items in the vault itself, where the vault hooks (orient, write guard, lint on save) run.

<!-- TODO(setup): one row per lane once you have work items. Example rows below. -->
| Items | Start in | Role |
|---|---|---|
| API repo work (area `backend`) | `~/dev/my-app-api` | `eng-backend` |
| App repo work (area `frontend`) | `~/dev/my-app` | `eng-frontend` |
| Vault only (notes, plans, docs) | `~/dev/my-vault` | the role that owns the notes |

Launch, from the folder in the table:

```bash
# code repo, vault attached
VAULT_AGENT_ROLE=<role> claude --add-dir ../my-vault

# vault only
VAULT_AGENT_ROLE=<role> claude
```

## Autonomy
<!-- TODO(setup): adjust to how involved you want to be. This default keeps the human for secrets, high-risk areas and real decisions. -->
The human is involved only for secrets, high-risk areas, things that are hard to undo, and real decisions. Everything else the agent decides, does, and records in the item's log.

### Escalate: stop that piece of work and ask the human
1. **Secrets and personal data:** anything that looks like a credential, token, key, `.env` value or personal detail, found or needed. Check the content before reporting (a placeholder is not a secret).
2. **Third-party configuration** the agent can't see or change itself: auth providers, payment dashboards, cloud consoles.
3. **High-risk areas** (`AGENTS.md` section 8): open the PR, set the item `in-review`, and do not merge. Carry on with other unblocked work meanwhile.
4. **Hard to undo:** deleting or retiring code, branches or data; force pushes; tags; a migration that drops or rewrites data.
5. **Real decisions:**
   - a new dependency, service or framework;
   - going against an accepted ADR, an approved plan or a human decision recorded in a note;
   - a product change: fields, roles, what a user can see or do;
   - any rule in a regulated or high-risk domain (cite a source, or ask).

### Decide alone, then log it
- How to implement the item: structure, names, helpers, test design, file layout.
- Departures from the item's wording that keep its outcome. Write the departure and the reason in the log.
- Small fixes outside the item that the checks need (a lint error, a type fix). Make each one its own commit.
- Follow-up work found along the way: record it in the log, or create a backlog work item. Do not stop for it.
- Marking an item `done` once its PR is merged, and moving on to the next unblocked item.

### Merging
Outside the escalate list, the agent merges its own PR once all CI checks pass, sets the item `done`, and starts the next unblocked item in its lane. Where a repo has no CI, "checks pass" means typecheck, lint and tests run locally, with the output in the PR. The human reviews merged work in a batch at the end of each phase. Make CI required on `main` (branch protection) before you allow this.

### Asking well
- Batch questions: carry on with everything not blocked by a question, and ask everything at once.
- Every question has options and a recommendation, so the human can answer in one word.
- Do not ask permission to start, continue, merge an item that is not on the escalate list, or mark it done. Do not ask the human to confirm what the item or a note already says.
- Report at the end of a session: what merged, what is waiting in review and why, decisions made alone, questions.

## Prompt template
Replace `{{START}}` with the first work item's full file name without `.md`, `{{ROLE}}` with the role, and `{{VAULT}}` with the path to the vault (`../my-vault` from a code repo, `.` in the vault).

```text
You are working through work items, starting with one and continuing through the next
unblocked items in your lane. The project vault is at {{VAULT}}. It is an Obsidian knowledge
base with strict rules; work items, plans and decisions live there.

Start:
1. Read {{VAULT}}/AGENTS.md and follow it. If you started outside the vault, its hooks do not
   run: run `node {{VAULT}}/scripts/vault.mjs orient` now and lint yourself before finishing.
2. Read your charter {{VAULT}}/08-Agents/Roster/{{ROLE}}.md (eng-* roles without one: eng-core.md).
3. Read the "Autonomy" section of {{VAULT}}/08-Agents/Playbooks/Pick up a work item.md. It
   decides when you ask me and when you decide alone. Follow it exactly.
4. Start with {{VAULT}}/07-Planning/Work-Items/{{START}}.md.

For each item:
- Check its blocked_by items are done. Claim it (assignee agent:{{ROLE}}, status in-progress,
  bump updated, dated log line).
- Read what it links. If the code repo has an AGENTS.md, read it; it wins on repo conventions.
- Meet the acceptance criteria and write the tests it names. Obey its "Do not" list.
- One branch agent/{{ROLE}}/<topic> and one PR per item; commit messages name the item ID.
- Merge on green CI unless the item is on the escalate list; then set it done, tick its
  criteria, and add a log line with branch, PR and any decisions you made alone.
- Go straight on to the next unblocked item in your lane. Do not wait for me.

Stop the whole session only when nothing in your lane is unblocked, or every remaining item
waits on me. Then:
- Create a session log:
  `VAULT_AGENT_ROLE={{ROLE}} node {{VAULT}}/scripts/vault.mjs new session-log "<short topic>"`
- Run `node {{VAULT}}/scripts/vault.mjs lint --changed` and fix errors in notes you touched.
- Give me one summary: merged, waiting on me (and why), decisions you made alone, and all
  questions at once, each with options and your recommendation.
```

## Remote sessions
When the vault is a git repo on GitHub (or similar), local and cloud agents share it through the remote:
- **Before starting:** `git pull --rebase` in the vault and in the code repo.
- **Cloud session setup:**
  - check out both the code repo and the vault in the session. Find each with `git rev-parse --show-toplevel` and use the vault's path as `{{VAULT}}`;
  - the vault's hooks don't run when the session starts in the code repo, so run `orient` at the start and `lint --changed` before every vault commit;
  - set `VAULT_AGENT_ROLE` in the environment.
- **Vault edits:** commit on a branch `agent/<role>/<topic>` and open a PR; the vault-lint CI must pass. Merge it yourself on green unless a note you changed is on the escalate list. Keep vault PRs small and merge them quickly, since several agents edit work items.
- **Local sessions:** commit and push vault changes before stopping. An unpushed edit is invisible to cloud agents and will conflict later.
- **No secrets in the cloud environment.** Tests that need real keys are left to a local session and logged on the item.

### Handoffs between agents
Agents in separate sessions pass work through the vault, never through chat.
- **Sending:** when your change needs work in another lane (a new endpoint the app must call, a changed response), create a handoff with `node {{VAULT}}/scripts/vault.mjs new handoff "<topic>"`, set `from_role`, `to_role` and `work_item`, and fill "What is needed" with the change, the PR and the acceptance test. If an item in the other lane can't proceed without it, set that item's `blocked_by` to the handoff. Push it straight away.
- **Receiving:** at the start of a session and after every item, pull the vault and look for handoffs with `status: open` and `to_role` set to your role. Set one `accepted` when you start it and `done` when its PR merges, with a log line. Handoffs come before new backlog items.
- **Waiting:** an item whose dependency is still in human review stays `blocked`. Don't build against an unmerged branch.

## Notes
- This playbook comes from running several parallel agents against one vault. Expect to adjust the lane table and the escalate list as you go; log each change here with a date.
