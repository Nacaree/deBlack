#!/bin/bash
# Make a menu cup photo: upscale 2x (Upscayl) -> cut out (macOS Vision) -> straighten -> 720 px master -> 480 px WebP.
#
#   scripts/cups/make-cup.sh <cup-name> <photo>   one cup, e.g. ice-latte brand/photos/ice-latte.jpg
#   scripts/cups/make-cup.sh --all                every cup in scripts/cups/sources.txt
#
# Writes scripts/cups/full/<cup-name>.webp (the master) and src/img/cups/<cup-name>.webp (the site's
# copy, made by export.py), and updates that cup's size in the pages.
# Never writes the homepage hero cup (src/img/hero-cup.webp).
# See scripts/cups/README.md.
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HERE/../.." && pwd)"
FULL="$HERE/full"
UPSCAYL="${UPSCAYL:-/Applications/Upscayl.app/Contents/Resources}"
MODEL="high-fidelity-4x"
VENV="$HERE/.venv"
TOOL="$HERE/.build/mask"

setup() {
  [ "$(uname)" = Darwin ] || { echo "Needs macOS (the cut-out uses Apple's Vision)." >&2; exit 1; }
  [ -x "$UPSCAYL/bin/upscayl-bin" ] || { echo "Upscayl not found at $UPSCAYL. Install it from upscayl.org, or set UPSCAYL=<app>/Contents/Resources." >&2; exit 1; }
  if [ ! -x "$TOOL" ] || [ "$HERE/mask.swift" -nt "$TOOL" ]; then
    echo "Building the cut-out tool..."
    mkdir -p "$HERE/.build"
    swiftc -O "$HERE/mask.swift" -o "$TOOL"
  fi
  if [ ! -x "$VENV/bin/python" ]; then
    echo "Setting up Python packages (first run only)..."
    python3 -m venv "$VENV"
    "$VENV/bin/pip" -q install -r "$HERE/requirements.txt"
  fi
}

