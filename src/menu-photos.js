// Trial: a "Photos" toggle on the menu that adds each category's photos under its heading,
// in the left column. A category with several photos fades from one to the next; small dots
// under the photo pick one (and stop the fading there). The drink rows stay text-only, and
// the text-only menu is the default. This file and menu-photos.css hold everything the photo
// view needs, so removing them (and their two tags in menu/index.html) undoes it.

// Category section id (from menu/index.html) → its photos, first one shown first.
// A category not listed gets no photo.
// Photos come from brand/photos/, resized to 854px tall WebP (640px wide for portrait ones):
// cwebp -q 80 -resize 640 0 -metadata none <photo>.jpg -o src/img/drinks/<category id>-<n>.webp
const PHOTOS = {
  ice: [
    { src: 'ice-1', width: 640, height: 847, alt: 'An iced chocolate in a DE BLACK cup' }
  ],
  hot: [
    { src: 'hot-1', width: 640, height: 854, alt: 'A latte with latte art in a DE BLACK paper cup' },
    { src: 'hot-2', width: 640, height: 854, alt: 'A latte in a DE BLACK paper cup, lid resting on top' },
    { src: 'hot-3', width: 640, height: 854, alt: 'A cappuccino dusted with cocoa in a pale blue DE BLACK cup' },
    { src: 'hot-4', width: 640, height: 854, alt: 'Two black coffees in DE BLACK paper cups' },
    { src: 'hot-5', width: 640, height: 852, alt: 'A coffee in a DE BLACK paper cup, lid half on' },
    { src: 'hot-6', width: 1139, height: 854, alt: 'A cappuccino in a DE BLACK paper cup, lid half on' }
  ],
  blend: [
    { src: 'blend-1', width: 640, height: 854, alt: 'A frappe topped with cream and chocolate sauce' },
    { src: 'blend-2', width: 640, height: 854, alt: 'A coffee frappe topped with cream' }
  ]
};

const STORAGE_KEY = 'deblack.menu-view';
const ROTATE_MS = 5000;
const toggle = document.querySelector('.menu-view-toggle');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const slideshows = [];

function showSlide(slideshow, index) {
  slideshow.index = index;
  slideshow.images.forEach((img, i) => {
    img.classList.toggle('is-shown', i === index);
    img.setAttribute('aria-hidden', String(i !== index));
  });
  slideshow.dots.forEach((dot, i) => {
    if (i === index) dot.setAttribute('aria-current', 'true');
    else dot.removeAttribute('aria-current');
  });
}

function addPhotos() {
  for (const [id, photos] of Object.entries(PHOTOS)) {
    const heading = document.querySelector(`#${id} .menu-section-heading`);
    if (!heading || heading.querySelector('.menu-section-photos')) continue;
    const box = document.createElement('div');
    box.className = 'menu-section-photos';
    const frame = document.createElement('div');
    frame.className = 'menu-section-frame';
    const images = photos.map(photo => {
      const img = Object.assign(document.createElement('img'), { alt: photo.alt, loading: 'lazy', decoding: 'async' });
      img.width = photo.width;
      img.height = photo.height;
      img.src = `/img/drinks/${photo.src}.webp`;
      frame.append(img);
      return img;
    });
    box.append(frame);

    const slideshow = { box, images, dots: [], index: 0, paused: false, visible: false };
    if (photos.length > 1) {
      const dots = document.createElement('div');
      dots.className = 'menu-section-dots';
      slideshow.dots = photos.map((_, i) => {
        const dot = Object.assign(document.createElement('button'), { type: 'button' });
        dot.setAttribute('aria-label', `Photo ${i + 1} of ${photos.length}`);
        // Picking a photo keeps it there: the fading stops for this category.
        dot.addEventListener('click', () => { slideshow.paused = true; showSlide(slideshow, i); });
        dots.append(dot);
        return dot;
      });
      box.append(dots);
      slideshows.push(slideshow);
    }
    showSlide(slideshow, 0);
    heading.append(box);
  }
  watchVisibility();
}

// Only categories on screen fade to their next photo.
let observer;
function watchVisibility() {
  if (observer || !('IntersectionObserver' in window)) return;
  observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const slideshow = slideshows.find(s => s.box === entry.target);
      if (slideshow) slideshow.visible = entry.isIntersecting;
    }
  });
  for (const slideshow of slideshows) observer.observe(slideshow.box);
}

setInterval(() => {
  if (reduceMotion.matches || document.hidden || !document.body.classList.contains('has-menu-photos')) return;
  for (const slideshow of slideshows) {
    // Hovering or focusing the photo holds it still, as does picking one with the dots.
    if (slideshow.paused || !slideshow.visible || slideshow.box.matches(':hover, :focus-within')) continue;
    showSlide(slideshow, (slideshow.index + 1) % slideshow.images.length);
  }
}, ROTATE_MS);

function show(photos) {
  if (photos) addPhotos();
  document.body.classList.toggle('has-menu-photos', photos);
  toggle.setAttribute('aria-pressed', String(photos));
}

function remember(photos) {
  try {
    if (photos) localStorage.setItem(STORAGE_KEY, 'photos');
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage is unavailable; the choice lasts for this page view.
  }
}

if (toggle) {
  let saved = false;
  try { saved = localStorage.getItem(STORAGE_KEY) === 'photos'; } catch { /* use the text view */ }
  show(saved);
  toggle.hidden = false;

  toggle.addEventListener('click', () => {
    const photos = toggle.getAttribute('aria-pressed') !== 'true';
    remember(photos);
    // Cross-fade between the two views where the browser can; otherwise switch at once.
    const fade = document.startViewTransition && !reduceMotion.matches;
    if (fade) document.startViewTransition(() => show(photos));
    else show(photos);
  });
}
