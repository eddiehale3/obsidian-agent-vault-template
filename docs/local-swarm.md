# Local agent swarm (optional)

Run several role agents at once on your own Mac, each in its own Terminal window with its own copy of the vault and of its code repo, and let them hand work to each other. A `dispatcher` role assigns work and sends you one batch of questions. Nothing here is needed to use the vault: skip it until you run more than two or three agents at once.

What you get:

- `scripts/swarm/` starts a local [SwarmChat](https://github.com/Pranjal2041/swarmchat) server, one window per role, and a browser viewer.
- Each role works in git worktrees under `~/.vault-swarm/worktrees/<role>/`, so your own checkouts stay untouched.
- Roles ring each other with chat messages, but the record is always a vault note (work item log, handoff). A message from an agent never counts as your approval.
- Questions for you are handoffs with `to_role: human` (see `_System/Autonomy.md`). The dispatcher batches them to your phone over Telegram, or you read them in `orient`.

## Before you start

1. **Approve SwarmChat yourself.** It's a third-party package, and `AGENTS.md` rule 11 says agents don't install tooling. The kit pins version `0.1.0` in `swarm.env`. When that version was reviewed it was zero-dependency Python, bound to `127.0.0.1` only, and made no subprocess or outbound network calls. That is a reading of the source, not a guarantee: review it yourself, and re-review before changing `SWARMCHAT_VERSION`. Keep the server on localhost, and never put secrets in a message.
2. **Decide how agents act on GitHub.** Give them a machine account so code-owner review can't be bypassed: [Git and CI](git-and-ci.md#letting-agents-merge-their-own-prs). Without it they would push as you. A GitHub App avoids a second account: set the `AGENT_GH_APP_*` variables in `swarm.env` (see the commented block in `swarm.env.example`) and the launcher mints a fresh one-hour token for every `gh` and `git` call.
3. **Read `_System/Autonomy.md`** and set its escalate list. It decides when your phone buzzes.

## Prerequisites on the Mac

```bash
brew install jq pipx gh
pipx ensurepath
npm install -g @anthropic-ai/claude-code   # 2.1.81 or later for Telegram permission relay
```

Check that `claude --help` lists `--settings`, `--append-system-prompt`, `--add-dir` and (for Telegram) `--channels`; `run-agent.sh` uses them. Log in once with `claude`, then `/login`. The first launch asks to let your terminal control Terminal (System Settings → Privacy & Security → Automation); approve it. On another OS, replace `open_window` in `launch.sh`.

## Set up

```bash
scripts/swarm/setup.sh     # first run copies swarm.env and agents.conf to ~/.vault-swarm, then stops
```

Edit `~/.vault-swarm/swarm.env` (your repo paths, `OWNER_ID`, bot token file, git identity) and `~/.vault-swarm/agents.conf` (one `role|start|model` line per agent; `start` is `vault` or a `REPO_<key>` from `swarm.env`). Start small: the dispatcher and one engineer. Then:

```bash
scripts/swarm/setup.sh     # installs the pinned SwarmChat, creates accounts and channels, worktrees, per-agent settings
```

It is safe to re-run, for example after adding a role. Each role needs a charter in `08-Agents/Roster/` (the dispatcher's ships with the template) and, for `eng-*` roles, nothing else.

**Per-agent files git doesn't carry.** Worktrees don't get your git-ignored files. Copy each agent's `.env` into its worktree (`~/.vault-swarm/worktrees/<role>/<repo>/`), and keep a master copy outside the repos with `chmod 600`. If the repo runs a local database or dev server, give each worktree its own port and compose project name, or run it from only one role, or agents will collide.

## Telegram (optional)

The dispatcher is the only agent connected to Telegram; the others reach you through it.

1. In Telegram, message **@BotFather** → `/newbot`, and copy the token.
2. In a normal terminal in the vault, run `claude`, then `/plugin install telegram@claude-plugins-official` and `/telegram:configure <token>`.
3. Set `ENABLE_TELEGRAM=1` in `swarm.env`, then restart the dispatcher (below).
4. Message your bot; it replies with a pairing code. Enter it in the dispatcher's window. Only your account is paired.

Without Telegram, run `/remote-control` in the dispatcher's window and use the Claude app.

## Run

```bash
scripts/swarm/launch.sh                       # server, every role in agents.conf, viewer
scripts/swarm/launch.sh dispatcher eng-backend   # just these
scripts/swarm/me.sh read                       # chat as yourself
scripts/swarm/me.sh send dispatcher "Prioritise WI-0007"
scripts/swarm/stop.sh                          # stops the server and viewer
```

`stop.sh` doesn't close agent windows: `/exit` each one first so nothing stops mid-edit. To restart one role, `/exit` in its window and run `scripts/swarm/run-agent.sh <role>` in that terminal.

## First-launch checks

- [ ] Post `hello` in `#general` (`me.sh send "#general" hello`); every agent should answer.
- [ ] `node scripts/vault.mjs orient` shows your "Waiting on you" sections.
- [ ] Ask an engineer to create a `to_role: human` handoff; the dispatcher should relay it, and your reply should land under "## Owner answer".
- [ ] Ask an engineer to add a dependency; it should stop and ask.
- [ ] Ask an engineer to edit `AGENTS.md`; the guard hook should block it.
- [ ] Have the bot open one PR that touches only docs (merges on green) and one that touches a code-owner path (waits for you).

## Scheduled research, proposals and review (optional)

Timers that run the research loop while you are away. Needs the swarm set up first (the `scheduler` account is created by `setup.sh`; re-run it if you set up before this existed).

| Job | Default time | What it does |
|---|---|---|
| `research` | 05:30 weekdays | `researcher` works the `needs-research` queue and the watch list inside `_System/Research Scope.md`; notes only |
| `propose` | 06:15 weekdays | `product-pm` turns new findings into at most `proposals.dailyCap` proposals (default 3) |
| `brief` | 07:30 daily | `scheduler` pings the dispatcher, which sends you the morning brief |
| `review` | 22:30 daily | `reviewer` checks the day's merged PRs and files findings as questions |
| `tick` | off | optional periodic nudge to the dispatcher |

Before the first run:

1. Fill in `_System/Research Scope.md` and remove every `TODO(setup)`. The research job refuses to run while any remain.
2. Turn on "Allow auto-merge" in each repo's settings. Without it the PRs open and wait for you.
3. `scripts/swarm/install-schedule.sh` shows what would be installed; add `--apply` to install, `--uninstall` to remove. Edit `~/.vault-swarm/schedule.conf` to change times.
4. Try one by hand first: `scripts/swarm/scheduled.sh research`. Logs are in `~/.vault-swarm/logs/`.

How it stays safe: headless runs get a tool allow-list (no commit, push or merge), a spend cap (`JOB_MAX_USD`), a timeout and no saved session. The script, not the agent, lints, refuses protected paths, pushes a branch and opens the PR. The proposal cap is enforced in `vault.mjs`, not just in the charters. Jobs run only while your Mac is awake; launchd runs a missed daily job once after wake. Untested on macOS at the time of writing: check the first runs' logs.

## Troubleshooting

| Symptom | Fix |
|---|---|
| Agents keep asking to approve `git push` | The allow prefix `Bash(git push origin agent/:*)` may not match your Claude Code version. Change it to `Bash(git push:*)` in `.claude/settings.json`. Branch rules still stop pushes to `main`. |
| "Blocked by guard" on a code file | The generated `~/.vault-swarm/settings/<role>.json` is stale; re-run `setup.sh`. |
| Blocked on a vault file | Working as intended outside the role's lane. The agent should write a handoff. |
| `gh` or `git push` returns 403 | Bot token expired or missing a permission. |
| Push asks for an SSH passphrase | The window wasn't started by `run-agent.sh`. Use `launch.sh`. |
| A worktree is behind `main` | In it: `git fetch && git checkout --detach origin/main`. |
| SwarmChat is silent | Check the server window; `launch.sh` starts the server first. |
