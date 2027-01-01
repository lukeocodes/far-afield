#!/usr/bin/env bash
# Looks up what a pull request changes and checks it, without running any of it
set -euo pipefail

# Where the code for saves is, and where it was before the game had its own package
places=(packages/game/src/save.ts apps/web/src/play/save.ts)
FOUND=$(mktemp -d)
export FOUND
gh api --paginate "repos/$GITHUB_REPOSITORY/pulls/$NUMBER/files?per_page=100" \
  --jq '.[] | .filename, (.previous_filename // empty)' > "$FOUND/files"
for saves in "${places[@]}"; do
  if [ -f "$saves" ]; then
    cp "$saves" "$FOUND/saves-before"
    break
  fi
done
for saves in "${places[@]}"; do
  if gh api "repos/$GITHUB_REPOSITORY/contents/$saves?ref=$HEAD" \
    -H 'accept: application/vnd.github.raw+json' > "$FOUND/saves-after"; then
    break
  fi
  : > "$FOUND/saves-after"
done
node .github/scripts/pull-request.ts
