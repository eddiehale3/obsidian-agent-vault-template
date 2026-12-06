# Agent Setup

Practical setup for running agents against this vault. Rules for agents are in `AGENTS.md`; coordination in [[Multi-Agent Protocol]].

## 1. Where the vault lives

Keep the vault in its **own git repo**, separate from the code repos: it contains business material (marketing, finance, legal) that should not ride along with code access, and its history is a different rhythm. Suggested layout:

```
~/dev/
  my-app/                  # code repo
  my-app-api/              # another code repo
  my-vault/                # this vault (open in Obsidian)
```

Use a **private** remote. Never commit secrets or personal data.

## 2. Launching an agent

```bash
cd ~/dev/my-vault
VAULT_AGENT_ROLE=product-pm claude                # works on the vault itself

cd ~/dev/my-app-api
VAULT_AGENT_ROLE=eng-backend claude --add-dir ../my-vault   # code work that also reads/writes the vault
```

`VAULT_AGENT_ROLE` selects the write scope (guard hook) and fills `author` on new notes. Without it the session is a general assistant, still blocked from protected paths.

### Pointer for each code repo's CLAUDE.md / AGENTS.md

```markdown
## Project knowledge
Decisions, plans, incidents, domain notes and work items live in the vault at `../my-vault`.
- Start with `node ../my-vault/scripts/vault.mjs orient`.
- Before changing a high-risk area (vault `AGENTS.md`, section 8): read the relevant ADRs in `02-Engineering/ADRs/`.
- Claim a work item in `07-Planning/Work-Items/` before you build; write a session log when done.
- Vault rules: `../my-vault/AGENTS.md`.
```

Note: the guard hook is defined in the vault's `.claude/settings.json`. When Claude runs from a code repo it uses that repo's settings, so vault writes from there are not hook-guarded. Prefer doing vault writes from a session started in the vault, or copy the two hook entries into the code repo's settings.

## 3. Skills and plugins to install (human, once)

| What | Why | How |
|---|---|---|
| `kepano/obsidian-skills` | Teaches agents Obsidian Flavored Markdown, Bases, JSON Canvas, the Obsidian CLI and web-page extraction (`defuddle`) | In Claude Code: `/plugin marketplace add kepano/obsidian-skills` then `/plugin install obsidian@obsidian-skills`; or `npx skills add kepano/obsidian-skills` |
| This vault's own skills | Standard workflows | Already in `.claude/skills/` |

Review a skill pack before installing (they are instructions, but they steer agents with file access) and pin to a commit you reviewed.

## 4. Reaching Obsidian features from agents

| Option | Needs | Good for | Notes |
|---|---|---|---|
| Plain files | Nothing | Everything in `AGENTS.md` | Default and most robust; works in cloud sessions and CI |
| Obsidian CLI | Obsidian 1.12+, app running, CLI enabled (Settings → General → Command line interface) | Link-safe rename/move, backlinks, unresolved links, daily-note append, property edits, searching with Obsidian's index | Run `obsidian help` for the current command list; it controls the running app |
| Obsidian Headless (open beta) | Obsidian Sync subscription | Syncing a vault to a server without the desktop app | It syncs/publishes; it does not query Bases or the link index |
| MCP servers for Obsidian | A community server (several exist) | Rarely needed here | Optional; treat as third-party code with vault access; prefer read-only configuration; pin versions |

If you run agents on a server with no Obsidian app, use plain files + `scripts/vault.mjs` and pull/push via git.

## 5. Git conventions

- Commit messages: `vault(<role>): <summary>` for agents, `vault(human): <summary>` for you (Obsidian Git can template this).
- Mode B branches: `agent/<role>/<topic>`; PR into `main`; CI (`.github/workflows/vault-lint.yml`) must pass.
- Never force-push `main`. Agents do not rewrite history (denied in `.claude/settings.json`).

## 6. Scheduled / unattended agents

Good candidates: weekly review (skill `vault-weekly-review`, Fridays), inbox triage (`vault-triage-inbox`, daily), stale-note sweep (librarian), competitor refresh (product-pm). Run them in Mode B so you merge what they produce. Prompt template:

> Role: `librarian`. Run `node scripts/vault.mjs orient`, then follow the `vault-triage-inbox` skill. Create a branch `agent/librarian/inbox-<date>`, commit your changes with `vault(librarian): ...`, and open a PR. Do not modify protected paths.

## 7. Cost and context hygiene

- `AGENTS.md` is loaded every session: keep it short. Put detail in `_System/` and let agents read it on demand.
- `orient --brief` (SessionStart) is deliberately small. Agents should `Grep` by `type:` instead of reading folders wholesale.
- Delegate bulk triage or review to the subagents in `.claude/agents/` so the main context stays focused.

## 8. Several agents at once (local swarm)

Optional: `scripts/swarm/` starts a Terminal window per role, each with its own worktrees, plus a `dispatcher` that hands out work and batches your questions. Guide: [docs/local-swarm.md](../docs/local-swarm.md). Rules: [[Autonomy]].

## 9. Onboarding a new agent role

See "Adding a role" in [[Multi-Agent Protocol]].
