#!/usr/bin/env bash
# commits gallery.json when the run changed it; a push made with the workflow's token starts no other workflow
set -euo pipefail
[ -z "$(git status --porcelain -- gallery.json)" ] && exit 0
git config user.name 'github-actions[bot]'
git config user.email '41898282+github-actions[bot]@users.noreply.github.com'
git add gallery.json
git commit -m 'task: rebuild gallery.json'
git push
