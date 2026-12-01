#!/usr/bin/env bash
# Opens Terminal windows: the SwarmChat server, one per role (all in agents.conf, or the roles you name), and the viewer.
#   ./launch.sh                    everything
#   ./launch.sh dispatcher eng-frontend
source "$(cd "$(dirname "$0")" && pwd)/lib.sh"

open_window() {  # $1 = shell command. Terminal.app; swap this function for iTerm2 or Kitty.
  osascript - "$1" <<'OSA' >/dev/null
on run argv
  tell application "Terminal"
    do script (item 1 of argv)
    activate
  end tell
end run
OSA
}
q() { printf '%q' "$1"; }

if server_up; then echo "SwarmChat server already running."
else
  open_window "printf '\\033]0;swarmchat server\\007'; swarmchat serve --data $(q "$DATA")"
  for _ in $(seq 1 30); do server_up && break; sleep 0.5; done
  server_up || { echo "Server didn't start; check its window."; exit 1; }
fi

roles=("$@"); [ ${#roles[@]} -gt 0 ] || roles=($(agents | cut -d'|' -f1))
for r in "${roles[@]}"; do agent_line "$r" >/dev/null; open_window "$(q "$SWARM_DIR/run-agent.sh") $(q "$r")"; sleep 1; done

pgrep -f "swarmchat view" >/dev/null || open_window "printf '\\033]0;swarmchat viewer\\007'; swarmchat view --data $(q "$DATA")"
echo "Launched: ${roles[*]}. Talk to them with $SWARM_DIR/me.sh"
