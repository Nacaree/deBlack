# Menu cup photos

Turns a drink photo into a menu cup: `src/img/cups/<cup-name>.webp`, the cup cut out on a transparent background, 720 px wide (sharp on phones, even when a customer zooms in).

How it works: the photo is enlarged 2x with Upscayl (AI upscaling, `high-fidelity-4x` model), the cup is cut out with macOS's built-in subject detection (Vision), straightened if it leans, cropped and shrunk. The cut-out's stair-stepped outline is lightly blurred, its edge fade narrowed to ~1 px, and the outermost pixels recoloured from the cup so no white backdrop shows (`BLUR`, `EDGE`, `INSET` in `cut.py`). Hot cups (`hot-…`) then get their outline redrawn from curves (rim and base ellipses, straight sides; `hot-curves.py`), because white paper on a white backdrop gives a lumpy rim. Every other cup gets its body redrawn the same way (`iced-curves.py`): smooth curved sides that keep the steps of the cup's bottom rings, an ellipse base, and the lid or topping left as cut out (fitting shapes to lids turned flat lids into domes). **Every other hot cup then becomes the Americano's cup with its own drink's surface laid in** (`hot-surface.py`, surfaces measured in `hot-surfaces.txt`), so all hot drinks look alike; a hot cup without a line there keeps its own cup. The Hot Americano is the homepage hero cup resized (`copy:` in `sources.txt`): the hero file is only read. Enlarging first gives sharper print and cleaner edges than cutting from the small photo.

This is separate from the website: the site itself needs only Node. This tool needs a Mac.

## Needs

- macOS 14 or later, with Xcode Command Line Tools (`xcode-select --install`)
- [Upscayl](https://upscayl.org) installed in `/Applications`
- Python 3

The first run sets itself up (a Python environment in `scripts/cups/.venv`, the cut-out tool in `scripts/cups/.build`; both are ignored by git).

## Use

New or replaced photo:

```sh
scripts/cups/make-cup.sh ice-latte brand/photos/IMG_5666.JPG
```

The cup name is the file name the menu uses (`ice-…` iced, `hot-…` hot, or the drink's id). If the menu already shows that cup, its height in `src/menu/index.html` is updated for you. Then add the line to `sources.txt`, so the cup can be rebuilt later.

Rebuild every cup (about 40 seconds each):

```sh
scripts/cups/make-cup.sh --all
```

After either:

1. Bump `CACHE` in `src/sw.js` (and add any new file to `OFFLINE_FILES`).
2. For a new cup, put an `<img class="cup" data-form="ice" src="/img/cups/<name>.webp" alt="" width="720" height="…" loading="lazy">` in the drink's `.cup-stage` in `src/menu/index.html`, in place of its drawing.
3. Look at `/menu/` in both layouts (Lineup and Grid).

## When Vision gets a cup wrong

A clear lid on a grey backdrop can come out with part of it missing (the Blueberry and Strawberry Sodas' rims did, 16 Dec 2026), a lid can come out ragged and boxy (the Iced Chocolate's, cut from a small old photo), or a clear rim's ends can hang like drips or turn up into horns (Iced Matcha, Blueberry Smoothie). Fix the mask by hand and save it as `masks/<cup-name>.png`: a greyscale image the size of the 2x upscaled photo, white where the cup is. `make-cup.sh` then uses it in place of Vision's mask for that cup. Every other step stays the same.

For a dome lid whose rim ends stick out like pointed wings, `lid-rim.py` makes the mask the same way, giving the rim the Iced Latte's rounded profile.

For a frappe or smoothie whose rim ends turn up into horns, `rim-ellipse.py` makes that mask for you (rim redrawn as an ellipse, topping and body kept):

```sh
# upscale the photo first, the same way make-cup.sh does, then:
scripts/cups/.venv/bin/python scripts/cups/rim-ellipse.py scripts/cups/.build/mask <upscaled.png> scripts/cups/masks/<cup-name>.png
scripts/cups/make-cup.sh <cup-name> <photo>
```

## Rules

- **Never touches the homepage hero cup** (`src/img/hero-cup.webp`): the script refuses that name. The hero cup was made separately and the owner likes it as it is.
- The first outline smoothing (mirroring the sides, spline curves) was reverted (14 Dec 2026). The curve redraws in `hot-curves.py` and `iced-curves.py` came later and were approved by the user; iced bodies must keep the bottom rings, not run them into one line.
- Best results come from the owner's original photo files, not copies sent through a chat app (those are shrunk and compressed). Plain white backdrop, one cup, upright.
