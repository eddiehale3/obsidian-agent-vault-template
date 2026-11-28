# Customizing

Everything structural is driven by one file, `_System/schemas/vault.config.json`. Change it, keep the templates in step, and run `npm test`: a test fails if a template and the config disagree, or if any note stops linting.

All the files below are protected paths, so you edit them as a human (or from a session with no guard). Agents propose changes in `00-Inbox/`.

## The config file

| Key | What it controls |
|---|---|
| `vaultName` | The name `orient` prints |
| `common.required` | Properties every typed note must have |
| `common.authorPattern`, `common.datePattern` | Regexes for `author` and dates |
| `common.order` | Preferred property order, for humans and the Linter plugin. Not enforced |
| `relaxedFolders` | Folders where frontmatter is optional and folder and required-property checks are skipped |
| `archiveFolder` | Where retired notes go. Excluded from `orient` and dashboards |
| `skipFiles` | File names checked for links only (READMEs, `AGENTS.md`...) |
| `protected` | Globs no agent may write. Mirror changes in the CI check (see [Git and CI](git-and-ci.md)) |
| `protectedExceptions` | Globs inside protected paths that agents may write (`_System/Attachments/**`) |
| `roles` | Role name or pattern → `writable` globs (and an optional `note`) |
| `types` | One entry per note type (below) |

Globs: `*` matches within one folder, `**` matches across folders, and `dir/**` matches everything under `dir`.

### A type entry

```json
"work-item": {
  "description": "Unit of work (task, bug, chore)...",
  "folders": ["07-Planning/Work-Items"],
  "prefix": "WI",
  "idWidth": 4,
  "statuses": ["backlog", "ready", "in-progress", "in-review", "blocked", "done", "cancelled"],
  "defaultStatus": "backlog",
  "required": ["priority", "assignee"],
  "props": ["priority", "project", "assignee", "area", "sprint", "due", "estimate", "blocked_by", "repo_refs", "pr"],
  "sections": ["Outcome", "Acceptance criteria", "Context", "Notes and log"],
  "filename": "{id} {title}",
  "subdir": null
}
```

| Field | Meaning |
|---|---|
| `folders` | Allowed folders. `new` uses the first. `["*"]` means anywhere (`new` puts it in `00-Inbox`) |
| `prefix`, `idWidth` | ID prefix and digits (`WI-0001`). `null` prefix means no ID |
| `statuses`, `defaultStatus` | Allowed values; the template's `status` must equal the default. Omit `statuses` for types with no lifecycle |
| `required` | Extra properties that must be non-empty |
| `props` | Type-specific properties. The template must contain each one |
| `sections` | `##` headings the body should have (lint warns, the template must have them) |
| `filename` | Pattern: `{id}`, `{title}`, `{date}`, `{role}`, `{isoweek}`, `{yyyy}`, `{yyyy-mm}` |
| `subdir` | Optional subfolder pattern under the folder (session logs use `{yyyy-mm}`) |

Type-specific rules (work-item priority and assignee values, incident severity, domain-note verification...) live in `scripts/vault.mjs` in `lintNote`. Change them there if you rename those types or values, and update the tests.

## Add a role

1. **Charter:** `node scripts/vault.mjs new agent "eng-billing" --set role=eng-billing --set department=technology` creates `08-Agents/Roster/eng-billing.md`. Fill in Mission, Owns, Reads, Never, Escalate, Definition of done. For an engineering role you can copy `eng-core.md` instead and change `role`.
2. **Scope:** add it to `roles` in the config. An exact name always wins over a pattern, so `eng-billing` overrides `eng-*`. Patterns are tried in file order:
   ```json
   "eng-billing": { "writable": ["02-Engineering/**", "03-Operations/**", "04-Domain/Regulatory/**", "07-Planning/Work-Items/**", "07-Planning/Plans/**", "08-Agents/Session-Logs/**", "08-Agents/Handoffs/**", "08-Agents/Learnings/**", "00-Inbox/**"] },
   ```
   Without an entry, a role gets `*`: logs, handoffs, learnings and inbox only.
3. **Roster:** add a row to `08-Agents/Roster/Roster.md` and the playbook's lane table.
4. **Optional:** an executable subagent in `.claude/agents/<name>.md` with `name`, `description`, `tools` and `model` frontmatter. A test checks that its frontmatter is valid.
5. `npm test`, then launch with `VAULT_AGENT_ROLE=eng-billing`.

Good roles to add later: `marketing` (writes `05-Go-To-Market/**` and `01-Product/Competitive/**`), `revenue` (accounts, pricing), `eng-data` with `04-Domain/Data-Sources/**`.

## Add a note type

1. Add an entry under `types` in the config.
2. Create `_System/Templates/tpl-<type>.md` with every common property, every `props` key, `status` set to `defaultStatus`, the `sections` as `##` headings, and HTML-comment guidance under each one. Dates use `<% tp.date.now("YYYY-MM-DD") %>`, the only dynamic tag allowed.
3. Create the folder with a `_README.md` (purpose, note types, naming, who writes).
4. Add a row to `_System/Note Types.md`.
5. If Obsidian users create it by folder, add the folder to `_System/Plugin-Configs/templater.data.json` and recopy that file to `.obsidian/plugins/templater-obsidian/data.json`.
6. Give the role that should write it a `writable` glob, then run `npm test`.

## Remove a note type

Delete its entry from `types`, its template, and its row in `Note Types.md`. Make sure no notes of that type exist (`grep -rl "^type: <type>$" .`), and remove it from the Templater mapping and any dashboard filter.

## Add or change properties

- Add the key to the type's `props` (and `required` if it must be filled) and to the template.
- If it's a date, a list, or a checkbox, pin its type in `.obsidian/types.json` so Obsidian shows the right editor. Date properties that lint should validate are listed in `DATE_KEYS` at the top of `scripts/vault.mjs`.
- Keep it flat: a scalar or a list.

## Change statuses

Edit `statuses` (and `defaultStatus`) in the config and the template's default. Then search for notes with a removed status (lint reports them) and update dashboard filters that name statuses (`_System/Dashboards/*.base`). The status flows in `_System/Conventions.md` are documentation, so update them too.

## Rename or add folders

Folder names appear in: the config (`folders`, `relaxedFolders`, `archiveFolder`, `protected`, role `writable` globs), the Templater mapping, the CI protected-path regex, `AGENTS.md`, folder READMEs, dashboards that filter by folder, and `.obsidian/app.json`. After renaming, run `grep -rn "Old-Name" .` and `npm test`.

To make `04-Domain` fit your product, rename the subfolders freely (`Regulatory` → `Compliance`, `Operations` → `Workflows`). Only `04-Domain` and `04-Domain/Data-Sources` appear in the config.

## Dashboards

Dashboards are Obsidian Bases files in `_System/Dashboards/` (plain YAML: filters, formulas, views). Copy one to start a new view. Each `views` entry has a `name`, which Home embeds with `![[Work Board.base#In flight]]`. See [Obsidian](obsidian.md#dashboards).

## Protected paths

Add a glob to `protected` **and** to the regex in `.github/workflows/vault-lint.yml` (the "Agent branches must not change protected paths" step), so local hooks and CI agree. Add a test line in `scripts/vault.test.mjs` under "guard blocks protected paths".

## Claude Code permissions and hooks

`.claude/settings.json` holds the allow/deny lists and the three hooks. Keep the hooks unless you have a reason not to: they're what make role scopes and lint-on-save work. Personal overrides go in `.claude/settings.local.json` (git-ignored).
