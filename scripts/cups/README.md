# Menu cup photos

Turns a drink photo into a menu cup: `src/img/cups/<cup-name>.webp`, the cup cut out on a transparent background, 480 px wide (sharp at 2x at the largest size the site shows).

The finished 720 px cup is kept in `full/<cup-name>.webp`, outside the site: the steps here measure in its pixels and reuse parts of other cups, so never shrink those files. `export.py <cup-name>` (or `--all`) makes the 480 px copy from it; `make-cup.sh` runs it for you.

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
scripts/cups/make-cup.sh ice-latte brand/photos/ice-latte.jpg
```

The cup name is the file name the menu uses (`ice-…` iced, `hot-…` hot, or the drink's id). If the menu already shows that cup, its height in `src/menu/index.html` is updated for you. Then add the line to `sources.txt`, so the cup can be rebuilt later.

Rebuild every cup (about 40 seconds each):

```sh
scripts/cups/make-cup.sh --all
```

After either:

1. Bump `CACHE` in `src/sw.js` (and add any new file to `OFFLINE_FILES`).
2. For a new cup, put an `<img class="cup" data-form="ice" src="/img/cups/<name>.webp" alt="" width="480" height="…" loading="lazy">` in the drink's `.cup-stage` in `src/menu/index.html`.
3. Look at `/menu/` on a phone and a computer.

## When Vision gets a cup wrong

A clear lid on a grey backdrop can come out with part of it missing (the Blueberry and Strawberry Sodas' rims did, 16 Dec 2026), a lid can come out ragged and boxy (the Iced Chocolate's, cut from a small old photo), or a clear rim's ends can hang like drips or turn up into horns (Iced Matcha, Blueberry Smoothie). Fix the mask by hand and save it as `masks/<cup-name>.png`: a greyscale image the size of the 2x upscaled photo, white where the cup is. `make-cup.sh` then uses it in place of Vision's mask for that cup. Every other step stays the same.

For a dome lid whose rim ends stick out like pointed wings, `lid-rim.py` makes the mask the same way, giving the rim the Iced Latte's rounded profile.

For a frappe or smoothie whose rim ends turn up into horns, `rim-ellipse.py` makes that mask for you (rim redrawn as an ellipse, topping and body kept):

```sh
# upscale the photo first, the same way make-cup.sh does, then:
scripts/cups/.venv/bin/python scripts/cups/rim-ellipse.py scripts/cups/.build/mask <upscaled.png> scripts/cups/masks/<cup-name>.png
scripts/cups/make-cup.sh <cup-name> <photo>
```

## Rims and lids made alike (17 Dec 2026)

Steps that run on the finished cut-out, after the curve redraw:

- **Frappe and smoothie rims** (`rim-swap.py`, cups listed in `rim-swaps.txt` with their donor): these photos showed a frosted white band and white backdrop inside the clear rim. The Vanilla Frappe wears the Blueberry Smoothie's rim (its ring and front lip laid over the cup's own drink colour). The Chocolate and Matcha Frappes and the Passion Smoothie wear the Red Tea Frappe's rim with `--tint` (the user's pick, 17 Dec 2026): the Red Tea's rim as it is, its orange swapped for this cup's drink, so the band under the lip is drink-coloured. The outline under the rim is the Red Tea's too, so the rim overhangs the body the same way; the Matcha's and Passion Smoothie's bodies, which leaned left, are then straightened under the rim (`center-body.py`, `center-bodies.txt`; the user's call, 17 Dec 2026). The Blueberry's rim on these looked double-lidded, and recolouring their own rims was rejected twice. The cup's own topping is kept. Rebuild these cups after changing a donor.
- **Dome lids** (`lid-swap.py`, cups listed in `lid-swaps.txt`): the Iced Green and Red Lemon Teas and the Passion Soda wear the Iced Green Tea's or Red Tea's lid (the user's pick): the donor's whole lid is put on this cup's body, and the drink seen through its rim takes this drink's colour. The donor must be built first; rebuild these cups after changing a donor.
- **Hot cups' stepped base** (`hot-base-step.py`, run on the Hot Americano after it is copied; every other hot cup takes the Americano's cup): the lower cup is redrawn like the Caramel Frappe's paper cup (the user's pick, 17 Dec 2026): straight sides, a line across the cup meeting each side at a corner, the outline stepping in 5 px there, a straight-sided bottom band and a bottom edge as curved as the line, its corners rounded 9 px. A first, rounded version looked like a bowl and was replaced the same day. Where the new outline lies outside the old one, each row's outer 70 px are stretched from the old edge to the new, so the side's shading keeps its width (a nearest-colour fill made a pale triangle above the line; fixed the same day).
- **Hot Fresh Milk** (`milk-wall.py`, then `milk-flat.py`, after its surface is laid in): the Americano's tan inside wall above the milk made light grey, and the milk's front edge drawn flat up to the rim with no shadow ring, as in its photo (the user's call, 17 Dec 2026).
- **Smoothed lid outlines** (`smooth-edge.py`, cups listed in `smooth-edges.txt`, run after the lid swap): the dome lids (Iced Green and Red Tea, both Lemon Teas, Passion Soda) had bumpy edges from the cut-out. This smooths the outline of the dome (above the rim's shoulder) and redraws it with soft edges; the rest of the cup is untouched (17 Dec 2026).

## Rules

- **Never touches the homepage hero cup** (`src/img/hero-cup.webp`): the script refuses that name. The hero cup was made separately and the owner likes it as it is.
- The first outline smoothing (mirroring the sides, spline curves) was reverted (14 Dec 2026). The curve redraws in `hot-curves.py` and `iced-curves.py` came later and were approved by the user; iced bodies must keep the bottom rings, not run them into one line.
- Best results come from the owner's original photo files, not copies sent through a chat app (those are shrunk and compressed). Plain white backdrop, one cup, upright.
