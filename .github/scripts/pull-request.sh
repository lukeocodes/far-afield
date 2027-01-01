#!/usr/bin/env bash
# Looks up what a pull request changes and checks it, without running any of it
set -euo pipefail

saves=apps/web/src/play/save.ts
FOUND=$(mktemp -d)
export FOUND
gh api --paginate "repos/$GITHUB_REPOSITORY/pulls/$NUMBER/files?per_page=100" \
  --jq '.[] | .filename, (.previous_filename // empty)' > "$FOUND/files"
cp "$saves" "$FOUND/saves-before"
gh api "repos/$GITHUB_REPOSITORY/contents/$saves?ref=$HEAD" \
  -H 'accept: application/vnd.github.raw+json' > "$FOUND/saves-after"
node .github/scripts/pull-request.ts
