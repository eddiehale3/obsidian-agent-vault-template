#!/usr/bin/env bash
# Mints a GitHub App installation token (valid 1 hour) and caches it until 5 minutes before it expires.
#   gh-app-token.sh              prints a token
#   gh-app-token.sh credential   git credential helper (answers "get" for github.com)
# Needs AGENT_GH_APP_ID, AGENT_GH_APP_INSTALLATION_ID and AGENT_GH_APP_KEY_FILE from swarm.env.
set -euo pipefail
SWARM_HOME="${SWARM_HOME:-$HOME/.vault-swarm}"
source "$SWARM_HOME/swarm.env"
: "${AGENT_GH_APP_ID:?}" "${AGENT_GH_APP_INSTALLATION_ID:?}" "${AGENT_GH_APP_KEY_FILE:?}"
cache="$SWARM_HOME/.app-token.json"

b64url() { openssl base64 -A | tr '+/' '-_' | tr -d '='; }

mint() {
  local now header payload sig jwt resp
  now=$(date +%s)
  header=$(printf '{"alg":"RS256","typ":"JWT"}' | b64url)
  payload=$(printf '{"iat":%s,"exp":%s,"iss":"%s"}' $((now - 60)) $((now + 480)) "$AGENT_GH_APP_ID" | b64url)
  sig=$(printf '%s' "$header.$payload" | openssl dgst -sha256 -sign "$AGENT_GH_APP_KEY_FILE" | b64url)
  jwt="$header.$payload.$sig"
  resp=$(curl -fsS -X POST -H "Authorization: Bearer $jwt" -H "Accept: application/vnd.github+json" \
    "https://api.github.com/app/installations/$AGENT_GH_APP_INSTALLATION_ID/access_tokens")
  umask 077
  jq -n --arg t "$(jq -r .token <<<"$resp")" --argjson e $((now + 3300)) '{token:$t, exp:$e}' > "$cache.$$"
  mv "$cache.$$" "$cache"
}

token() {
  if [ ! -r "$cache" ] || [ "$(jq -r '.exp // 0' "$cache")" -le "$(date +%s)" ]; then mint; fi
  jq -r .token "$cache"
}

if [ "${1:-}" = credential ]; then
  [ "${2:-get}" = get ] || exit 0
  input=$(cat)
  grep -q '^host=github.com$' <<<"$input" || exit 0
  printf 'username=x-access-token\npassword=%s\n' "$(token)"
else
  token
fi
