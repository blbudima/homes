#!/usr/bin/env bash
# Rebuild and lock the owner-only Mattress and bed page (bed.html), then commit and push.
# Usage: HH_OWNER_PASSWORD=... tools/deploy_bed.sh ["commit message"]
#   Merge the day's check first: HH_OWNER_PASSWORD=... python3 tools/bed.py day /tmp/day.json
#   HH_NO_PUSH=1 builds and locks without committing.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"; repo="$(dirname "$here")"
[ -n "${HH_OWNER_PASSWORD:-}" ] || { echo "set HH_OWNER_PASSWORD (the owner password, saved in Claude memory in the home-hunt-map note)"; exit 1; }
[ -d "$here/node_modules/staticrypt" ] || (cd "$here" && npm install --silent)
tmp="$(mktemp -d)"; trap 'rm -rf "$tmp"' EXIT
python3 "$here/build_bed.py" "$tmp"
HH_PASSWORD="$HH_OWNER_PASSWORD" HH_KEY="" HH_REMEMBER=hh_owner HH_TITLE="Home Hunt (owner)" HH_BUTTON="Open the page" \
  HH_INSTR="Mattress and bed. Type the owner password." node "$here/encrypt.js" "$tmp/bed.owner.html" "$repo/bed.html" "$repo/.staticrypt.json"
grep -q 'staticryptEncryptedMsgUniqueVariableName' "$repo/bed.html" || { echo "STOP: bed.html is not locked"; exit 1; }
if grep -qE 'window\.BED|"mattresses":|"deals":|data:image/jpeg' "$repo/bed.html"; then echo "STOP: unlocked content found in bed.html"; exit 1; fi
cd "$repo"
[ -n "${HH_NO_PUSH:-}" ] && { echo "built and locked; not committed (HH_NO_PUSH)"; exit 0; }
git add bed.html tools/bed.enc tools/bed-photos.enc
git diff --cached --quiet && { echo "no changes"; exit 0; }
git -c user.name="${HH_GIT_NAME:-Benson Budiman}" -c user.email="${HH_GIT_EMAIL:-35363246+blbudima@users.noreply.github.com}" \
  commit -q -m "${1:-Bed: sale check $(TZ=America/Los_Angeles date +%Y-%m-%d)}

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
git -c push.negotiate=true push -q origin HEAD:main
echo "pushed"
