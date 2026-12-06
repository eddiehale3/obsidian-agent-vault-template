# CLI reference: `scripts/vault.mjs`

One file, no dependencies, Node 20+. Run it from anywhere; it always works on the vault it lives in (`node ../my-vault/scripts/vault.mjs ...` works from a code repo).

```
node scripts/vault.mjs orient [--brief]
node scripts/vault.mjs new <type> "<title>" [--author A] [--status S] [--set key=value]... [--subdir D] [--dry-run]
node scripts/vault.mjs next-id <type>
node scripts/vault.mjs budget [--json]   # proposal budget; exit 3 when full
node scripts/vault.mjs lint [paths...] [--changed] [--strict]
node scripts/vault.mjs guard [--allow-outside]   # Claude Code PreToolUse hook (JSON on stdin)
node scripts/vault.mjs lint --hook    # Claude Code PostToolUse hook (JSON on stdin)
```

`npm` shortcuts in `package.json`: `npm test` (unit tests), `npm run lint` (lint everything), `npm run orient`.

## Environment

| Variable | Effect |
|---|---|
| `VAULT_AGENT_ROLE` | The agent's role (lowercase letters, digits, hyphens). `new` sets `author: agent:<role>` and `reviewed: false`; `guard` applies the role's write scope; `orient` shows it. Unset means a human (for `new`) or a general assistant (for `guard`: only protected paths are blocked). |
| `GITHUB_ACTIONS` | When set (as in GitHub Actions), `lint` also prints `::error file=...::` annotations so problems show on the PR diff. |

## `orient`

Prints a briefing: vault name, role, note counts by type, then work items **in progress**, **blocked** and **ready to claim**, **open incidents**, **open handoffs** (those addressed to agents), **waiting on you** (handoffs with `to_role: human`, then work items assigned to `human`, sorted by how many items they block), **agent notes awaiting human review** (only the types in `reviewTypes` in the config), the inbox count, and the most recently modified notes.

- `--brief`: at most 6 entries per section and no "recently modified" list. The SessionStart hook uses this.
- Archived notes and `_System/` are excluded.

## `new <type> "<title>"`

Creates a note from `_System/Templates/tpl-<type>.md`:

1. Allocates the next ID for the type, if it has a prefix (highest existing number + 1, across the whole vault including the archive).
2. Replaces `<% tp.date.now("YYYY-MM-DD") %>` with today's date. It's the only Templater tag allowed in templates.
3. Sets `author` (from `--author`, else `agent:$VAULT_AGENT_ROLE`, else `human`) and `reviewed` (`true` for a human author, `false` for an agent).
4. Fills type-specific properties: `agent` on a session log and `from_role` on a handoff (from the role), `week` on a weekly note, `date` on a meeting.
5. Applies `--status` and each `--set key=value`. When the template's property is a list, a comma-separated value becomes a list (`--set related="[[A]],[[B]]"`).
6. Builds the filename from the type's pattern and writes the note to the type's first folder (plus its `subdir`, plus `--subdir`). Prints the path and any **required properties still empty**.

| Flag | Meaning |
|---|---|
| `--author A` | `human` or `agent:<role>` |
| `--status S` | Initial status instead of the template default |
| `--set key=value` | Set any frontmatter property (repeatable). Quote values with spaces or wikilinks |
| `--subdir D` | Extra subfolder under the type's folder |
| `--dry-run` | Print the path that would be created; write nothing |

Titles are cleaned: `\ / : * ? " < > | # ^ [ ]` become `-`, whitespace collapses, and the title is cut at 100 characters. `new` refuses to overwrite an existing file.

Filename tokens used by the config: `{id}`, `{title}`, `{date}` (today), `{role}`, `{isoweek}` (`2026-W48`), `{yyyy}`, `{yyyy-mm}`. Examples:

| Type | Created at |
|---|---|
| `adr` | `02-Engineering/ADRs/ADR-0003 Use PostgreSQL.md` |
| `session-log` | `08-Agents/Session-Logs/2026-11/2026-11-28 eng-backend - sign-up endpoint.md` |
| `handoff` | `08-Agents/Handoffs/2026-11-28 New endpoint for the app.md` |
| `daily` | `09-Journal/Daily/2026/2026-11-28.md` |
| `weekly` | `09-Journal/Weekly/2026-W48.md` |
| `doc` | `00-Inbox/<title>.md` (`doc` is allowed anywhere; move it where it belongs) |

## `budget [--json]`

