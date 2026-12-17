#!/usr/bin/env bash
# Rebuild the locked map pages from a fresh satellite edition, then commit and push.
# Usage: HH_PASSWORD=... HH_OWNER_PASSWORD=... tools/deploy.sh /path/to/Home-Hunt-Map-Satellite.html "Dec 8, 2026, 7:25pm PT"
#   HH_PASSWORD        the share password (friends): index.html, briarberry.html
#   HH_OWNER_PASSWORD  the owner password: owner.html, briarberry-owner.html, and it opens tools/owner.enc
#   HH_SATELLITE_OUT   optional: where to write the new satellite edition (the owner page as a file to keep)
# Unlocked pages are only ever written to a temp folder, never into this repo.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"; repo="$(dirname "$here")"
src="$1"; when="${2:-}"
[ -n "${HH_PASSWORD:-}${HH_KEY:-}" ] || { echo "set HH_PASSWORD (or HH_KEY)"; exit 1; }
[ -n "${HH_OWNER_PASSWORD:-}" ] || { echo "set HH_OWNER_PASSWORD (the owner password, saved in Claude memory in the home-hunt-map note)"; exit 1; }
[ -d "$here/node_modules/staticrypt" ] || (cd "$here" && npm install --silent)
tmp="$(mktemp -d)"; trap 'rm -rf "$tmp"' EXIT

lock() {  # lock <in> <out> <share|owner> [title] [button] [instructions]
  local in="$1" out="$2" who="$3"
  if [ "$who" = owner ]; then
    HH_PASSWORD="$HH_OWNER_PASSWORD" HH_KEY="" HH_REMEMBER=hh_owner HH_TITLE="${4:-Home Hunt (owner)}" HH_BUTTON="${5:-Open}" \
      HH_INSTR="${6:-The owner view. Type the owner password.}" node "$here/encrypt.js" "$in" "$out" "$repo/.staticrypt.json"
  else
    HH_TITLE="${4:-Home Hunt Map}" HH_BUTTON="${5:-Open the map}" HH_INSTR="${6:-Homes we looked at in the South Bay. Type the password to open the map.}" \
      node "$here/encrypt.js" "$in" "$out" "$repo/.staticrypt.json"
  fi
  grep -q 'staticryptEncryptedMsgUniqueVariableName' "$out" || { echo "STOP: $out is not locked"; exit 1; }
  if grep -qE 'MAPDATA|"homes":|class="tabp"|<video' "$out"; then echo "STOP: unlocked content found in $out"; exit 1; fi
}

# the map (share and owner views)
python3 "$here/build_map.py" "$src" "$tmp" "$when"
lock "$tmp/share.html" "$repo/index.html" share
lock "$tmp/owner.html" "$repo/owner.html" owner "Home Hunt Map" "Open the map"
[ -n "${HH_SATELLITE_OUT:-}" ] && cp "$tmp/satellite.html" "$HH_SATELLITE_OUT"

# home pages: rebuilt only when their source or the design changed (each one is several MB)
for enc in "$here"/pages/*.src.enc; do
  name="$(basename "$enc" .src.enc)"
  stamp="$(cat "$enc" "$here/build_home.py" "$repo/src/home/home.css" "$repo/src/home/home.js" "$repo/src/shared/base.css" "$repo/src/shared/fonts.css" "$here/owner.enc" | sha256sum | cut -c1-16)"
  if [ -f "$repo/$name.html" ] && [ "$(cat "$here/pages/$name.stamp" 2>/dev/null)" = "$stamp" ]; then continue; fi
  python3 "$here/build_home.py" "$name" "$tmp"
  lock "$tmp/$name.share.html" "$repo/$name.html" share "Home Hunt" "Open the page" "Our notes on this house. Type the password to open it."
  lock "$tmp/$name.owner.html" "$repo/$name-owner.html" owner "Home Hunt (owner)" "Open the page"
  echo "$stamp" > "$here/pages/$name.stamp"
done

cd "$repo"
[ -n "${HH_NO_PUSH:-}" ] && { echo "built and locked; not committed (HH_NO_PUSH)"; exit 0; }
git add -A
git diff --cached --quiet && { echo "no changes"; exit 0; }
# commits go under the repo owner's GitHub account (his no-reply address), so they count on his profile
git -c user.name="${HH_GIT_NAME:-Benson Budiman}" -c user.email="${HH_GIT_EMAIL:-35363246+blbudima@users.noreply.github.com}" \
  commit -q -m "${HH_MSG:-Update map${when:+ (sheet data as of $when)}}

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01FY5VeVqKqszcQ6GzdnzLb9"
git -c push.negotiate=true push -q origin HEAD:main
echo "pushed"
