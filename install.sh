#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
cd -- "$SCRIPT_DIR"

if ! command -v bun >/dev/null 2>&1; then
  printf '%s\n' 'Bun is required. Install it from https://bun.sh and rerun this installer.' >&2
  exit 1
fi

bun install --frozen-lockfile
bun run build
test -s dist/index.js

install_dir="${DEVMATE_INSTALL_DIR:-$HOME/.local/bin}"
mkdir -p -- "$install_dir"
install -m 0755 dist/index.js "$install_dir/devmate"
printf 'Installed DevMate: %s\n' "$install_dir/devmate"
if [[ ":$PATH:" != *":$install_dir:"* ]]; then
  printf 'Add %s to PATH using your shell configuration.\n' "$install_dir"
fi
