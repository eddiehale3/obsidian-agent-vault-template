#!/usr/bin/env bash
# One-time (and safe to re-run): config, SwarmChat accounts and channels, worktrees, per-agent settings.
SWARM_DIR="$(cd "$(dirname "$0")" && pwd)"
SWARM_HOME="${SWARM_HOME:-$HOME/.vault-swarm}"
mkdir -p "$SWARM_HOME"; chmod 700 "$SWARM_HOME"
for f in swarm.env agents.conf; do
  [ -f "$SWARM_HOME/$f" ] || { cp "$SWARM_DIR/$f.example" "$SWARM_HOME/$f"; echo "Created $SWARM_HOME/$f — check it, then re-run setup.sh."; created=1; }
done
[ -z "${created:-}" ] || exit 0
source "$SWARM_DIR/lib.sh"
mkdir -p "$DATA" "$TOKENS" "$WT" "$GEN"; chmod 700 "$TOKENS"

command -v jq >/dev/null || brew install jq
command -v pipx >/dev/null || brew install pipx
if ! swarmchat --version 2>/dev/null | grep -q "$SWARMCHAT_VERSION"; then pipx install --force "swarmchat==$SWARMCHAT_VERSION"; fi
command -v claude >/dev/null || { echo "Install Claude Code first."; exit 1; }
[ -f "$VAULT_DIR/scripts/vault.mjs" ] || { echo "VAULT_DIR doesn't look like the vault: $VAULT_DIR"; exit 1; }

started=0
if ! server_up; then
  swarmchat serve --data "$DATA" >"$SWARM_HOME/setup-server.log" 2>&1 & pid=$!; started=1
  for _ in $(seq 1 20); do server_up && break; sleep 0.5; done
fi
trap '[ "$started" = 1 ] && kill "$pid" 2>/dev/null || true' EXIT

# 1. SwarmChat account per role, plus one for you ($OWNER_ID).
{ agents | cut -d'|' -f1; echo "$OWNER_ID"; } | while read -r id; do
  if [ -s "$TOKENS/$id.json" ]; then echo "• account $id: exists"; continue; fi
  swarmchat --json admin --data "$DATA" add "$id" --name "$id" > "$TOKENS/$id.json"; chmod 600 "$TOKENS/$id.json"
  [ -n "$(token_of "$id")" ] || { echo "No token for $id:"; cat "$TOKENS/$id.json"; exit 1; }
  echo "• account $id: created"
done

# 2. Channels, joined by everyone.
first="$(agents | head -1 | cut -d'|' -f1)"
for ch in $CHANNELS; do
  SWARMCHAT_SERVER="$SWARMCHAT_SERVER" SWARMCHAT_TOKEN="$(token_of "$first")" swarmchat channel create "$ch" --public >/dev/null 2>&1 \
    && echo "• #$ch: created" || echo "• #$ch: exists"
done
{ agents | cut -d'|' -f1; echo "$OWNER_ID"; } | while read -r id; do
  for ch in $CHANNELS; do SWARMCHAT_SERVER="$SWARMCHAT_SERVER" SWARMCHAT_TOKEN="$(token_of "$id")" swarmchat channel join "$ch" >/dev/null 2>&1 || true; done
done

# 3. Worktrees: each agent gets its own vault and its own code repo, detached at origin's default branch.
#    Agents create agent/<role>/<topic> branches inside them, one per item.
add_wt() {  # repo-path dest
  local repo="$1" dest="$2"
  if [ -d "$dest" ]; then echo "• worktree $dest: exists"; return; fi
  git -C "$repo" fetch -q origin
  local base; base="$(git -C "$repo" symbolic-ref -q --short refs/remotes/origin/HEAD || echo origin/main)"
  git -C "$repo" worktree add -q --detach "$dest" "$base"
  echo "• worktree $dest (from $base)"
}
agents | while IFS='|' read -r role repo _; do
  add_wt "$VAULT_DIR" "$WT/$role/$VAULT_NAME"
  if [ "$repo" != vault ]; then
    src="$(repo_path "$repo")"; [ -d "$src/.git" ] || [ -f "$src/.git" ] || { echo "REPO_$repo not found: $src"; exit 1; }
    add_wt "$src" "$WT/$role/$(basename "$src")"
  fi
done

# 4. Settings for agents that start in a code repo: the vault's permissions and hooks, pointed at the
#    agent's own vault worktree, with the guard allowing writes to the code repo (its own rules apply there).
agents | while IFS='|' read -r role repo _; do
  [ "$repo" = vault ] && continue
  vault="$WT/$role/$VAULT_NAME"
  jq --arg v "$vault/scripts/vault.mjs" '
    {permissions: (.permissions | .allow += ["Bash(npm test:*)","Bash(npm run:*)","Bash(npx tsc:*)","Bash(npx vitest:*)","Bash(npx jest:*)","Bash(node --test:*)"]),
     hooks: {
       SessionStart: [{hooks: [{type: "command", command: ("node \"" + $v + "\" orient --brief")}]}],
       PreToolUse:   [{matcher: "Write|Edit|MultiEdit|NotebookEdit", hooks: [{type: "command", command: ("node \"" + $v + "\" guard --allow-outside")}]}],
       PostToolUse:  [{matcher: "Write|Edit|MultiEdit", hooks: [{type: "command", command: ("node \"" + $v + "\" lint --hook")}]}]
     }}' "$vault/.claude/settings.json" > "$GEN/$role.json"
  echo "• settings $role: $GEN/$role.json"
done

echo; echo "Done. Start with: $SWARM_DIR/launch.sh   (or launch.sh <role> ... for some of them)"
