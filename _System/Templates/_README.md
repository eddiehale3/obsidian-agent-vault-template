# Templates

One template per note type (`tpl-<type>.md`). They are the contract: the lint script checks that every template matches `_System/schemas/vault.config.json`.

- **Humans in Obsidian:** Templater applies the matching template automatically for new notes in a folder (see [[Plugin Setup]]).
- **Agents:** run `node scripts/vault.mjs new <type> "Title"` — it allocates the ID, renders the template, sets `author` and `reviewed`, and prints the path.
- Only one dynamic tag is allowed: `<% tp.date.now("YYYY-MM-DD") %>`. Keep templates free of JavaScript so the script and Templater render them identically.
- Guidance lives in HTML comments under each heading. Replace or delete them when you write the section.
