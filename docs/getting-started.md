# Getting started

This guide takes you from an empty copy of the template to a first agent session. Allow about 30 minutes.

## 1. Create your vault

**From GitHub:** open the template repo, click **Use this template → Create a new repository**, and make it **private**. A vault collects decisions, incidents and business notes you won't want public. Then clone it beside your code repos:

```
~/dev/
  my-app/         # code repo
  my-app-api/     # another code repo
  my-vault/       # this vault
```

**Without GitHub:** copy the files without the template's history:

```bash
npx degit <owner>/obsidian-agent-vault-template my-vault
cd my-vault && git init && git add -A && git commit -m "vault(human): start from template"
```

Keep the vault in **its own repo**, not inside a code repo. It holds business material (pricing, vendors, go-to-market) that shouldn't ride along with code access, and it changes at a different pace.

## 2. Check the tooling

Node 20 or newer is all you need. There are no dependencies to install.

```bash
node --version      # v20 or newer
npm test            # unit tests, template/schema checks, "the vault lints clean"
npm run orient      # the briefing an agent sees at session start
npm run lint        # lint every note
```

`npm test` must pass before you change anything. If it fails on a fresh copy, see [Troubleshooting](troubleshooting.md).

## 3. Setup checklist

Every place that needs your input is marked `TODO(setup)`:

```bash
grep -rn "TODO(setup)" --include=*.md .
```

| Where | What to fill in |
|---|---|
| `AGENTS.md`, top | One or two sentences about your product, and your code repos |
| `AGENTS.md`, section 2 | Your **areas**: the values you'll use in `area` on ADRs, plans and work items (for example `backend`, `frontend`, `billing`) |
| `AGENTS.md`, section 8 | Your **high-risk areas**: what agents must never guess about and where plans need your approval (payments, personal data, regulated rules...) |
| `01-Product/Product Overview.md` | What the product is, its users, scope, stack and repos. Agents read it before most work |
| `08-Agents/Playbooks/Pick up a work item.md` | The lane table (which repo and role per kind of item), and how much agents may decide alone |
| `_System/schemas/vault.config.json` | `vaultName`, shown by `orient` |

Optional, but worth doing early:

- **Rename `04-Domain` subfolders** to fit your domain (see [Customizing](customizing.md#rename-or-add-folders)).
- **Rename the engineering roles** in your head, not in files: any role starting with `eng-` works (`eng-backend`, `eng-frontend`, `eng-data`) and gets the `eng-*` scope and the `eng-core` charter.
- **Remove what you won't use.** Not running go-to-market? Leave `05-Go-To-Market` empty, since empty folders cost nothing. Removing a note type takes a config change (see [Customizing](customizing.md#remove-a-note-type)).
- **Update `LICENSE`** if this vault isn't going to be MIT, or delete it for a private vault.

When you're done, run `npm test` again.

## 4. Open it in Obsidian (optional but recommended)

1. Install Obsidian 1.9 or newer (1.12+ if you want the Obsidian CLI). Choose **Open folder as vault** on the vault directory.
2. Follow `_System/Plugin Setup.md`. On day one you need only Obsidian Git, Templater and Linter, plus the Templater folder mapping:
   ```bash
   mkdir -p .obsidian/plugins/templater-obsidian
   cp _System/Plugin-Configs/templater.data.json .obsidian/plugins/templater-obsidian/data.json
   ```
3. Open **Home**. The dashboards are empty until you create notes.

More in [Obsidian](obsidian.md).

## 5. Create your first notes

As a human, either create notes in Obsidian (Templater applies the right template for the folder), or use the CLI:

```bash
node scripts/vault.mjs new project "Accounts and sign-up"
node scripts/vault.mjs new adr "Use PostgreSQL" --set area=backend
node scripts/vault.mjs new work-item "Add sign-up endpoint" \
  --set project="[[PRJ-0001 Accounts and sign-up]]" --set area=backend --set priority=p1
node scripts/vault.mjs lint --changed
```

Notes you create without `VAULT_AGENT_ROLE` set are `author: human` and `reviewed: true`. Notes an agent creates are `author: agent:<role>` and `reviewed: false`, and they show up on **Needs Review** until you've read them.

Set a work item to `status: ready` when an agent may pick it up. See [examples](examples/) for filled-in notes.

## 6. First agent session

From the vault, with a role:

```bash
VAULT_AGENT_ROLE=product-pm claude
```

The SessionStart hook prints the `orient` briefing. Try: *"Read the Product Overview and draft a spec for sign-up, then break it into work items."*

From a code repo, attach the vault:

```bash
cd ~/dev/my-app-api
VAULT_AGENT_ROLE=eng-backend claude --add-dir ../my-vault
```

Use the prompt in `08-Agents/Playbooks/Pick up a work item.md` to have an agent work through ready items. Add the pointer from [Working with agents](agents.md#pointing-a-code-repo-at-the-vault) to each code repo's `CLAUDE.md` or `AGENTS.md`.

## 7. Push and protect

```bash
git add -A && git commit -m "vault(human): fill in setup"
git push
```

On GitHub, make the `vault-lint` check required on `main` (see [Git and CI](git-and-ci.md#branch-protection)). That's what makes it safe to let agents merge their own vault PRs.

## Next

- [Concepts](concepts.md): how types, statuses, review and roles fit together.
- [Workflows](workflows.md): what a normal week looks like.
