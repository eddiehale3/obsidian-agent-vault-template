# Obsidian

Obsidian is the human interface: browse, write, and watch the dashboards. **Agents never need it.** They work on the plain files with the CLI.

The full plugin guide is `_System/Plugin Setup.md`, inside the vault. In short:

## Settings shipped in `.obsidian/`

| File | Sets |
|---|---|
| `app.json` | New notes go to `00-Inbox`, attachments to `_System/Attachments`, shortest-path wikilinks, links update on rename, properties visible, `docs/` excluded from the vault view |
| `core-plugins.json` | Bases, Properties, Backlinks, Canvas, Daily notes, Bookmarks and others on. Templates, Sync and Publish off |
| `community-plugins.json` | Enabled community plugin IDs: Obsidian Git, Templater, Linter. They still need installing on each machine |
| `daily-notes.json` | Daily notes in `09-Journal/Daily/YYYY/YYYY-MM-DD` |
| `types.json` | Property types (date, list, checkbox), so the Properties editor shows the right control |
| `bookmarks.json` | Home, Product Overview, Work Board, Needs Review, Inbox, `AGENTS.md` |

## Plugins

**Day one:**
- **Obsidian Git:** pull, commit and push from Obsidian, so your copy keeps up with agent commits. Pull on startup and every 5 minutes, using rebase. Only auto-commit if you're the sole writer on that clone.
- **Templater:** applies the right template when you create a note in a folder. Copy the folder mapping once (below). Keep system commands off.
- **Linter:** tidies YAML on save, in the property order from the config. `vault.mjs lint` stays the authority.

```bash
mkdir -p .obsidian/plugins/templater-obsidian
cp _System/Plugin-Configs/templater.data.json .obsidian/plugins/templater-obsidian/data.json
```

Restart Obsidian, then create a note in `02-Engineering/ADRs/` to check the ADR template applies.

**Later, if you want them:** TaskNotes (kanban and calendar views over work items; map its statuses to ours), QuickAdd, Excalidraw (human-only drawings), Homepage, Omnisearch. **Deliberately skipped:** Dataview (Bases covers it), Tasks, Kanban, and AI-in-Obsidian plugins. `_System/Plugin Setup.md` explains why and has a security checklist for new plugins.

## Dashboards

Dashboards are `.base` files (the core **Bases** plugin, Obsidian 1.9+), in `_System/Dashboards/`. Home embeds the main views.

| Dashboard | Views |
|---|---|
| Work Board | In flight (with idle days) · Ready to claim · Board · Blocked |
| Needs Review | Awaiting review · By type |
| Decisions | Proposed · Accepted · All by status |
| Plans and RFCs | Awaiting approval · Active · All by type |
| Incidents | Open · Postmortems due · All by severity |
| Agent Activity | Open handoffs · Recent sessions · Blocked or partial |
| Domain Verification | Unverified · Verified · Stale |
| GTM Pipeline | Content in progress · Campaigns · Accounts |
| Vault Health | Inbox · Stale in-progress work · Old unreviewed agent notes · Accepted but unreviewed |

They read frontmatter only. A dashboard that looks wrong almost always means a misspelt property or an invalid status, so run `npm run lint`. If a `.base` file shows a YAML error in your Obsidian version, open it from `_System/Dashboards/` and fix the highlighted line.

## Obsidian CLI (1.12+)

Enable it under **Settings → General → Command line interface**. It controls the running app, which gives agents link-safe **move and rename** (backlinks update), backlink and unresolved-link queries, and property edits. Run `obsidian help` for the current commands. Without the app running, agents move files themselves, fix links, and run lint.

## Templates in Obsidian vs. the CLI

Templates in `_System/Templates/` work in both. The only dynamic tag is `<% tp.date.now("YYYY-MM-DD") %>`, so Templater and `vault.mjs new` render them identically. The CLI also allocates IDs and sets authorship, which Templater doesn't. When you create an ID-typed note in Obsidian, name it with the next ID (`node scripts/vault.mjs next-id adr`) or create it with the CLI.

## Mobile

Obsidian Git is unreliable on mobile. To read and capture on a phone, use Obsidian Sync or another sync tool for that device, and leave git to the desktop.
