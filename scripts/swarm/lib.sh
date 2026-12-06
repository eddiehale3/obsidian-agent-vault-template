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
