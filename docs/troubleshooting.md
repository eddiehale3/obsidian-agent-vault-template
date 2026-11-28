# Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| `Vault guard: <path> is protected (human-only)` | An agent tried to edit a protected path | Expected. The agent proposes the change in `00-Inbox/` or a handoff, and you make it |
| `Vault guard: role "x" may not write <path>` | Outside the role's `writable` scope | Write a handoff to the role that owns it, or widen the scope in the config if the role should own it |
| `Vault guard: path is outside the vault` | A session started in the vault tried to edit another folder | Start the session in that folder, and attach the vault with `--add-dir` |
| `Vault guard: VAULT_AGENT_ROLE "X" is invalid` | Uppercase letters, spaces or other characters in the role | Use lowercase letters, digits and hyphens |
| Agent notes show `author: human` | `VAULT_AGENT_ROLE` wasn't set | Relaunch with the role. Fix `author` and `reviewed: false` on the notes it created |
| `broken link [[X]]` | Target renamed, moved, or never created | Fix the link, or create the note. Use Obsidian's rename (or its CLI) so links update |
| `ambiguous link [[X]]` (warning) | Two files share the name | Link with a path: `[[02-Engineering/Guides/X]]` |
| `unquoted wikilink` / `contains ": "` | YAML that Obsidian would also reject | Quote the value: `project: "[[PRJ-0001 X]]"`, `summary: "Note: this"` |
| `unsupported YAML (only flat...)` | Nested map or multi-line value in frontmatter | Flatten it: use separate keys, a list, or move the text to the body |
| `type "x" belongs in ...` | Note in the wrong folder | Move it to the folder named, or change `type` |
| `filename must look like "ADR-0001 Title.md"` | ID type created by hand | Rename with the next ID from `next-id`, or recreate with `new` |
| `duplicate ID` | Two branches allocated the same ID | The later one renames to the next free ID and fixes its links |
| `unresolved template placeholder` | Templater didn't run, or a `{{...}}` slipped into prose | Fill in the value; wrap literal braces in backticks |
| `agents cannot self-verify domain notes` | An agent set a domain note `verified` | Only a human verifies: set `reviewed: true`, `reviewed_by`, `last_verified`, `verified_by` |
| `missing section "## X"` (warning) | Template heading deleted | Put the heading back (it can say "None") |
| Hook errors on every save in a code-repo session | The vault hooks were copied with the wrong path | Point the command at `../<vault>/scripts/vault.mjs`, or remove the copied guard (see [agents](agents.md#pointing-a-code-repo-at-the-vault)) |
| No briefing at session start | The session started outside the vault, or hooks are disabled | Run `node <vault>/scripts/vault.mjs orient` by hand |
| `npm test` fails on "the real vault lints clean" | Some note has a lint error | `npm run lint` shows which |
| `npm test` fails on "every template matches the config" | A template and the config disagree after a customization | Add the missing key, section or default status to the template, or fix the config |
| Dashboards empty or wrong | Misspelt property, invalid status, or Bases off | `npm run lint`; check that the Bases core plugin is on |
| Template not applied in Obsidian | Templater mapping not copied, or "trigger on new file creation" off | Copy `templater.data.json` (see [Obsidian](obsidian.md#plugins)) and restart |
| CI: "Agent branch changes protected paths" | An `agent/*` branch touched a protected file | Move that change to a human branch, or drop it from the PR |
| `lint --changed` checks everything | Not a git repo, or git isn't on the PATH | `git init`, or pass paths explicitly |
| Two agents on the same work item | A claim was missed | The later claimant stops and writes a handoff; the librarian releases the duplicate |
