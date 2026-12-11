#!/usr/bin/env bash
# 🤖 This file was created with AI
# Harness: Claude Code
# Session Id: session_01LCLeLmQDibPaP4R8wxnYgr
# Supervising engineer: blacksheep-bot
# Humans: add your notes here
#
# Hook entry point: run.sh <Event> <claude|copilot>, the hook's JSON on stdin.
# Runs catwalk with Bun from the plugin's own folder.
root="$(cd "$(dirname "$(readlink -f "${BASH_SOURCE[0]}")")/.." && pwd -P)"
PATH="$PATH:${BUN_INSTALL:-$HOME/.bun}/bin"
# Without Bun catwalk can't run: never break the session over it.
command -v bun >/dev/null 2>&1 || exit 0
exec bun "$root/src/cli.ts" hook "$@"
