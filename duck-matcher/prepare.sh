#!/usr/bin/env sh
set -eu
cd "$(dirname "$0")"
PIN=959e4587dab33d7ff849d822b8182e11e7669dfc
if [ ! -d upstream/.git ]; then
  git clone --no-checkout https://github.com/srbhr/Resume-Matcher.git upstream
  git -C upstream checkout --detach "$PIN"
fi
test "$(git -C upstream rev-parse HEAD)" = "$PIN" || { echo "Unexpected upstream commit; use a fresh checkout." >&2; exit 1; }
node patch-upstream.cjs
docker compose build
docker compose up -d
