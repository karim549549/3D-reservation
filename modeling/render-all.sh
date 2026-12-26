#!/usr/bin/env bash
# Renders everything the site needs into public/venue. About an hour on a laptop RTX 5050.
set -u
here="$(cd "$(dirname "$0")" && { pwd -W 2>/dev/null || pwd; })"
blender="${BLENDER:-/c/Program Files/Blender Foundation/Blender 5.3/blender.exe}"
out="$here/../public/venue"
run() { "$blender" -b --factory-startup -P "$here/build.py" -- "$@" 2>&1 | grep -E "SHOT|BAKE|LAYOUT|Error" | grep -v HIP; }
seats() { run seats --mood "$1" --size 3840x1738 --samples 48 --out "$out"; }

overview() {
  run bake --mood dusk --samples 128 --atlas 4096 --out "$here/out"
  for mood in dusk night day morning; do run stills --mood $mood --size 2400x1350 --samples 64 --out "$here/../src/stills"; done
  for mood in dusk night day morning; do run backdrop --mood $mood --size 6144x3072 --samples 48 --out "$out"; done
  node "$here/optimize.mjs"
}

# "render-all.sh turn" renders only the 360-degree chair views (about twice the time of the old ones).
turns() { run seats --mood "$1" --size 7680x1738 --samples 48 --full-turn --out "$out"; }
if [ "${1:-}" = turn ]; then
  (turns day; turns morning) &
  (turns dusk; turns night) &
  wait
  node "$here/make-small-turns.mjs"
  echo "ALL DONE"
  exit 0
fi

# "render-all.sh seats" only fills in missing chair views.
([ "${1:-}" = seats ] || overview; seats day; seats morning) &
(seats dusk; seats night) &
wait
echo "ALL DONE"
