# Working with agents

The vault is built for AI coding agents as much as for people. This guide covers Claude Code (fully wired up), other agents, using the vault from a code repo, cloud sessions, and how parallel agents coordinate.

## What every agent reads

`AGENTS.md` at the vault root is the contract: where things live, the hard rules, the frontmatter, how to create notes, how to work alongside other agents, the end-of-session checklist, and your high-risk areas. Most coding agents read `AGENTS.md` automatically. Claude Code reads `CLAUDE.md`, which imports it with `@AGENTS.md` and adds Claude-specific notes.

Keep `AGENTS.md` short, because it's loaded every session. Detail belongs in `_System/` for agents to read on demand.

## Claude Code

### Launch with a role

```bash
cd ~/dev/my-vault
VAULT_AGENT_ROLE=librarian claude
```

The role sets the write scope and the `author` of new notes (see [Concepts](concepts.md#roles-and-write-scopes)). Without a role the session is a general assistant: it can write anywhere except protected paths, and its notes are `author: human`. For agent work, always set a role.

### Hooks (`.claude/settings.json`)

| Hook | Runs | Effect |
|---|---|---|
| SessionStart | `vault.mjs orient --brief` | The agent starts with the briefing: in progress, blocked, ready, incidents, handoffs, review queue |
| PreToolUse on `Write`, `Edit`, `MultiEdit`, `NotebookEdit` | `vault.mjs guard` | Blocks protected paths and writes outside the role's scope, and explains why |
| PostToolUse on `Write`, `Edit`, `MultiEdit` | `vault.mjs lint --hook` | Lints the saved note and hands errors straight back, so the agent fixes them before moving on |

The same file sets **permissions**:
- **allowed without asking:** the vault CLI, the tests, and read-mostly git (`status`, `diff`, `log`, `add`, `commit`, `pull --rebase`, `switch`, `branch`);
- **denied:** force pushes, `reset --hard`, `git clean`, `rm -rf`, reading `.env` files, and editing `.claude/settings*.json`.

Edit them to taste. They are protected paths, so only you can.

### Skills (`.claude/skills/`)

Claude loads a skill when the task matches its description, or you can call one by name (`/vault-new-adr`).

| Skill | Use it to |
|---|---|
| `vault-new-adr` | Propose an ADR: check for an existing decision, gather context, create, write options and consequences honestly, leave it `proposed` |
| `vault-plan-feature` | Write a plan before coding, break it into work items, stop at `in-review` (and wait for approval on high-risk changes) |
| `vault-log-incident` | Record an incident and blameless postmortem; escalate first when the facts suggest a data exposure or leaked credentials |
| `vault-session-wrapup` | End a session cleanly: lint, update work items, session log, handoffs, learnings |
| `vault-triage-inbox` | File each `00-Inbox` item as a typed note, merge it, flag it for a decision, or archive it |
| `vault-weekly-review` | Write the weekly note: shipped work, decisions, risks, what's waiting for a human |

### Subagents (`.claude/agents/`)

| Subagent | Tools | Use it for |
|---|---|---|
| `vault-librarian` | read and write | Bulk hygiene: triage, link repair, archiving, frontmatter fixes, stale sweeps |
| `vault-reviewer` | read-only | Pre-reviewing agent notes before you accept them: schema, citations, contradictions, privacy, decision quality. Reports, never edits |
| `incident-scribe` | read and write | Writing an incident note from the facts you give it, in UTC, blameless, redacted |

They run on Sonnet by default (`model:` in each file). Delegating bulk work to them keeps the main session's context small.

### Recommended skill pack

[`kepano/obsidian-skills`](https://github.com/kepano/obsidian-skills) teaches agents Obsidian Flavored Markdown, Bases, JSON Canvas and the Obsidian CLI. Install it once, as a human:

```
/plugin marketplace add kepano/obsidian-skills
/plugin install obsidian@obsidian-skills
```

Review any skill pack before installing it and pin a commit you've read. Agents must not install tools themselves (`AGENTS.md` rule 11).

## Other agents (Codex, Cursor, Aider, Gemini CLI...)

Everything except the hooks works the same:

- They read `AGENTS.md`. If yours reads a different file (for example `GEMINI.md` or `.cursor/rules`), make that file a one-line pointer to `AGENTS.md` rather than a copy.
- Set `VAULT_AGENT_ROLE` in the environment so `new` records the right author.
- **Without hooks, nothing blocks out-of-scope writes and nothing lints on save.** Tell the agent to run `node scripts/vault.mjs orient` at the start and `lint --changed` before finishing (`AGENTS.md` already says so). Rely on CI to catch the rest: lint errors, and agent branches touching protected paths.
- If your agent supports pre-write hooks, wire them to `node scripts/vault.mjs guard`. It reads Claude Code's JSON shape (`{"tool_input": {"file_path": "..."}, "cwd": "..."}`) on stdin and exits `2` to block.

## Pointing a code repo at the vault

Most work starts in a code repo. Give the agent the vault as a second directory:

```bash
cd ~/dev/my-app-api
VAULT_AGENT_ROLE=eng-backend claude --add-dir ../my-vault
```

And add a pointer to that repo's `CLAUDE.md` or `AGENTS.md`:

```markdown
## Project knowledge
Decisions, plans, incidents, domain notes and work items live in the vault at `../my-vault`.
- Start with `node ../my-vault/scripts/vault.mjs orient`.
- Before changing a high-risk area (vault `AGENTS.md`, section 8): read the relevant ADRs in `02-Engineering/ADRs/`.
- Claim a work item in `07-Planning/Work-Items/` before you build; write a session log when done.
- Vault rules: `../my-vault/AGENTS.md`.
```

**Caveat:** Claude Code uses the settings of the directory it started in, so when it starts in a code repo **the vault's hooks don't run** for vault writes. Either do vault-heavy work from a session started in the vault, or copy the vault's three hook entries into the code repo's `.claude/settings.json` with the vault path in place of `$CLAUDE_PROJECT_DIR`:

```json
{ "type": "command", "command": "node \"$CLAUDE_PROJECT_DIR/../my-vault/scripts/vault.mjs\" guard" }
```

The guard only acts on paths inside the vault, but it blocks anything outside it, so a session in the code repo would also have its code edits blocked. Copy the PostToolUse lint hook freely; copy the guard only if that session should write nothing but vault notes.

## Working through work items

`08-Agents/Playbooks/Pick up a work item.md` has:

- **the lane table:** which repo and role handles which items;
- **Autonomy:** a pointer to `_System/Autonomy.md`, the vault-wide rules for what an agent decides alone and what it escalates (secrets, third-party consoles, high-risk areas, hard-to-undo actions, real decisions). Questions for you go in handoffs with `to_role: human`, and `orient` lists them under "Waiting on you";
- **merging rules:** agents merge their own PRs on green CI, except for escalated items;
- **a prompt template** that has an agent claim an item, build it, merge it and move on to the next unblocked item, then finish with a session log and one batched list of questions.

Fill in the lane table and adjust the escalate list in `_System/Autonomy.md` before your first long session.

## Cloud and remote sessions

Agents running in the cloud (Claude Code on the web, CI runners, other hosted agents) share the vault through its git remote:

- Check out **both** the code repo and the vault in the session. Find each with `git rev-parse --show-toplevel`.
- Hooks don't run when the session starts in the code repo, so the agent runs `orient` first and `lint --changed` before each vault commit.
- Vault edits go on a branch `agent/<role>/<topic>` with a PR. CI must pass. Keep PRs small and merge quickly, because work items are edited by several agents.
- Always `git pull --rebase` before starting and before pushing.
- **No secrets in cloud environments.** Work that needs real keys is left for a local session and logged on the item.

Details: the "Remote sessions" section of the playbook, and [Git and CI](git-and-ci.md).

## Parallel agents

The rules that keep several agents from colliding:

1. **Disjoint ownership:** each role owns different notes and different code.
2. **One assignee per work item:** the claim is the lock. In branch mode, commit and push the claim first; if the push is rejected, pull and re-check.
3. **Append-only shared surfaces:** logs, handoffs, timelines.
4. **Re-read before editing:** if `updated` changed since you read a note, merge, don't overwrite.
5. **Handoffs, not chat:** work for another lane goes into a `handoff` note with an acceptance test. The receiver checks for open handoffs at the start of a session and after every item.

Full detail, including the two working modes (one shared working copy vs. a branch per agent) and conflict recovery: `_System/Multi-Agent Protocol.md`.

## Unattended and scheduled agents

Good candidates are daily inbox triage, the Friday weekly review, and stale-claim sweeps. Run them on a branch and review the PR. Example prompt:

> Role: `librarian`. Run `node scripts/vault.mjs orient`, then follow the `vault-triage-inbox` skill. Create a branch `agent/librarian/inbox-<date>`, commit with `vault(librarian): ...`, and open a PR. Do not modify protected paths.
