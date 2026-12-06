---
type: doc
status: active
created: 2026-12-06
updated: 2026-12-06
author: human
reviewed: true
reviewed_by: human
tags: [playbook]
related: ["[[Autonomy]]", "[[Multi-Agent Protocol]]", "[[Research Scope]]", "[[researcher]]", "[[reviewer]]", "[[product-pm]]", "[[dispatcher]]"]
audience: humans setting up scheduled agents, and the agents
---

## Summary
The daily loop that turns outside information into work you approve in a minute: research, rank, at most a few proposals, your one-word answers, then plans and work items that agents run alone, and a nightly review. Each step is a role and each output is a vault note, so nothing depends on a chat message.

## The loop

| When | Job (role) | Input | Output |
|---|---|---|---|
| Early morning | `research` ([[researcher]]) | [[Research Scope]]: notes tagged `needs-research` first, then due watch-list items | `research` notes with citations, confidence and the note they affect. Nothing if nothing qualifies |
| After research | `propose` ([[product-pm]]) | New research notes, the reviewer's findings, open plans | At most the budget of proposals: one decision each, options and a recommendation. Leftovers go in one inbox note |
| Morning | `brief` ([[dispatcher]]) | The vault and the merged PRs | One message: what merged, reviewer findings, pending proposals in order, what blocks on you |
| Any time | You | The brief | One-word answers (`1B`). The dispatcher records each in its handoff |
| After your answer | product-pm and the engineers | An approved proposal | A plan, work items, PRs. Agents decide alone ([[Autonomy]]) |
| Night | `review` ([[reviewer]]) | PRs merged in the last 24 hours | Findings as handoffs, at most one per PR |

## Proposals
- **Cap.** `proposals.dailyCap` in the config (3) limits new proposals per day and unanswered ones at once. `node scripts/vault.mjs budget` shows it, and creating one when it is full fails. A proposal with `urgency: high` is outside the cap. Findings from the reviewer are questions, not proposals.
- **One decision each**, answerable in a word. A proposal that needs more is split.
- **Format.** Context (the finding and its links), What is needed (the options, the recommendation, what happens on each answer), Risks and traps.
- **Tuning.** If you approve nearly everything, raise the cap. If you skip most, lower it or narrow [[Research Scope]].

## Pull, not push
Research starts from what the vault already wants to know: tag a work item, plan, spec or roadmap note `needs-research` and write the question in it. A note counts as answered when a research note lists it in `related`; product-pm then removes the tag. The watch list in [[Research Scope]] is the one exception, and it is short on purpose.

## Running it
Jobs run headless from the local scheduler (`scripts/swarm/install-schedule.sh`), each in its own worktree with a spend cap and a timeout, and publish their notes by PR with auto-merge once lint and checks pass. They write notes only: no code, no merges of anything else. Setup and schedule: `docs/local-swarm.md` or `scripts/swarm/README.md`.

## Stopping it
`scripts/swarm/install-schedule.sh --uninstall`. Or empty out [[Research Scope]]: the research job refuses to run while it has `TODO(setup)` markers.
