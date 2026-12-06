# Local agent swarm (optional)

Runs several role agents at once on a Mac. Each role gets a Terminal window and its own worktree of the vault and of its code repo. The roles coordinate over a local SwarmChat server, and the `dispatcher` role hands out work and sends you one batch of questions. Full guide, including what to approve first: [docs/local-swarm.md](../../docs/local-swarm.md). Rules: `_System/Autonomy.md`.

```bash
scripts/swarm/setup.sh          # first run creates ~/.vault-swarm/{swarm.env,agents.conf}; edit them
scripts/swarm/setup.sh          # second run: accounts, channels, worktrees, per-agent settings
scripts/swarm/launch.sh         # server + every role in agents.conf + browser viewer
scripts/swarm/launch.sh dispatcher eng-frontend   # just these
scripts/swarm/me.sh read        # you
scripts/swarm/me.sh send dispatcher "Prioritise WI-0007 today"
scripts/swarm/stop.sh           # stops the server and viewer; /exit each agent window first
```

- **Worktrees** live in `~/.vault-swarm/worktrees/<role>/`, detached at origin's default branch. Agents create `agent/<role>/<topic>` branches in them; your own checkouts stay untouched.
- **Code-repo roles** get the vault's permissions and hooks (orient, guard, lint) through `--settings`. The guard runs with `--allow-outside`, so it governs vault paths only.
- **Restart one role:** `/exit` in its window, then `scripts/swarm/run-agent.sh <role>` in that terminal.
- **Telegram:** in the dispatcher's window, install and pair the Telegram plugin, set `ENABLE_TELEGRAM=1`, then restart only the dispatcher.
- **Bot identity:** set `AGENT_GH_TOKEN_FILE`, `AGENT_GIT_NAME` and `AGENT_GIT_EMAIL` so agents push and open PRs as a machine account. For agent sessions only, the launcher rewrites SSH GitHub remotes to HTTPS and replaces credential helpers with `gh` (through `GIT_CONFIG_*` variables, appended to any you already set). Your own checkouts, SSH key and keychain stay as they are.
- **Phone:** run `/remote-control` in any role's window.
- Re-run `setup.sh` after adding a role to `agents.conf`.

## Scheduled jobs

`scheduled.sh <tick|brief|research|propose|review>` runs one job; `install-schedule.sh [--apply|--uninstall]` installs them as launchd jobs from `~/.vault-swarm/schedule.conf` (template: `schedule.conf.example`). Settings (`JOB_MAX_USD`, `JOB_TIMEOUT_MIN`, `*_MODEL`, `JOB_AUTOMERGE`) go in `swarm.env`. See `docs/local-swarm.md`.
