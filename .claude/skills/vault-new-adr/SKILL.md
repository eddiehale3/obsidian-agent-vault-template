---
name: vault-new-adr
description: Propose a new Architecture Decision Record in the project vault. Use when a technical decision with lasting consequences is being made or has been made (data isolation, auth, data model, stack, integrations, process).
---

# Propose an ADR

1. **Check for an existing decision.** Search `02-Engineering/ADRs/` for the topic and area (`Grep` on `area:` and keywords). If one covers it and is still right, link to it instead. If it is outdated, you propose a new ADR that supersedes it; you do not edit the old one.
2. **Gather context.** Read linked RFCs, specs, domain notes and incidents. Note the constraints and the evidence.
3. **Create it:** `node scripts/vault.mjs new adr "Decision as a short noun phrase" --set area=<area>` (the areas listed in `AGENTS.md`, section 2)``. Add `--set supersedes="[[ADR-000N Old title]]"` if replacing one.
4. **Write the sections** (replace the guidance comments):
   - Context: forces, facts, constraints, why now, links.
   - Decision: one or two sentences, "We will ...".
   - Options considered: each real option with its strongest argument and why it lost. Do not invent options that were not considered; say so if you only know the chosen one.
   - Consequences: positive and negative, plus follow-up work as linked work items.
   - Revisit when: a concrete trigger.
5. **Link** related notes in `related` (quoted wikilinks). Cite sources for any domain, regulatory or compliance claim.
6. **Leave `status: proposed` and `reviewed: false`.** Never set `accepted`, `decided` or `reviewed: true`; a human does.
7. Run `node scripts/vault.mjs lint --changed`, fix errors, and mention the ADR in your session log with the one decision the human has to make.
