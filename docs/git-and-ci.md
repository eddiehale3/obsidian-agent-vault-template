# Git and CI

## Two working modes

| | Mode A: one working copy | Mode B: a branch per agent |
|---|---|---|
| Setup | One clone; Obsidian and local agents all use it | Each agent session has its own worktree or clone on `agent/<role>/<topic>` |
| You see changes | Live, as agents write | When you open the branch or merge the PR |
| Collisions handled by | Write scopes, claims, re-read before edit | Git merge, plus CI on the PR |
| Best for | Solo, a few local sessions | Parallel, unattended or cloud agents |

Start with Mode A. Move an agent to Mode B once it runs unattended, remotely, or alongside two or more others:

```bash
git worktree add ../vault-eng-backend -b agent/eng-backend/sign-up
```

## Commit messages

- Agents: `vault(<role>): <summary>`, for example `vault(librarian): triage inbox 2026-11-28`.
- You: `vault(human): <summary>`. The Obsidian Git plugin can template this.

## The CI workflow (`.github/workflows/vault-lint.yml`)

Runs on every pull request and on pushes to `main`:

1. **Unit tests:** `node --test scripts/vault.test.mjs`, which includes "the real vault lints clean".
2. **Lint vault:** `node scripts/vault.mjs lint`, with errors annotated on the PR diff.
3. **Agent branches must not change protected paths:** for PRs from branches starting `agent/`, it fails when the diff touches `.obsidian/`, `.claude/`, `.github/`, `scripts/`, `docs/`, `_System/` (except `Attachments/`), `AGENTS.md`, `CLAUDE.md`, `README.md`, `06-Business/{Legal,Finance,People}/` or `01-Product/Vision/`.

If you change `protected` in the config, change that step's regex too.

The workflow needs no secrets, and its permissions are read-only (`contents: read`).

## Branch protection

To let agents merge their own vault PRs safely, make CI required on `main`. In GitHub: **Settings → Branches → Add rule** (or **Rulesets**) for `main`, then:
- require a pull request before merging;
- require the status check `lint`;
- block force pushes.

On private repos this needs a paid GitHub plan. Without it, keep merging agent PRs yourself.

## Pull request template

`.github/pull_request_template.md` asks for:
- what changed;
- what the reviewer must decide;
- a checklist: lint clean, IDs from the script, agent notes `reviewed: false`, claims cited, no secrets or personal data, protected paths untouched, a session log.

## Conflicts

| Conflict | Resolve by |
|---|---|
| Append-only sections (logs, timelines) | Keep both sides' entries, in date order |
| Frontmatter | Take the later `updated` and the more advanced `status`, then lint |
| Two branches created the same ID (`ADR-0008`) | CI reports "duplicate ID". The later branch renames its note to the next free ID (`next-id adr`), fixes links to it, and lints |
| Two agents claimed one work item | The later claimant stops and writes a handoff; the earlier claim stands |

Always `git pull --rebase` before starting work and before pushing. Agents are denied `push --force` and `reset --hard` in `.claude/settings.json`.

## What git ignores

`.gitignore` excludes per-machine Obsidian state (workspace, plugins, themes, cache, graph), `.trash/`, `.env*`, `.claude/settings.local.json`, `.claude/worktrees/`, `node_modules/`, and OS junk. `.gitattributes` forces LF line endings for text files.

Plugins aren't committed: each clone installs them. `.obsidian/community-plugins.json` (the list of enabled plugin IDs) is committed, so everyone sees the same list.
