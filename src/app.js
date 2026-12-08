const menu = document.querySelector('.menu-content');

if (menu) {
  const filters = [...document.querySelectorAll('[data-category]')];
  const search = document.querySelector('.menu-search');
  const input = search.querySelector('input');
  const empty = document.querySelector('#menu-empty');
  const status = document.querySelector('#menu-status');
  const sections = [...menu.querySelectorAll('.menu-section')].map(section => ({
    section,
    count: section.querySelector('.menu-section-heading p'),
    drinks: [...section.querySelectorAll('.menu-drink')]
  }));

  function normalize(text) {
    return text.toLowerCase().replace(/\biced\b/g, 'ice').replace(/\s+/g, ' ').trim();
  }

  function currentCategory() {
    const target = document.getElementById(location.hash.slice(1));
    return target?.closest('.menu-section')?.id ?? '';
  }

  function updateMenu() {
    const category = currentCategory();
    const query = normalize(input.value);
    const terms = query ? query.split(' ') : [];
    let total = 0;

    for (const { section, count, drinks } of sections) {
      const inCategory = !category || section.id === category;
      let visible = 0;
      for (const drink of drinks) {
        const name = normalize(drink.querySelector('h3').textContent);
        drink.hidden = !inCategory || !terms.every(term => name.includes(term));
        if (!drink.hidden) visible += 1;
      }
      section.hidden = visible === 0;
      count.textContent = `${visible} ${visible === 1 ? 'drink' : 'drinks'}`;
      total += visible;
    }

    for (const filter of filters) {
      if (filter.dataset.category === category) filter.setAttribute('aria-current', 'true');
      else filter.removeAttribute('aria-current');
    }

    empty.hidden = total > 0;
    status.textContent = query || category ? `${total} ${total === 1 ? 'drink' : 'drinks'} shown` : '';
  }

  search.hidden = false;
  for (const filter of filters) {
    filter.hidden = false;
    filter.addEventListener('click', event => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
      event.preventDefault();
      const hash = filter.dataset.category ? filter.hash : '';
      if (location.hash !== hash) history.pushState(null, '', hash || location.pathname + location.search);
      updateMenu();
    });
  }

  input.addEventListener('input', updateMenu);
  window.addEventListener('hashchange', updateMenu);
  window.addEventListener('popstate', updateMenu);

  document.querySelector('[data-reset-menu]').addEventListener('click', () => {
    input.value = '';
    history.replaceState(null, '', location.pathname + location.search);
    updateMenu();
    input.focus();
  });

  updateMenu();

  // A featured drink link should still land on its row after the filter changes the layout.
  const target = document.getElementById(location.hash.slice(1));
  if (target?.matches('.menu-drink')) {
    requestAnimationFrame(() => target.scrollIntoView({ block: 'center' }));
  }
}

const installPrompt = document.querySelector('.install-prompt');

if (installPrompt) {
  const storageKey = 'deblack.install.dismissed';
  const quietPeriod = 30 * 24 * 60 * 60 * 1000;
  let installEvent;
  let timer;
  let dismissed = false;

  function isDismissed() {
    try {
      return dismissed || Date.now() - Number(localStorage.getItem(storageKey)) < quietPeriod;
    } catch {
      return dismissed;
    }
  }

  function closeInstallPrompt() {
    clearTimeout(timer);
    installPrompt.hidden = true;
  }

  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    if (isDismissed() || matchMedia('(display-mode: standalone)').matches) return;
    installEvent = event;
    clearTimeout(timer);
    timer = setTimeout(() => { installPrompt.hidden = false; }, 4500);
  });

  installPrompt.querySelector('[data-install]').addEventListener('click', async () => {
    const event = installEvent;
    installEvent = undefined;
    closeInstallPrompt();
    if (!event) return;
    try {
      await event.prompt();
    } catch (error) {
      console.warn('Could not open the installation prompt.', error);
    }
  });

  installPrompt.querySelector('[data-dismiss]').addEventListener('click', () => {
    dismissed = true;
    try {
      localStorage.setItem(storageKey, String(Date.now()));
    } catch {
      // The prompt can still be dismissed for this page view.
    }
    closeInstallPrompt();
  });

  window.addEventListener('appinstalled', closeInstallPrompt);
}

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(error => {
      console.warn('Offline menu setup failed.', error);
    });
  });
}
