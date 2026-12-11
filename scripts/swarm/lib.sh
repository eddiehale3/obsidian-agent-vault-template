# Shared by the swarm scripts. Not run directly.
set -euo pipefail
SWARM_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SWARM_HOME="${SWARM_HOME:-$HOME/.vault-swarm}"
[ -f "$SWARM_HOME/swarm.env" ] || { echo "Run $SWARM_DIR/setup.sh first."; exit 1; }
source "$SWARM_HOME/swarm.env"
export PATH="$HOME/.local/bin:$PATH"
DATA="$SWARM_HOME/data"; TOKENS="$SWARM_HOME/tokens"; WT="$SWARM_HOME/worktrees"; GEN="$SWARM_HOME/settings"
VAULT_NAME="$(basename "$VAULT_DIR")"   # code repos point at ../<this>, so worktrees keep the name

agents() { grep -v '^\s*#' "$SWARM_HOME/agents.conf" | grep -v '^\s*$'; }
agent_line() { agents | grep "^$1|" || { echo "Unknown role: $1 (see $SWARM_HOME/agents.conf)" >&2; exit 1; }; }
repo_path() { if [ "$1" = vault ]; then echo "$VAULT_DIR"; else eval "echo \"\${REPO_$1:-}\""; fi; }
token_of() { jq -r '.token // empty' "$TOKENS/$1.json"; }
server_up() { curl -fs -o /dev/null "$SWARMCHAT_SERVER"; }

# Detached worktree of <repo> at <dest>, from origin's default branch. An existing one is left alone.
add_wt() {  # repo-path dest
  local repo="$1" dest="$2"
  if [ -d "$dest" ]; then echo "• worktree $dest: exists"; return; fi
  git -C "$repo" fetch -q origin
  local base; base="$(git -C "$repo" symbolic-ref -q --short refs/remotes/origin/HEAD || echo origin/main)"
  git -C "$repo" worktree add -q --detach "$dest" "$base"
  echo "• worktree $dest (from $base)"
}

# Who a role is on GitHub and in git. Used by run-agent.sh (windows) and scheduled.sh (headless jobs).
agent_env() {  # role
  export VAULT_AGENT_ROLE="$1"
  if [ -n "${AGENT_GH_APP_ID:-}" ] || [ -n "${AGENT_GH_TOKEN_FILE:-}" ]; then
    if [ -n "${AGENT_GH_APP_ID:-}" ]; then
      # GitHub App: tokens last an hour, so gh and git ask gh-app-token.sh for a fresh one on every call.
      [ -r "${AGENT_GH_APP_KEY_FILE:-}" ] || { echo "Can't read AGENT_GH_APP_KEY_FILE: ${AGENT_GH_APP_KEY_FILE:-unset}"; exit 1; }
      [ -n "${AGENT_GH_APP_INSTALLATION_ID:-}" ] || { echo "Set AGENT_GH_APP_INSTALLATION_ID in swarm.env"; exit 1; }
      unset GH_TOKEN
      export PATH="$SWARM_DIR/shim:$PATH"
      GH_CRED_HELPER="!$SWARM_DIR/gh-app-token.sh credential"
    else
      [ -r "$AGENT_GH_TOKEN_FILE" ] || { echo "Can't read AGENT_GH_TOKEN_FILE: $AGENT_GH_TOKEN_FILE"; exit 1; }
      export GH_TOKEN="$(cat "$AGENT_GH_TOKEN_FILE")"
      GH_CRED_HELPER='!gh auth git-credential'
    fi
    # Make every git operation in this process go out as the bot, whatever the repo's remote says:
    # rewrite SSH GitHub remotes to HTTPS (so your SSH key isn't used), drop any stored credential helpers
    # (so your keychain login isn't used), and let gh answer with GH_TOKEN. Applies to this process only;
    # your own checkouts and global git config don't change.
    add_git_config() {  # appends to any GIT_CONFIG_* already in the environment instead of replacing them
      local n="${GIT_CONFIG_COUNT:-0}"
      export "GIT_CONFIG_KEY_$n=$1" "GIT_CONFIG_VALUE_$n=$2" GIT_CONFIG_COUNT=$((n + 1))
    }
    add_git_config 'url.https://github.com/.insteadOf' 'git@github.com:'
    add_git_config 'url.https://github.com/.insteadOf' 'ssh://git@github.com/'
    add_git_config 'credential.helper' ''
    add_git_config 'credential.helper' "$GH_CRED_HELPER"
    export GIT_TERMINAL_PROMPT=0   # fail instead of prompting if the token is wrong
  fi
  # Commits carry the role, e.g. "my-bot (eng-frontend)", so you can tell agents apart with one account.
  if [ -n "${AGENT_GIT_NAME:-}" ]; then export GIT_AUTHOR_NAME="$AGENT_GIT_NAME ($1)" GIT_COMMITTER_NAME="$AGENT_GIT_NAME ($1)"; fi
  if [ -n "${AGENT_GIT_EMAIL:-}" ]; then export GIT_AUTHOR_EMAIL="$AGENT_GIT_EMAIL" GIT_COMMITTER_EMAIL="$AGENT_GIT_EMAIL"; fi
}