make_cup() {
  local name="$1" src="$2"
  if ! [[ "$name" =~ ^[a-z0-9-]+$ ]]; then echo "Cup name must be like ice-latte (lowercase, dashes): $name" >&2; return 1; fi
  if [ "$name" = hero-cup ]; then echo "Refusing: the homepage hero cup is never touched by this script." >&2; return 1; fi

  local tmp; tmp="$(mktemp -d)"
  trap 'rm -rf "$tmp"' RETURN
  if [[ "$src" == copy:* ]]; then
    # A finished cut-out used as it is, only resized (the Hot Americano is the homepage
    # hero cup, which is read here, never written).
    local from="${src#copy:}"; [[ "$from" = /* ]] || from="$ROOT/$from"
    "$VENV/bin/python" -c "import sys; from PIL import Image; im=Image.open(sys.argv[1]); w=720; im.resize((w, round(im.height*w/im.width)), Image.LANCZOS).save(sys.argv[2], 'WEBP', quality=90, method=6)" "$from" "$FULL/$name.webp"
    echo "$FULL/$name.webp: copied from ${src#copy:}"
    if [ "$name" = hot-americano ]; then
      # The paper cup's stepped base (every other hot cup takes this cup, base included).
      "$VENV/bin/python" "$HERE/hot-base-step.py" "$FULL/$name.webp" "$FULL/$name.webp"
    fi
  else
  local photo
  if [[ "$src" == git:* ]]; then
    local spec="${src#git:}"
    photo="$tmp/source.${spec##*.}"
    git -C "$ROOT" show "$spec" > "$photo"
  else
    photo="$src"; [[ "$photo" = /* ]] || photo="$ROOT/$photo"
    [ -f "$photo" ] || { echo "Photo not found: $photo" >&2; return 1; }
  fi

  echo "Upscaling $name (about 40 seconds)..."
  "$UPSCAYL/bin/upscayl-bin" -i "$photo" -o "$tmp/up.png" -m "$UPSCAYL/models" -n "$MODEL" -s 2 -f png >/dev/null 2>&1
  local masker="$TOOL"
  if [ -f "$HERE/masks/$name.png" ]; then
    # Vision got this cup wrong (e.g. a clear lid on a grey backdrop): use the hand-fixed
    # mask saved for it instead. It matches the 2x upscaled photo pixel for pixel.
    printf '#!/bin/sh\ncp "%s" "$2"\n' "$HERE/masks/$name.png" > "$tmp/masker"; chmod +x "$tmp/masker"
    masker="$tmp/masker"; echo "  using the saved mask masks/$name.png"
  fi
  "$VENV/bin/python" "$HERE/cut.py" "$masker" "$tmp/up.png" "$FULL/$name.webp"
  if [[ "$name" == hot-* ]]; then
    # Paper cups on white come out with a lumpy rim: redraw the outline from curves.
    "$VENV/bin/python" "$HERE/hot-curves.py" "$FULL/$name.webp" "$FULL/$name.webp"
    # Every hot drink shows the Americano's cup: lay this drink's surface into it.
    local surf; surf="$(awk -v n="$name" '$1 == n { print $2, $3, $4, $5 }' "$HERE/hot-surfaces.txt")"
    if [ -n "$surf" ]; then
      # shellcheck disable=SC2086
      "$VENV/bin/python" "$HERE/hot-surface.py" "$FULL/$name.webp" "$FULL/$name.webp" $surf
      if [ "$name" = hot-fresh-milk ]; then
        # White milk shows the Americano's tan inside wall and its shadow ring: a light
        # wall, and the milk flat up to the front rim, as in its photo.
        "$VENV/bin/python" "$HERE/milk-wall.py" "$FULL/$name.webp" "$FULL/$name.webp"
        "$VENV/bin/python" "$HERE/milk-flat.py" "$FULL/$name.webp" "$FULL/hot-americano.webp" "$FULL/$name.webp"
      fi
    else
      echo "  no surface for $name in hot-surfaces.txt: kept its own cup (measure its surface and add a line)"
    fi
  else
    # Plastic cups: smooth curved sides that keep the bottom rings, ellipse base.
    "$VENV/bin/python" "$HERE/iced-curves.py" "$FULL/$name.webp" "$FULL/$name.webp"
    # Frappes and smoothies: another cup's rim (Blueberry Smoothie or Red Tea Frappe), with this cup's own drink.
    local rim_donor rim_flag
    read -r rim_donor rim_flag < <(awk -v n="$name" '$1 == n { print $2, $3 }' "$HERE/rim-swaps.txt")
    if [ -n "$rim_donor" ]; then
      "$VENV/bin/python" "$HERE/rim-swap.py" "$FULL/$rim_donor.webp" "$FULL/$name.webp" "$FULL/$name.webp" $rim_flag
    fi
    # Bodies that lean under the rim: straightened.
    if grep -qx "$name" "$HERE/center-bodies.txt"; then
      "$VENV/bin/python" "$HERE/center-body.py" "$FULL/$name.webp" "$FULL/$name.webp"
    fi
    # Dome lids: wear the Iced Green or Red Tea's lid.
    local donor; donor="$(awk -v n="$name" '$1 == n { print $2 }' "$HERE/lid-swaps.txt")"
    if [ -n "$donor" ]; then
      "$VENV/bin/python" "$HERE/lid-swap.py" "$FULL/$donor.webp" "$FULL/$name.webp" "$FULL/$name.webp"
    fi
    # Bumpy lid outlines: smoothed along the dome.
    if grep -qx "$name" "$HERE/smooth-edges.txt"; then
      "$VENV/bin/python" "$HERE/smooth-edge.py" "$FULL/$name.webp" "$FULL/$name.webp"
    fi
  fi
  fi

  # The site's smaller copy, and the width/height in the pages.
  "$VENV/bin/python" "$HERE/export.py" "$name"
}

setup
if [ "${1:-}" = --all ]; then
  while read -r name src; do
    [[ -z "$name" || "$name" == \#* ]] && continue
    make_cup "$name" "$src"
  done < "$HERE/sources.txt"
elif [ $# -eq 2 ]; then
  make_cup "$1" "$2"
else
  sed -n '2,11p' "$0" | sed 's/^# \{0,1\}//'
  exit 1
fi
echo
echo "Done. Next: bump CACHE in src/sw.js (and add new files to OFFLINE_FILES), then check /menu/."
