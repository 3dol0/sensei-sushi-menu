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

  function select(id) {
    category = id;
    for (const button of categories.querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String(button.dataset.id === id));
    }
    render();
  }

  for (const [id, label, arLabel] of labels) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'category';
    button.dataset.id = id;
    if (id !== 'all') {
      const photo = document.createElement('img');
      photo.className = 'category-photo';
      photo.alt = '';
      photo.width = 192;
      photo.height = 108;
      photo.loading = 'lazy';
      photo.decoding = 'async';
      photo.fetchPriority = 'low';
      photo.src = `assets/photos/${id}-thumb.webp`;
      button.append(photo);
    }
    const categoryLabel = document.createElement('span');
    categoryLabel.textContent = label;
    categoryLabel.dataset.ar = arLabel;
    button.append(categoryLabel);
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
    select('combos');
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

  const composition = document.querySelector('#composition');
  const rotate = document.querySelector('#rotate-platter');
  let turn = 0;

  function updateRotateButton() {
    rotate.hidden = !motionAllowed.matches;
  }

  rotate.addEventListener('click', () => {
    turn += 57;
    composition.style.setProperty('--platter-turn', `${turn}deg`);
  });
  motionAllowed.addEventListener('change', updateRotateButton);
  updateRotateButton();

})();
