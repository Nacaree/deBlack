// Prototype: the "Lineup / Grid" switch on the menu. Sets <body data-menu-view>, which
// menu-lineup.css and menu-sheet.css each style. The lineup is the default (and what shows
// without JavaScript); the choice is kept in localStorage.

const STORAGE_KEY = 'deblack-menu-view';
const VIEWS = ['lineup', 'sheet'];
const group = document.querySelector('.menu-views');

function show(view) {
  document.body.dataset.menuView = view;
  for (const button of group.querySelectorAll('[data-view]')) {
    button.setAttribute('aria-pressed', String(button.dataset.view === view));
  }
}

if (group) {
  let saved = null;
  try { saved = localStorage.getItem(STORAGE_KEY); } catch { /* use the default */ }
  if (VIEWS.includes(saved)) show(saved);
  group.hidden = false;

  group.addEventListener('click', event => {
    const button = event.target.closest('[data-view]');
    if (!button) return;
    show(button.dataset.view);
    try { localStorage.setItem(STORAGE_KEY, button.dataset.view); } catch { /* still switches */ }
  });
}
