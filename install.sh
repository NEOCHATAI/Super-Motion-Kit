#!/usr/bin/env bash
# Super-Motion-Kit installer bootstrap for macOS and Linux (EXPERIMENTAL: untested on a Mac).
# Windows users: use install.ps1.
#
#   bash install.sh --dir ~/super-motion [--global] [--skip-extras] [--skip-nc] [--skip-deps] [--yes]
#
# It only checks that Node 22+ is available (offering Homebrew if it is not), then runs tools/install.mjs.
# It never signs in anywhere and never accepts a licence for you. Read tools/install.mjs first if you like.
set -e
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
node_major() { node -p 'process.versions.node.split(".")[0]' 2>/dev/null || echo 0; }
if [ "$(node_major)" -lt 22 ]; then
  echo "Node.js 22 or newer is needed (HyperFrames requires it)."
  if command -v brew >/dev/null 2>&1; then
    read -r -p "Install it with Homebrew now (brew install node)? (y/N) " a
    case "$a" in y|Y|yes|YES) brew install node ;; esac
  else
    echo "Install Node 22+ from https://nodejs.org (or install Homebrew from https://brew.sh first), then run this again."
    exit 1
  fi
  [ "$(node_major)" -ge 22 ] || { echo "Node 22+ is still missing; stopping."; exit 1; }
fi
exec node "$HERE/tools/install.mjs" "$@"
