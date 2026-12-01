#!/usr/bin/env bash
# swarmchat as you ($OWNER_ID in swarm.env):  ./me.sh read   |   ./me.sh send dispatcher "Start PLAN-0003"   |   ./me.sh send "#approvals" "1A 2B" --reply-to <id>
source "$(cd "$(dirname "$0")" && pwd)/lib.sh"
SWARMCHAT_SERVER="$SWARMCHAT_SERVER" SWARMCHAT_TOKEN="$(token_of "$OWNER_ID")" exec swarmchat "$@"
