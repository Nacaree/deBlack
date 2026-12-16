#!/bin/bash
# Make a menu cup photo: upscale 2x (Upscayl) -> cut out (macOS Vision) -> straighten -> 720 px WebP.
#
#   scripts/cups/make-cup.sh <cup-name> <photo>   one cup, e.g. ice-latte brand/photos/IMG_5666.JPG
#   scripts/cups/make-cup.sh --all                every cup in scripts/cups/sources.txt
#
# Writes src/img/cups/<cup-name>.webp and updates that cup's height in src/menu/index.html.
# Never writes the homepage hero cup (src/img/hero-cup.webp).
# See scripts/cups/README.md.
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$HERE/../.." && pwd)"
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
    "$VENV/bin/python" -c "import sys; from PIL import Image; im=Image.open(sys.argv[1]); w=720; im.resize((w, round(im.height*w/im.width)), Image.LANCZOS).save(sys.argv[2], 'WEBP', quality=90, method=6)" "$from" "$ROOT/src/img/cups/$name.webp"
    echo "$ROOT/src/img/cups/$name.webp: copied from ${src#copy:}"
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
  "$VENV/bin/python" "$HERE/cut.py" "$masker" "$tmp/up.png" "$ROOT/src/img/cups/$name.webp"
  if [[ "$name" == hot-* ]]; then
    # Paper cups on white come out with a lumpy rim: redraw the outline from curves.
    "$VENV/bin/python" "$HERE/hot-curves.py" "$ROOT/src/img/cups/$name.webp" "$ROOT/src/img/cups/$name.webp"
    # Every hot drink shows the Americano's cup: lay this drink's surface into it.
    local surf; surf="$(awk -v n="$name" '$1 == n { print $2, $3, $4, $5 }' "$HERE/hot-surfaces.txt")"
    if [ -n "$surf" ]; then
      # shellcheck disable=SC2086
      "$VENV/bin/python" "$HERE/hot-surface.py" "$ROOT/src/img/cups/$name.webp" "$ROOT/src/img/cups/$name.webp" $surf
    else
      echo "  no surface for $name in hot-surfaces.txt: kept its own cup (measure its surface and add a line)"
    fi
  else
    # Plastic cups: smooth curved sides that keep the bottom rings, ellipse base.
    "$VENV/bin/python" "$HERE/iced-curves.py" "$ROOT/src/img/cups/$name.webp" "$ROOT/src/img/cups/$name.webp"
  fi
  fi

  # Keep the menu's width/height for this cup in step with the new file.
  "$VENV/bin/python" - "$ROOT/src/menu/index.html" "$ROOT/src/img/cups/$name.webp" "$name" <<'PY'
import re, sys
from PIL import Image
page, img, name = sys.argv[1:4]
w, h = Image.open(img).size
s = open(page).read()
pat = r'(/img/cups/' + re.escape(name) + r'\.webp" alt="" )width="\d+" height="\d+"'
s2, n = re.subn(pat, r'\g<1>' + f'width="{w}" height="{h}"', s)
open(page, 'w').write(s2)
print(f'  menu: {n} <img> updated to {w} x {h}' if n else '  menu: not used yet; add an <img class="cup"> for it in src/menu/index.html')
PY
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
  sed -n '2,10p' "$0" | sed 's/^# \{0,1\}//'
  exit 1
fi
echo
echo "Done. Next: bump CACHE in src/sw.js (and add new files to OFFLINE_FILES), then check /menu/."
