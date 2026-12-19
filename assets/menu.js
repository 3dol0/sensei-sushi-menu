(() => {
  const results = document.querySelector('#menu-results');
  const sections = [...results.querySelectorAll('.menu-section')];
  const categories = document.querySelector('#categories');
  const labels = JSON.parse(document.querySelector('#category-data').textContent);
  const shelf = document.querySelector('#category-shelf');
  const previousCategories = document.querySelector('#shelf-back');
  const nextCategories = document.querySelector('#shelf-next');
  const search = document.querySelector('#search');
  const empty = document.querySelector('#empty');
  const announcer = document.querySelector('#announcer');
  const languageSwitch = document.querySelector('#language-switch');
  const languageGlyph = languageSwitch.querySelector('.language-glyph');
  const motionAllowed = matchMedia('(prefers-reduced-motion: no-preference)');
  let category = 'all';
  let language = 'en';

  const normalize = value => value.toLowerCase().normalize('NFKD')
    .replace(/[\p{M}ـ]/gu, '').replace(/[٠-٩]/g, digit => '٠١٢٣٤٥٦٧٨٩'.indexOf(digit))
    .replace(/ى/g, 'ي').trim().replace(/\s+/g, ' ');
  const catalog = sections.map(section => ({
    element: section,
    id: section.dataset.id,
    items: [...section.querySelectorAll('[data-dish]')].map(item => ({
      element: item,
      searchText: normalize(`${section.dataset.label} ${item.dataset.dish} ${section.dataset.labelAr} ${item.dataset.dishAr}`)
    })),
    groups: [...section.querySelectorAll('.group')]
  }));

  function render() {
    const words = normalize(search.value).split(' ').filter(Boolean);
    let visible = 0;
    for (const section of catalog) {
      const isCategory = category === 'all' || category === section.id;
      let matching = 0;
      for (const item of section.items) {
        const matches = isCategory && words.every(word => item.searchText.includes(word));
        item.element.hidden = !matches;
        matching += Number(matches);
      }
      for (const group of section.groups) {
        group.hidden = !group.querySelector('[data-dish]:not([hidden])');
      }
      section.element.hidden = matching === 0;
      visible += matching;
    }
    empty.hidden = visible !== 0;
    announcer.textContent = language === 'ar'
      ? `عدد الأصناف المعروضة: ${visible.toLocaleString('ar-EG')}.`
      : `${visible} ${visible === 1 ? 'item' : 'items'} shown.`;
  }

  function select(id, animate = true) {
    const changed = category !== id;
    category = id;
    for (const button of categories.querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String(button.dataset.id === id));
    }
    render();
    if (animate && changed && motionAllowed.matches) {
      const section = sections.find(item => !item.hidden);
      section?.animate([{ opacity: .3, transform: 'translateY(9px)' }, { opacity: 1, transform: 'none' }],
        { duration: 270, easing: 'cubic-bezier(.2,.7,.3,1)' });
    }
  }

  for (const [id, label, arLabel] of labels) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'category';
    button.dataset.id = id;
    button.dataset.ar = arLabel;
    button.textContent = label;
    if (id !== 'all') button.style.setProperty('--category-photo', `var(--image-${id})`);
    button.setAttribute('aria-pressed', String(id === category));
    button.addEventListener('click', () => {
      revealCategory(button);
      select(id);
    });
    categories.append(button);
  }

  function updateShelfArrows() {
    const offset = Math.abs(categories.scrollLeft);
    previousCategories.disabled = offset < 6;
    nextCategories.disabled = offset + categories.clientWidth >= categories.scrollWidth - 6;
  }

  for (const [button, direction] of [[previousCategories, -1], [nextCategories, 1]]) {
    button.addEventListener('click', () => categories.scrollBy({
      left: (language === 'ar' ? -direction : direction) * categories.clientWidth * .64,
      behavior: motionAllowed.matches ? 'smooth' : 'instant'
    }));
  }

  shelf.hidden = false;
  categories.addEventListener('scroll', updateShelfArrows, { passive: true });
  new ResizeObserver(updateShelfArrows).observe(categories);
  updateShelfArrows();
  document.querySelector('#search-tools').hidden = false;
  search.addEventListener('input', render);
  document.querySelector('#reset').addEventListener('click', () => {
    search.value = '';
    select('all');
    search.focus();
  });
  document.querySelector('[data-category="combos"]').addEventListener('click', () => {
    search.value = '';
    select('combos', false);
    const button = categories.querySelector('[data-id="combos"]');
    revealCategory(button);
  });

  function revealCategory(button) {
    const item = button.getBoundingClientRect();
    const strip = categories.getBoundingClientRect();
    if (item.left < strip.left || item.right > strip.right) {
      categories.scrollBy(item.left + item.width / 2 - strip.left - strip.width / 2, 0);
    }
  }

  const translations = [...document.querySelectorAll('[data-ar]')].map(element => ({ element, en: element.textContent }));
  const localizedAttributes = ['aria-label', 'alt', 'placeholder', 'title'].flatMap(attribute =>
    [...document.querySelectorAll(`[data-ar-${attribute}]`)].map(element => ({
      element, attribute, en: element.getAttribute(attribute), ar: element.getAttribute(`data-ar-${attribute}`)
    }))
  );

  function setLanguage(value) {
    language = value;
    const arabic = value === 'ar';
    document.documentElement.lang = value;
    document.documentElement.dir = arabic ? 'rtl' : 'ltr';
    document.title = arabic ? 'سينسي سوشي — المنيو' : 'Sensei Sushi — Menu';
    for (const { element, en } of translations) element.textContent = arabic ? element.dataset.ar : en;
    for (const { element, attribute, en, ar } of localizedAttributes) element.setAttribute(attribute, arabic ? ar : en);
    languageGlyph.textContent = arabic ? 'EN' : 'ع';
    languageSwitch.lang = arabic ? 'en' : 'ar';
    languageSwitch.setAttribute('aria-label', arabic ? 'English' : 'العربية');
    languageSwitch.title = arabic ? 'English' : 'العربية';
    const activeCategory = categories.querySelector(`[data-id="${category}"]`);
    revealCategory(activeCategory);
    updateShelfArrows();
    render();
  }

  function storedLanguage() {
    try { return localStorage.getItem('sensei-language') === 'ar' ? 'ar' : 'en'; }
    catch { return 'en'; }
  }

  languageSwitch.addEventListener('click', () => {
    setLanguage(language === 'en' ? 'ar' : 'en');
    try { localStorage.setItem('sensei-language', language); }
    catch { /* Language remains selectable in this session when storage is unavailable. */ }
  });
  languageSwitch.hidden = false;
  setLanguage(storedLanguage());

  const stage = document.querySelector('#stage');
  const composition = document.querySelector('#composition');
  const rotate = document.querySelector('#rotate-platter');
  const motion = matchMedia('(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine)');
  let turn = 0;
  let bounds;
  let frame = 0;
  let point;

  function updateRotateButton() {
    rotate.hidden = !motionAllowed.matches;
  }

  rotate.addEventListener('click', () => {
    turn += 57;
    composition.style.setProperty('--platter-turn', `${turn}deg`);
  });
  motionAllowed.addEventListener('change', updateRotateButton);
  updateRotateButton();

  function resetMotion() {
    bounds = undefined;
    cancelAnimationFrame(frame);
    frame = 0;
    composition.style.removeProperty('transform');
  }

  stage.addEventListener('pointermove', event => {
    if (!motion.matches || event.pointerType !== 'mouse') return;
    bounds ??= stage.getBoundingClientRect();
    point = { x: event.clientX, y: event.clientY };
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const x = (point.x - bounds.left) / bounds.width - 0.5;
      const y = (point.y - bounds.top) / bounds.height - 0.5;
      composition.style.transform = `translate(-50%, -50%) rotateX(${15 - y * 31}deg) rotateY(${-9 + x * 36}deg)`;
    });
  }, { passive: true });

  stage.addEventListener('pointerleave', resetMotion);
  stage.addEventListener('pointercancel', resetMotion);
  motion.addEventListener('change', resetMotion);
  window.addEventListener('resize', resetMotion, { passive: true });
  window.addEventListener('scroll', resetMotion, { passive: true });
})();
