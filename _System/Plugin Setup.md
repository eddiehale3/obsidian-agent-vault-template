# Plugin Setup

Obsidian community plugins are third-party code that can read and write every file in the vault. Install few, check the author and recent releases before each install, keep them updated, and never install something just because an agent suggested it. This vault is designed so that **agents need no plugins at all**; plugins exist for your comfort.

Checked against Obsidian 1.12 (CLI) and the 2026 plugin landscape. Plugin names and settings labels can shift between versions.

## Core plugins (built in)

Enable: File explorer, Search, Quick switcher, **Properties**, **Bases**, Backlinks, Outgoing links, Tags view, Graph view, Daily notes, Canvas, Bookmarks, Command palette, Outline, Page preview, File recovery, Note composer, Workspaces.

Disable: **Templates** (Templater replaces it; two systems confuse), Slides, Audio recorder, Random note, Sync and Publish unless you pay for them.

Settings → Files and links: new links = *Shortest path*, automatically update internal links = on, default location for new notes = `00-Inbox`, attachments = `_System/Attachments` (already in `.obsidian/app.json`).

Why Bases instead of Dataview: Bases is a core plugin (since 1.9) that reads note properties, is maintained by the Obsidian team, and its `.base` files are plain YAML that agents can write. Dataview is in maintenance mode, and Bases ignores Dataview's inline `key:: value` fields; this vault uses frontmatter only.

## Community plugins

### Install on day one

| Plugin (id) | What it does here | Settings that matter |
|---|---|---|
| **Obsidian Git** (`obsidian-git`) | Pull/commit/push from inside Obsidian; keeps your copy in step with agent commits | Auto pull every 5 min; pull on startup on; sync method *Rebase*; auto commit-and-sync only if you are the sole writer on this clone (otherwise commit manually); commit message `vault(human): {{date}}`. Desktop only; unreliable on mobile |
| **Templater** (`templater-obsidian`) | Applies the right template automatically when you create a note in a folder | Template folder `_System/Templates`; trigger on new file creation **on**; folder templates on (copy `_System/Plugin-Configs/templater.data.json`); **system commands off, user scripts empty** (templates here use one tag only: `tp.date.now`) |
| **Linter** (`obsidian-linter`) | Tidies YAML and formatting when you save in Obsidian | Lint on save; YAML Key Sort in the order `type, status, created, updated, author, reviewed, reviewed_by, tags, related`; YAML Timestamp: modified key `updated`, created key `created`, format `YYYY-MM-DD`; turn off rules that rewrite prose. Agents bypass it, so `scripts/vault.mjs lint` remains the authority |

### Install after a week of use

| Plugin (id) | Use | Caveats |
|---|---|---|
| **TaskNotes** (`tasknotes`) | Kanban, calendar and agenda views over work items; every view is a Bases view | Needs Obsidian 1.10.1+ and Bases on. Set the tasks folder to `07-Planning/Work-Items`, identify tasks by the tag `task` (our work items carry it), and **map its property names and statuses to ours** (`status`, `priority`, `due`, `created`/`updated`; statuses `backlog, ready, in-progress, in-review, blocked, done, cancelled`). Run `lint --changed` after the first edits it makes to confirm it writes valid frontmatter |
| **QuickAdd** (`quickadd`) | One hotkey to capture into `00-Inbox`, or to create a work item | Keep macros free of scripts you have not read |
| **Excalidraw** (`obsidian-excalidraw-plugin`) | Whiteboards and architecture sketches | Human-only: agents cannot read the default compressed storage. In its Saving settings turn off "Compress Excalidraw JSON in Markdown" if you want agents to see the content; use Mermaid or `.canvas` for agent-authored diagrams |
| **Homepage** (`homepage`) | Opens `Home` on startup | Cosmetic |
| **Calendar** (`calendar`) | Month view that opens daily notes | Rarely updated; fine if you like it |
| **Omnisearch** (`omnisearch`) | Fuzzy full-text search, including PDFs | Builds a local index |
| **Local REST API** (`obsidian-local-rest-api`) | HTTP API for the vault | Only if you choose an MCP server that depends on it; keep the key out of the vault |

### Official extras

- **Obsidian Web Clipper** (browser extension, by Obsidian): clip articles and vendor docs into `90-Reference` with `type: reference`, `status: captured`, `source`, `clipped`. Keep clips as sources; summarize into domain notes with citations.
- **Obsidian CLI** (built in since 1.12): enable under Settings → General → Command line interface. See [[Agent Setup]].

### Deliberately not recommended

| Plugin | Why not |
|---|---|
| Dataview | Maintenance mode; Bases covers the dashboards here. Install only for a query Bases cannot express |
| Tasks | Overlaps TaskNotes and our note-per-work-item model. Only worth it if you keep many inline checkbox lists |
| Kanban | Board state is stored in a Markdown structure agents edit unreliably; use TaskNotes or Bases views |
| Smart Connections, Copilot, other AI-in-Obsidian plugins | Your agents already work in the repo; these add third-party AI access to every note and generate index files |
| Periodic Notes | Daily Notes (core) + the weekly skill cover it |

## Install order (20 minutes)

1. Open the vault; confirm core plugins (above).
2. Turn off Restricted mode; install Obsidian Git → Templater → Linter.
3. Templater: copy the folder-template mapping:
   ```bash
   mkdir -p .obsidian/plugins/templater-obsidian
   cp _System/Plugin-Configs/templater.data.json .obsidian/plugins/templater-obsidian/data.json
   ```
   Restart Obsidian. Create a new note in `02-Engineering/ADRs/` to confirm the ADR template applies.
4. Obsidian Git: connect the remote, set the values above.
5. Open `Home` and check the embedded dashboards render. If a `.base` shows a YAML error, open it from `_System/Dashboards/` and fix the highlighted line; they were written to the published Bases syntax but not opened in your app version.
6. Run `node scripts/vault.mjs lint --all` and `node --test scripts/vault.test.mjs`.

`.obsidian/plugins/` is git-ignored, so each clone installs plugins itself (this keeps third-party code out of the repo). Enabled plugin ids are recorded in `.obsidian/community-plugins.json` once you enable them; commit that file if you want the list shared.

## Security checklist for any new plugin

- Author known; repo active; recent release; reasonable download count.
- Reads network? Writes outside the vault? Runs scripts or shell commands? (Templater system commands stay off.)
- Pin: note the version in your install log; update deliberately.
- If an agent proposes a plugin, it goes to `00-Inbox/`; you decide.
