#!/usr/bin/env bash
# Build the GitHub Pages site into an output folder (default: _site).
# The site is static: this copies site/, generates recipes.js from the
# README's recipe table and checks that every local file index.html
# references exists.
set -euo pipefail

script_dir="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)"
repo_dir="$(cd -- "$script_dir/.." && pwd -P)"
out="${1:-$repo_dir/_site}"

case "$out" in
  ''|/|"$repo_dir"|"$repo_dir/") printf 'Refusing to build into %s\n' "$out" >&2; exit 2 ;;
esac

rm -rf -- "$out"
mkdir -p -- "$out"
cp -R "$repo_dir/site/." "$out/"
(cd "$repo_dir" && python3 scripts/site-recipes.py) > "$out/recipes.js"
# GitHub Pages: serve files as they are, without Jekyll.
touch "$out/.nojekyll"

missing=0
while IFS= read -r ref; do
  case "$ref" in
    ''|http://*|https://*|mailto:*|data:*|//*|\#*) continue ;;
  esac
  ref="${ref%%#*}"
  if [[ ! -e "$out/$ref" ]]; then
    printf 'Missing site file %s referenced from index.html\n' "$ref" >&2
    missing=1
  fi
done < <(grep -oE '(href|src)="[^"]*"' "$out/index.html" | sed -E 's/^(href|src)="//; s/"$//')
[[ "$missing" -eq 0 ]] || exit 1

printf 'Built site into %s\n' "$out"
