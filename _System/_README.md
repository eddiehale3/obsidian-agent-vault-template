# _System

Machinery for the vault. Humans edit it; agents treat it as read-only (guard hook enforced), except `Attachments/`.

| Path | What |
|---|---|
| [[Conventions]] | Naming, frontmatter, linking, status lifecycles |
| [[Note Types]] | Registry of note types, folders, IDs and statuses (generated from the schema) |
| [[Multi-Agent Protocol]] | How several agents share the vault safely |
| [[Agent Setup]] | Roles, launching agents, using the vault from a code repo |
| [[Plugin Setup]] | Core and community plugins, settings, what we deliberately skip |
| `schemas/vault.config.json` | Source of truth for types, statuses, required properties, protected paths, role scopes |
| `Templates/` | One template per note type |
| `Dashboards/` | `.base` files (Bases) used by [[Home]] |
| `Plugin-Configs/` | Settings snippets to copy into plugin folders |
| `Attachments/` | Images and files (agents may write here) |

User documentation for the template (setup, CLI, customizing) is in `docs/` at the repo root. Obsidian hides that folder (`.obsidian/app.json`, excluded files) and lint ignores it.
