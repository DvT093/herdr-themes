#!/bin/sh
# Keeps what Claude Code tells its status line, so the Herdr themes can show how full the context is and how much of your limits you used.
# Writes ~/.claude/statusline/<session>.json and latest.json. Nothing leaves your computer.
# Already have a status line? Put its command behind this one and it keeps working:  sh ~/.claude/herdr-feed.sh <your command>
input=$(cat)
feed="$HOME/.claude/statusline"
sid=$(printf '%s' "$input" | tr -d '\n' | sed -n 's/.*"session_id"[[:space:]]*:[[:space:]]*"\([A-Za-z0-9_-]*\)".*/\1/p')
if [ -n "$sid" ] && mkdir -p "$feed" 2>/dev/null; then
  for f in "$sid" latest; do
    printf '%s' "$input" > "$feed/$f.json.$$" && mv "$feed/$f.json.$$" "$feed/$f.json"
  done
fi
if [ $# -gt 0 ]; then
  printf '%s' "$input" | sh -c "$*"
else
  pct=$(printf '%s' "$input" | tr -d '\n' | sed -n 's/.*"context_window"[^}]*}[^}]*"used_percentage"[[:space:]]*:[[:space:]]*\([0-9.]*\).*/\1/p')
  [ -n "$pct" ] && printf 'Context %s%%\n' "$pct"
fi
exit 0
