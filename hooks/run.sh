#!/usr/bin/env bash
# 🤖 This file was created with AI
# Harness: Claude Code
# Session Id: session_01LCLeLiAGW1Z8isZKcczUmM
# Supervising engineer: blacksheep-bot
# Humans: add your notes here
#
# Hook entry point: run.sh <Event>, the hook's JSON on stdin.
# Runs the catwalk CLI with Bun from the plugin's own folder.
root="${CLAUDE_PLUGIN_ROOT:-${COPILOT_PLUGIN_ROOT:-${PLUGIN_ROOT:-$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd -P)}}}"
PATH="$PATH:${BUN_INSTALL:-$HOME/.bun}/bin"
# Without Bun the modes can't run; never break the session over it.
command -v bun >/dev/null 2>&1 || exit 0
exec bun "$root/src/cli.ts" hook "$@"
