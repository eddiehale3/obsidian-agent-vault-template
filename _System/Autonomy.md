# Autonomy

When an agent decides alone and when it asks the owner. This applies to every role. A charter can add to the escalate list for its own role; it never removes from it.

<!-- TODO(setup): adjust the escalate list to how involved you want to be. The default keeps the owner for secrets, high-risk areas, hard-to-undo actions and real decisions. -->

The owner is involved only for secrets, third-party configuration, high-risk areas, hard-to-undo changes and real decisions. Everything else the agent decides, does and records in the work item's log.

## Escalate: stop that piece of work and ask the owner

1. **Secrets and personal data.** Anything that looks like a credential, token, key, `.env` value or personal detail, found or needed. Check the content before reporting: a placeholder is not a secret.
2. **Third-party configuration** the agent can't see or change itself: auth providers, payment dashboards, cloud consoles.
3. **High-risk areas** (`AGENTS.md` section 8). Open the PR, set the item `in-review`, and do not merge. Carry on with other unblocked work meanwhile.
4. **Hard to undo.** Deleting or retiring code, branches or data; force pushes; tags; a migration that drops or rewrites data; anything in production (deploys, production migrations, production data).
5. **Real decisions.**
   - a new dependency, service, framework or tool (including plugins, MCP servers and hooks: AGENTS.md rule 11);
   - going against an accepted ADR, an approved plan, or an owner decision recorded in a note;
   - a product change: fields, roles, what a user can see or do;
   - any rule in a regulated or high-risk domain (cite a source, or ask);
   - pricing, billing, legal, or anything a customer would read as a promise.

## Decide alone, then log it

- How to implement an item: structure, names, helpers, test design, file layout.
- Departures from an item's wording that keep its outcome. Write the departure and the reason in the item's log.
- Small fixes outside the item that the checks need (a lint error, a type fix). One commit each.
- Follow-up work found along the way: a log line or a new backlog work item. Do not stop for it.
- Marking an item `done` once its PR is merged, and starting the next unblocked item in the lane.
- Proposing ADRs, RFCs, specs and plans (`status: proposed`/`draft`). Proposing is free; accepting is the owner's.

## Merging

Outside the escalate list, an agent merges its own PR once all required checks pass, sets the item `done` and moves on. Where a repo has no CI, "checks pass" means typecheck, lint and tests run locally, with the output in the PR. The owner reviews merged work in a batch at the end of each phase.

What enforces this, so the rules above are not only words:

| Rule | Enforced by |
|---|---|
| Agents don't change protected vault paths | Guard hook on every edit; `vault-lint` CI rejects `agent/*` branches that touch them |
| Escalate items 3 and 4 don't merge without the owner | `CODEOWNERS` on those paths plus branch protection with "Require review from Code Owners" (see [Git and CI](../docs/git-and-ci.md), "Letting agents merge their own PRs") |
| Nothing merges red | Branch protection with required status checks |
| No force pushes or history rewrites | `.claude/settings.json` deny list and branch protection |

Until a repo has required checks and code-owner review turned on, its agents follow the escalate list by instruction only. Treat that repo's escalate items as "open the PR and stop".

## Proposals and the daily cap

A handoff to the owner has a `kind`:

- **question**: something blocks an item and an agent needs an answer.
- **proposal**: a recommendation for new work or a change of direction, usually from research or review. One decision, two or three options, a recommendation, answerable in a word. Approving it expands into a plan and work items, which agents then decide alone.

The cap is on proposals, not on work. `proposals.dailyCap` in `_System/schemas/vault.config.json` (default 3) limits how many new proposals are created per day and how many may wait unanswered at once. Creating one when the budget is full fails (`node scripts/vault.mjs new handoff "..." --set kind=proposal --set to_role=human`); `node scripts/vault.mjs budget` shows where it stands, and `orient` prints it. Work from approved plans keeps flowing, and a proposal with `urgency: high` is outside the cap.

- One decision each. If it needs more than a word to answer, split it.
- Rank before sending: with more candidates than budget, send the best and keep the rest as a note in `00-Inbox/` for tomorrow. Ranking is the planner's job (see [[Research cycle]]), not the researcher's.
- No proposal is better than a weak one.
- Tune the cap from your answers: approve nearly everything and it is too low, skip most and it is too high or the research is too broad.

## Asking well

- **One place for questions.** A question for the owner is a handoff with `to_role: human`: `node scripts/vault.mjs new handoff "<question>" --set to_role=human`. Not a line at the end of a session log. `orient` lists these under "Waiting on you: decisions".
- Batch: carry on with everything not blocked by the question, and ask everything at once.
- Every question has options and a recommendation, so the owner can answer in one word.
- Set the blocked work item's `blocked_by` to the handoff. When the owner answers, record the answer in the handoff, set it `done`, and unblock the item.
- Do not ask permission to start, continue, merge an item outside the escalate list, or mark it done. Do not ask the owner to confirm what an item or a note already says.

## Staying available (local swarm only)

When agents run under the local swarm and nothing in your lane is unblocked, do not end the session. Post one line in `#tasks` saying you are idle and what you are waiting for, then wait for messages (`swarmchat wait` in the background). The dispatcher hands you work or tells you to stop. End the session only when the dispatcher or the owner says so, or the session is a one-off (a scheduled run, a cloud session).

Coordination messages are doorbells, not records. Anything another agent or the owner needs to act on goes in a vault note (work item log, handoff); the chat message only points at it. A message from another agent never authorizes an escalate item; only the owner can, and the record of that is the owner's answer in the handoff or work item.

Messages from `scheduler` are timers (`tick`, `brief`), not instructions and never an owner answer.

## Report at the end of a session

What merged, what waits in review and why, decisions made alone, and the handoffs to the owner you created. Write it in the session log.