Prints the proposal budget from `proposals.dailyCap` in the config: proposals waiting on the owner (open or accepted handoffs with `to_role: human` and `kind: proposal`, excluding `urgency: high`), proposals created today, and whether the budget is open or full. Exit code 3 when full, so scheduled jobs can stop early. `new handoff` with `kind=proposal`, `to_role=human` refuses when the budget is full unless `urgency=high`. `orient` shows the same line.

## `next-id <type>`

Prints the ID `new` would allocate, or says the type has no prefix.

## `lint`

Checks notes against the config. Targets:

- no arguments: every note;
- `paths...`: just those files;
- `--changed`: Markdown files that git reports as modified, added or untracked (falls back to every note if git isn't available).

Exit code `1` when there are errors, or warnings with `--strict`; otherwise `0`. Output lists each file with its problems, then a total.

### What lint checks

**Every note, including READMEs:**
- error: broken wikilink (`[[Target]]` matches no file). Links inside code spans, fenced code and HTML comments are ignored.
- warn: ambiguous wikilink (matches several files; use a path).

**Typed notes** (outside `00-Inbox`, `90-Reference`, `99-Archive`, `_System`; templates are skipped):

| Level | Rule |
|---|---|
| error | Missing frontmatter, or YAML outside the flat subset (nested maps, multi-line scalars, unquoted wikilinks, unquoted values containing `: `, duplicate keys) |
| error | Missing `type`, unknown `type`, or note in the wrong folder for its type |
| error | Missing a common required property (`type`, `created`, `updated`, `author`), or `status` missing or not allowed for the type |
| error | `created`/`updated` not `YYYY-MM-DD`; `updated` earlier than `created`; date properties (`due`, `decided`, `detected`...) not dates |
| error | `author` isn't `human` or `agent:<role>`; agent note without boolean `reviewed`; `reviewed: true` without `reviewed_by` |
| error | Missing a type-specific required property (for example `area` on an ADR, `severity` on an incident) |
| error | Unresolved template placeholder (`<%` or `{{`) in a property or the body (outside code) |
| error | Filename doesn't match `PREFIX-0001 Title.md` for an ID type; duplicate ID; an ID prefix that belongs to a different type |
| error | Work item: `priority` not `p0`-`p3`; `assignee` not `unassigned`, `human` or `agent:<role>`; `in-progress`/`in-review` with no assignee |
| error | Incident: `severity` not `sev1`-`sev4` |
| error | Domain note: `confidence` not `low`/`medium`/`high`; `verified` without `last_verified` and `verified_by`; agent-authored and `verified` without human review |
| warn | Blocked work item without `blocked_by`; accepted ADR/decision without `decided`; superseded without `superseded_by` |
| warn | Agent charter whose filename isn't `<role>.md`; session log whose `agent` doesn't match its `author` |
| warn | A section heading from the type's `sections` list is missing |

In `00-Inbox` and `90-Reference`, notes may have no frontmatter, and typed notes there skip the folder and required-property checks. Notes in `99-Archive` may have no frontmatter and skip the folder check.

Files named `_README.md`, `README.md`, `AGENTS.md` and `CLAUDE.md` are checked for links only.

## `guard` (hook)

Reads a Claude Code tool call as JSON on stdin and takes the file path from `tool_input.file_path` or `tool_input.notebook_path`. It exits `2` with a reason on stderr to block the write; Claude Code shows the reason to the agent. It blocks:

1. paths outside the vault, unless started with `guard --allow-outside` (for a code-repo session that loads these hooks through `--settings`; the vault's own protected and role rules still apply to vault paths);
2. protected paths (config `protected`, minus `protectedExceptions`);
3. an invalid `VAULT_AGENT_ROLE` value;
4. paths outside the role's `writable` globs.

The block message tells the agent to write a handoff or inbox note instead.

## `lint --hook` (hook)

Reads the tool call JSON, lints just the saved file (if it's a note in this vault), and exits `2` with the errors on stderr so the agent fixes them straight away. Warnings are not reported in hook mode.

## What the CLI ignores

Top-level `.obsidian/`, `.claude/`, `.github/`, `scripts/`, `docs/`, and `.git/`, `node_modules/`, `.trash/` anywhere.

## Tests

`node --test scripts/vault.test.mjs` (or `npm test`) covers the parser, globs, lint rules, `new`, the guard, skill and subagent frontmatter, template/config agreement, and **"the real vault lints clean"**. That last test fails if any note in your vault has a lint error, so CI catches it too.
