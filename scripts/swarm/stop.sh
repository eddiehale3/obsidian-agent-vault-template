#!/usr/bin/env bash
# Stops the SwarmChat server and viewer. /exit each agent first so nothing stops mid-edit.
pkill -f "swarmchat serve" && echo "Server stopped." || echo "Server wasn't running."
pkill -f "swarmchat view" 2>/dev/null || true
