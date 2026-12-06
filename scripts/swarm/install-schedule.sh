#!/usr/bin/env bash
# Turns ~/.vault-swarm/schedule.conf into launchd jobs (macOS). Nothing is installed without --apply.
#   ./install-schedule.sh              show what would be installed
#   ./install-schedule.sh --apply      install or update the jobs
#   ./install-schedule.sh --uninstall  remove them
# Jobs run when your Mac is awake; launchd runs a missed daily job once, after wake. Logs: ~/.vault-swarm/logs/.
SWARM_DIR="$(cd "$(dirname "$0")" && pwd)"
SWARM_HOME="${SWARM_HOME:-$HOME/.vault-swarm}"
[ -f "$SWARM_HOME/schedule.conf" ] || { cp "$SWARM_DIR/schedule.conf.example" "$SWARM_HOME/schedule.conf"; echo "Created $SWARM_HOME/schedule.conf — review it, then run again."; [ "${1:-}" = --uninstall ] || exit 0; }
source "$SWARM_DIR/lib.sh"
mode="${1:-show}"
proj="$(printf '%s' "$PROJECT_NAME" | tr -c 'A-Za-z0-9' '-' | tr 'A-Z' 'a-z' | sed 's/-*$//')"
agents_dir="$HOME/Library/LaunchAgents"; mkdir -p "$agents_dir" "$SWARM_HOME/logs"
jobs() { grep -v '^\s*#' "$SWARM_HOME/schedule.conf" | grep -v '^\s*$' | tr -d ' '; }
label_of() { echo "com.vault-swarm.$proj.$1"; }

plist_for() {  # job when days
  local job="$1" when="$2" days="$3" sched=""
  if [[ "$when" == every:* ]]; then
    sched="<key>StartInterval</key><integer>$(( ${when#every:} * 60 ))</integer>"
  else
    local h=$((10#${when%%:*})) m=$((10#${when##*:})) entries="" d
    if [ "$days" = "*" ]; then entries="<dict><key>Hour</key><integer>$h</integer><key>Minute</key><integer>$m</integer></dict>"
    else for d in ${days//,/ }; do entries="$entries<dict><key>Weekday</key><integer>$d</integer><key>Hour</key><integer>$h</integer><key>Minute</key><integer>$m</integer></dict>"; done; fi
    sched="<key>StartCalendarInterval</key><array>$entries</array>"
  fi
  cat <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>Label</key><string>$(label_of "$job")</string>
<key>ProgramArguments</key><array><string>/bin/bash</string><string>$SWARM_DIR/scheduled.sh</string><string>$job</string></array>
$sched
<key>EnvironmentVariables</key><dict><key>PATH</key><string>$PATH</string><key>HOME</key><string>$HOME</string></dict>
<key>StandardOutPath</key><string>$SWARM_HOME/logs/launchd-$job.log</string>
<key>StandardErrorPath</key><string>$SWARM_HOME/logs/launchd-$job.log</string>
</dict></plist>
PLIST
}

case "$mode" in
  --uninstall)
    for f in "$agents_dir"/com.vault-swarm."$proj".*.plist; do
      [ -e "$f" ] || continue
      launchctl bootout "gui/$(id -u)" "$f" 2>/dev/null || true; rm -f "$f"; echo "removed $(basename "$f")"
    done ;;
  --apply|show)
    command -v claude >/dev/null || { echo "claude isn't on PATH here; jobs would fail."; exit 1; }
    echo "PATH baked into the jobs: $PATH"
    jobs | while IFS='|' read -r job when days; do
      case "$job" in tick|brief|research|propose|review) ;; *) echo "skip unknown job: $job"; continue;; esac
      echo "• $job at $when on days $days  ->  $(label_of "$job")"
      [ "$mode" = --apply ] || continue
      f="$agents_dir/$(label_of "$job").plist"
      plist_for "$job" "$when" "$days" > "$f"
      launchctl bootout "gui/$(id -u)" "$f" 2>/dev/null || true
      launchctl bootstrap "gui/$(id -u)" "$f" && echo "  installed"
    done
    [ "$mode" = --apply ] || echo "Dry run. Re-run with --apply to install." ;;
  *) echo "usage: install-schedule.sh [--apply|--uninstall]"; exit 1 ;;
esac
