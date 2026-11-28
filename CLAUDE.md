@AGENTS.md

## Claude Code specifics

- **Role:** launch with `VAULT_AGENT_ROLE=<role> claude` (for example `VAULT_AGENT_ROLE=eng-frontend claude`). The PreToolUse guard uses it to limit where you can write. Without it you act as a general assistant, still blocked from protected paths.
- **Hooks** (see `.claude/settings.json`): SessionStart prints `orient --brief`; PreToolUse guards writes; PostToolUse lints every saved note and returns errors to you. If a hook blocks you, fix the cause; do not look for a way around it.
- **Skills** in `.claude/skills/` cover the standard workflows (new ADR, plan a feature, log an incident, session wrap-up, inbox triage, weekly review). Use them instead of improvising the procedure.
- **Subagents** in `.claude/agents/`: `vault-librarian` (triage and link repair), `vault-reviewer` (read-only review of agent-authored notes), `incident-scribe` (incident write-ups). Delegate bulk note work to them to keep the main context small.
- **Plan mode** for anything that creates more than three notes or restructures folders. Show the plan, then act.
- **From a code repo:** start Claude there with `--add-dir ../<your-vault>` and keep a short pointer in that repo's CLAUDE.md (see `_System/Agent Setup.md`).
- Keep this file thin. Rules belong in `AGENTS.md` so every tool reads the same contract.
