# Conventions

The rules that keep a vault with many writers (you plus several agents) searchable and trustworthy. Machine-checked rules are enforced by `node scripts/vault.mjs lint`; the rest are habits.

## Principles

1. **Plain files, flat structure of meaning.** Markdown + flat YAML properties. Everything a dashboard needs is a property, so Bases (not plugins or queries in note bodies) can show it.
2. **One topic per note.** Link instead of copying. If a note needs more than ~2 screens, split it.
3. **Provenance on everything.** Who wrote it (`author`) and whether a human has looked at it (`reviewed`, `reviewed_by`).
4. **Decisions and logs are history.** Accepted decisions, closed incidents and session logs are append-only or superseded, never rewritten.
5. **Safety-relevant claims carry citations.** See the high-risk areas in `AGENTS.md`, section 8.

## File and folder names

- Folders: `NN-Title-Case-With-Hyphens`. Subfolders: `Title-Case`.
- Notes: human-readable titles with spaces: `Data isolation model.md`. Avoid `\ / : * ? " < > | # ^ [ ]` in names (the `new` script replaces them with `-`).
- ID-prefixed notes: `ADR-0001 Title.md`. Prefixes and folders are in [[Note Types]]. IDs are four digits, allocated by `node scripts/vault.mjs new`, never reused (archived notes keep theirs).
- Date-based notes (`session-log`, `handoff`, `daily`, `weekly`) start with the ISO date or week: `2026-11-15 eng-frontend - wire org switcher.md`.
- Templates: `_System/Templates/tpl-<type>.md`.

## Properties (frontmatter)

Common to every typed note:

| Property | Meaning |
|---|---|
| `type` | One of the registered types |
| `status` | Lifecycle state; allowed values depend on type |
| `created`, `updated` | `YYYY-MM-DD`. Bump `updated` on every edit |
| `author` | `human` or `agent:<role>` |
| `reviewed`, `reviewed_by` | A human has read it. Required for agent-authored notes; `true` needs `reviewed_by` |
| `tags` | Few, lowercase, hyphenated. State belongs in `status`, not tags |
| `related` | Quoted wikilinks to notes worth reading alongside |

Rules:

- Flat only: scalars and lists. No nested objects, no multi-line values. (Obsidian's Properties editor and Bases handle flat data well; nested YAML breaks both.)
- Wikilinks in properties are quoted: `project: "[[PRJ-0001 Accounts]]"`.
- Dates are `YYYY-MM-DD`; timestamps in incident timelines are UTC.
- Empty value is `""` or `[]`, not missing, so templates stay consistent.
- No inline `key:: value` fields; Bases only reads frontmatter.
- Property types are pinned in `.obsidian/types.json` so Obsidian shows the right editor.

Useful shared tags: `task` (work items; lets TaskNotes find them), `tech-debt`, `bug`, `safety`, `privacy`, `security`, `cost`.

## Linking

- Wikilinks `[[Note Title]]`; link by full filename for ID-prefixed notes. Aliases and headings are fine: `[[ADR-0001 Use PostgreSQL|the database ADR]]`, `[[Note#Heading]]`.
- Link from the specific to the general: a work item links its project and plan; a plan links the spec/RFC and the ADRs that constrain it; an incident links the runbook and the action-item work items.
- Prefer a link in the text plus an entry in `related` over a long "See also" list.
- Never break links with plain `mv`/`rename`. Use Obsidian's rename/move (or the CLI) so backlinks update, then run `lint`.
- Reference code as `repo:path/to/file.ts:123` in backticks, never as a copied block longer than a few lines.

## Status lifecycles (main types)

| Type | Flow |
|---|---|
| `adr`, `decision` | `proposed` → `accepted` \| `rejected`; later `deprecated` or `superseded` (set `superseded_by`) |
| `rfc` | `draft` → `in-review` → `accepted` \| `rejected` \| `withdrawn` → `implemented` |
| `plan` | `draft` → `in-review` → `approved` → `in-progress` → `done` \| `abandoned` |
| `work-item` | `backlog` → `ready` → `in-progress` → `in-review` → `done`; side exits `blocked`, `cancelled` |
| `incident` | `open` → `mitigated` → `resolved` → `postmortem-done` |
| `domain-note` | `draft` → `verified` (human only) → `stale` when `last_verified` is old |
| `spec` | `draft` → `in-review` → `approved` → `building` → `shipped` \| `dropped` |
| `handoff` | `open` → `accepted` → `done` \| `rejected` |

Agents propose (`proposed`, `draft`, `in-review`); humans accept, approve, verify.

## Structure of a note

- Start from the template. Keep the template's headings (lint warns when a section is missing); replace the HTML-comment guidance with real content or delete it.
- First paragraph answers "what is this and why does it exist".
- Tables for comparisons, numbered lists for procedures, short paragraphs otherwise.
- Diagrams: Mermaid fenced blocks (rendered natively) or `.canvas` files (open JSON Canvas). Excalidraw drawings are for humans; agents cannot read them reliably.

## Review and provenance

- Agent creates → `author: agent:<role>`, `reviewed: false`. It appears on the **Needs Review** dashboard.
- Human reads → `reviewed: true`, `reviewed_by: human`, and moves `status` forward (for example ADR `accepted` with `decided: <date>`).
- A `domain-note` can only be `verified` by a human, with `last_verified` and `verified_by`. Lint rejects an agent that tries to self-verify.

## Attachments

Store in `_System/Attachments/`; name them `YYYY-MM-DD-topic.ext`. No customer files, no screenshots containing personal data or secrets.

## Archiving and deletion

Do not delete. Set a terminal `status`, move the note to `99-Archive/` with a link-safe move, keep the filename. Archived notes are excluded from dashboards and from `orient`, but their IDs stay reserved.

## Cadence

- Daily: inbox triage (human or `vault-librarian`).
- Weekly: weekly note (skill `vault-weekly-review`): shipped work, decisions, stale items, unreviewed agent output.
- Monthly: refresh `stale` domain notes and competitor profiles; retire obsolete learnings.
