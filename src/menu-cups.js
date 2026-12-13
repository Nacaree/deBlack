// Prototype: what's in the cup, and iced or hot.
//
// 1. Every drink without a photo gets a cut-away drawing of its cup, layer by layer, drawn
//    from RECIPES below. Without JavaScript the plain cup outline (menu-cups.css) stays.
// 2. A drink that comes iced and hot has one entry; its "Iced / Hot" buttons swap the cup.
//    A drink with kinds (Lemon Tea: green or red tea) also has a row of kind buttons that
//    swap the cup the same way, through data-kind on the drink and on each cup.
//
// RECIPES ARE GUESSES until the owner checks them: a drawing should show what's really in
// the drink. Layers go bottom to top; the numbers are shares of the
// drink (they needn't add to 100). Colors are the --ink-* tokens in menu-cups.css.

const RECIPES = {
  'ice-latte': { layers: [['milk', 62], ['espresso', 38]], ice: true },
  'ice-cappuccino': { layers: [['milk', 50], ['espresso', 28], ['foam', 22]], ice: true },
  'ice-americano': { layers: [['americano', 100]], ice: true },
  'ice-mocha': { layers: [['chocolate', 20], ['milk', 48], ['espresso', 32]], ice: true },
  'ice-vanilla-latte': { layers: [['vanilla', 12], ['milk', 53], ['espresso', 35]], ice: true },
  'ice-caramel-latte': { layers: [['caramel', 12], ['milk', 53], ['espresso', 35]], ice: true },
  'ice-matcha': { layers: [['milk', 60], ['matcha', 40]], ice: true },
  'ice-chocolate': { layers: [['cocoa', 100]], ice: true },
  'ice-green-tea': { layers: [['green-tea', 100]], ice: true },
  'ice-red-tea': { layers: [['red-tea', 100]], ice: true },
  'ice-fresh-milk': { layers: [['milk', 100]], ice: true },
  'ice-passion-milk': { layers: [['passion', 22], ['milk', 78]], ice: true },
  'ice-green-lemon-tea': { layers: [['green-tea', 100]], ice: true, lemon: true },
  'ice-red-lemon-tea': { layers: [['red-tea', 100]], ice: true, lemon: true },

  'hot-latte': { layers: [['espresso', 30], ['milk', 55], ['foam', 15]] },
  'hot-cappuccino': { layers: [['espresso', 30], ['milk', 35], ['foam', 35]] },
  'hot-espresso': { layers: [['espresso', 100]], fill: .3 },
  'hot-americano': { layers: [['americano', 100]] },
  'hot-mocha': { layers: [['chocolate', 18], ['espresso', 27], ['milk', 40], ['foam', 15]] },
  'hot-vanilla-latte': { layers: [['vanilla', 10], ['espresso', 27], ['milk', 48], ['foam', 15]] },
  'hot-caramel-latte': { layers: [['caramel', 10], ['espresso', 27], ['milk', 48], ['foam', 15]] },
  'hot-chocolate': { layers: [['cocoa', 85], ['foam', 15]] },
  'hot-green-tea': { layers: [['green-tea', 100]] },
  'hot-red-tea': { layers: [['red-tea', 100]] },
  'hot-fresh-milk': { layers: [['milk', 100]] },
  'hot-green-lemon-tea': { layers: [['green-tea', 100]], lemon: true },
  'hot-red-lemon-tea': { layers: [['red-tea', 100]], lemon: true },

  'strawberry-smoothie': { layers: [['strawberry-blend', 100]] },
  'blueberry-smoothie': { layers: [['blueberry-blend', 100]] },
  'passion-smoothie': { layers: [['passion-blend', 100]] },
  'latte-frappe': { layers: [['coffee-blend', 100]], cream: true },
  'mocha-frappe': { layers: [['mocha-blend', 100]], cream: true },
  'matcha-frappe': { layers: [['matcha-blend', 100]], cream: true },
  'vanilla-frappe': { layers: [['vanilla-blend', 100]], cream: true },
  'caramel-frappe': { layers: [['caramel-blend', 100]], cream: true },
  'chocolate-frappe': { layers: [['chocolate-blend', 100]], cream: true },
  'red-tea-frappe': { layers: [['red-tea-blend', 100]], cream: true },
  'green-tea-frappe': { layers: [['green-tea-blend', 100]], cream: true },

  'strawberry-soda': { layers: [['strawberry', 18], ['soda', 82]], ice: true, bubbles: true },
  'blueberry-soda': { layers: [['blueberry', 18], ['soda', 82]], ice: true, bubbles: true },
  'passion-soda': { layers: [['passion', 18], ['soda', 82]], ice: true, bubbles: true },
  'lemon-soda': { layers: [['lemon', 18], ['soda', 82]], ice: true, bubbles: true }
};

// Cup shapes, matching the outlines in menu-cups.css. A plastic cup for cold drinks, paper for hot.
const CUPS = {
  plastic: { box: [0, 0, 100, 170], rim: [2, 4, 96, 8], top: [6, 94, 12], bottom: [19, 81, 167], fill: .88 },
  paper: { box: [0, 0, 100, 138], rim: [3, 3, 94, 9], top: [7, 93, 12], bottom: [18, 82, 135], fill: .85 }
};
const SVG = 'http://www.w3.org/2000/svg';
let clipCount = 0;

function el(name, attrs, parent) {
  const node = document.createElementNS(SVG, name);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  parent?.append(node);
  return node;
}

function draw(key) {
  const recipe = RECIPES[key];
  const cup = CUPS[key.startsWith('hot-') ? 'paper' : 'plastic'];
  const [tl, tr, topY] = cup.top;
  const [bl, br, bottomY] = cup.bottom;
  // Cream sits above the rim, so a cup with cream gets extra room on top.
  const [x, y, w, h] = cup.box;
  const head = recipe.cream ? 22 : 0;
  const svg = el('svg', { viewBox: `${x} ${y - head} ${w} ${h + head}`, preserveAspectRatio: 'xMidYMax meet', 'aria-hidden': 'true' });
  svg.classList.add('cup', 'cup-drawn');

  const body = `M${tl} ${topY}H${tr}L${br} ${bottomY}H${bl}Z`;
  const clipId = `cup-clip-${++clipCount}`;
  el('path', { d: body }, el('clipPath', { id: clipId }, el('defs', {}, svg)));
  const inside = el('g', { 'clip-path': `url(#${clipId})` }, svg);

  // Layers, bottom to top.
  const height = (bottomY - topY) * (recipe.fill ?? (recipe.cream ? 1 : cup.fill));
  const total = recipe.layers.reduce((sum, [, share]) => sum + share, 0);
  let level = bottomY;
  for (const [ink, share] of recipe.layers) {
    const layer = height * share / total;
    el('rect', { x: 0, y: level - layer, width: 100, height: layer + .5, style: `fill: var(--ink-${ink})` }, inside);
    level -= layer;
  }
  const surface = level;

  if (recipe.ice) {
    for (const [cx, dy, size, turn] of [[28, 8, 17, -8], [55, 4, 18, 12], [74, 14, 15, -15], [40, 30, 16, 20], [64, 38, 17, -5], [32, 56, 14, 10]]) {
      el('rect', { x: cx - size / 2, y: surface + dy, width: size, height: size, rx: 3, class: 'cup-ice', transform: `rotate(${turn} ${cx} ${surface + dy + size / 2})` }, inside);
    }
  }
  if (recipe.bubbles) {
    for (const [cx, dy, r] of [[24, 70, 1.6], [46, 50, 1.2], [70, 64, 1.8], [58, 90, 1.3], [36, 98, 1.5], [66, 110, 1.1], [50, 125, 1.4]]) {
      el('circle', { cx, cy: surface + dy, r, class: 'cup-bubble' }, inside);
    }
  }
  if (recipe.lemon) {
    const cy = surface + 18;
    el('circle', { cx: 62, cy, r: 13, style: 'fill: var(--ink-lemon)' }, inside);
    el('circle', { cx: 62, cy, r: 10, class: 'cup-lemon-flesh' }, inside);
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3;
      el('line', { x1: 62, y1: cy, x2: 62 + 10 * Math.cos(a), y2: cy + 10 * Math.sin(a), class: 'cup-lemon-line' }, inside);
    }
  }

  // The cup itself, drawn over its contents.
  el('path', { d: body, class: 'cup-line' }, svg);
  const [rx, ry, rw, rh] = cup.rim;
  el('rect', { x: rx, y: ry, width: rw, height: rh, class: 'cup-line cup-rim' }, svg);

  // Whipped cream: three stacked swirls on the rim, narrowing to a peak.
  if (recipe.cream) {
    el('path', {
      d: 'M12 4C12 -4 22 -7 30 -6C30 -12 40 -15 46 -14C47 -19 53 -21 56 -18C62 -14 70 -12 70 -6C78 -7 88 -4 88 4Z',
      style: 'fill: var(--ink-cream)',
      class: 'cup-cream'
    }, svg);
  }
  return svg;
}

const drinkList = document.querySelector('.menu-content');
if (drinkList) {
  for (const drink of drinkList.querySelectorAll('.menu-drink')) {
    // Draw each cup that has no photo.
    for (const outline of drink.querySelectorAll('.cup-outline[data-recipe]')) {
      if (!RECIPES[outline.dataset.recipe]) continue;
      const svg = draw(outline.dataset.recipe);
      svg.dataset.form = outline.dataset.form;
      svg.dataset.recipe = outline.dataset.recipe;
      if (outline.dataset.kind) svg.dataset.kind = outline.dataset.kind;
      outline.replaceWith(svg);
    }
    showForm(drink, drink.dataset.show);
  }

  drinkList.addEventListener('click', event => {
    const button = event.target.closest('.drink-forms button[data-form]');
    if (button) showForm(button.closest('.menu-drink'), button.dataset.form);
    const kindButton = event.target.closest('.drink-kinds button[data-kind]');
    if (kindButton) showKind(kindButton.closest('.menu-drink'), kindButton.dataset.kind);
  });
}

// Show one form (iced or hot) of a drink: its cup and its pressed button.
function showForm(drink, form) {
  drink.dataset.show = form;
  for (const button of drink.querySelectorAll('.drink-forms button')) {
    button.setAttribute('aria-pressed', String(button.dataset.form === form));
  }
}

// Show one kind of a drink (green or red tea): its cups and its pressed button.
function showKind(drink, kind) {
  drink.dataset.kind = kind;
  for (const button of drink.querySelectorAll('.drink-kinds button')) {
    button.setAttribute('aria-pressed', String(button.dataset.kind === kind));
  }
}
