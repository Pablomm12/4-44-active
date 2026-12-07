// Cuadrícula de productos, filtros, búsqueda y orden.
A444.catalog = (() => {
  const { escapeHTML, money, reducedMotion } = A444.utils;
  const { comparators, load } = A444.catalogData;
  const grid = document.querySelector('#products');
  const preferredIds = JSON.parse(document.querySelector('#coleccion').dataset.featured || '[]');
  const preferredRank = new Map(preferredIds.map((id, index) => [id, index]));
  const preferredFirst = (a, b) =>
    (preferredRank.get(a.wooId) ?? preferredIds.length) -
    (preferredRank.get(b.wooId) ?? preferredIds.length);
  const categoryRail = document.querySelector('.catalog-tools .categories');
  const filterStart = document.querySelector('#catalogo-filtros');
  const searchInput = document.querySelector('#product-search');
  const clearSearch = document.querySelector('#clear-search');
  const searchPanel = document.querySelector('#search-panel');
  const sortSelect = document.querySelector('#sort');
  const resultCount = document.querySelector('#count');
  const emptyResults = document.querySelector('#empty-results');
  const productCards = new Map();
  let products = [];
  let category = 'Todas';
  let searchTerm = '';
  let resultAnimation;

  function productCard(product) {
    if (!productCards.has(product.id)) {
      const card = document.createElement('article');
      card.className = 'product';
      const secondPhoto = product.galeriaImagenes?.[1];
      const colors = product.colores.length;
      const soldOut = product.variantes.every((variant) => variant.stock === 0);
      card.innerHTML = `
      <button class="product-photo" data-id="${escapeHTML(product.id)}" aria-label="Ver ${escapeHTML(product.nombre)}${soldOut ? ', agotado' : ''}">
        <img src="${escapeHTML(product.imagenPrincipal)}" alt="${escapeHTML(product.nombre)}" loading="lazy" width="600" height="900">
        ${secondPhoto ? `<img class="second" src="${escapeHTML(secondPhoto)}" alt="" loading="lazy" width="600" height="900">` : ''}
        ${soldOut ? '<span class="product-stock-label">Agotado</span>' : ''}
        <span class="photo-arrow" aria-hidden="true">↗</span>
      </button>
      <div class="product-info"><div><h3>${escapeHTML(product.nombre)}</h3><p>${escapeHTML(product.categoria)}</p></div><span class="product-price">${money(product.precio)}</span></div>
      ${colors ? `<div class="color-label">${colors} ${colors === 1 ? 'color' : 'colores'}</div>` : ''}`;
      productCards.set(product.id, card);
    }
    return productCards.get(product.id);
  }

  // Compara sin tildes ni mayúsculas.
  const normalize = (value) => value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

  function filteredProducts() {
    const query = normalize(searchTerm);
    return products
      .filter((product) => {
        const categories = product.categorias ?? [product.categoria];
        if (category !== 'Todas' && !categories.includes(category)) return false;
        const terms = [
          product.nombre,
          product.categoria,
          ...product.colores.map((color) => color.nombre),
        ];
        return normalize(terms.join(' ')).includes(query);
      })
      .sort((a, b) => {
      const comparator = comparators[sortSelect.value] ?? comparators.featured;
      return (sortSelect.value === 'featured' ? preferredFirst(a, b) : 0) || comparator(a, b);
    });
  }

  function render(animate = false) {
    const items = filteredProducts();

    const count = `${items.length} ${items.length === 1 ? 'prenda' : 'prendas'}`;
    if (resultCount.textContent !== count) resultCount.textContent = count;
    categoryRail.querySelectorAll('button').forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.filterCategory === category));
    });
    document.querySelectorAll('[data-category]').forEach((link) => {
      if (link.dataset.category === category) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });

    emptyResults.hidden = items.length > 0;
    grid.hidden = items.length === 0;
    const cards = items.map(productCard);
    const unchanged =
      cards.length === grid.childElementCount &&
      cards.every((card, index) => card === grid.children[index]);
    if (unchanged) return;

    grid.replaceChildren(...cards);
    resultAnimation?.cancel();
    if (animate && cards.length && !reducedMotion.matches) {
      resultAnimation = grid.animate(
        [
          { opacity: 0.78, transform: 'translateY(4px)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 175, easing: 'ease-out' },
      );
    }
  }

  function returnToFilterStart() {
    const toolbar = filterStart.nextElementSibling;
    if (filterStart.getBoundingClientRect().top < toolbar.getBoundingClientRect().top - 2) {
      filterStart.scrollIntoView({ behavior: 'instant', block: 'start' });
    }
  }

  function keepSelectedCategoryVisible() {
    const selected = categoryRail.querySelector('[aria-pressed="true"]');
    if (!selected) return;
    const rail = categoryRail.getBoundingClientRect();
    const chip = selected.getBoundingClientRect();
    if (chip.left < rail.left || chip.right > rail.right) {
      categoryRail.scrollBy({
        left: chip.left + chip.width / 2 - rail.left - rail.width / 2,
        behavior: reducedMotion.matches ? 'instant' : 'smooth',
      });
    }
  }

  function setSearch(value) {
    searchInput.value = value;
    searchTerm = value.trim();
    clearSearch.hidden = value.length === 0;
  }

  // Lo usa el menú principal para abrir una categoría.
  function showCategory(name) {
    category = name;
    setSearch('');
    render();
    keepSelectedCategoryVisible();
  }

  function buildCategoryButtons() {
    const categories = [...new Set(products.flatMap((p) => p.categorias ?? [p.categoria]))].sort(
      (a, b) => a.localeCompare(b, 'es'),
    );
    categoryRail.innerHTML = ['Todas', ...categories.filter((c) => c !== 'Todas')]
      .map(
        (name, i) =>
          `<button type="button" data-filter-category="${escapeHTML(name)}" aria-pressed="${i === 0}">` +
          `${escapeHTML(name === 'Crop tops' ? 'Tops' : name)}</button>`,
      )
      .join('');
    document.querySelectorAll('#main-nav [data-category]').forEach((link) => {
      link.hidden =
        link.dataset.category !== 'Todas' && !categories.includes(link.dataset.category);
    });
  }

  grid.addEventListener('click', (event) => {
    const button = event.target.closest('[data-id]');
    if (!button) return;
    const product = products.find((p) => p.id === button.dataset.id);
    if (product) A444.productDetail.open(product);
  });
  sortSelect.addEventListener('change', () => {
    returnToFilterStart();
    render(true);
  });
  categoryRail.addEventListener('click', (event) => {
    const button = event.target.closest('[data-filter-category]');
    if (!button || button.dataset.filterCategory === category) return;
    returnToFilterStart();
    category = button.dataset.filterCategory;
    render(true);
    keepSelectedCategoryVisible();
  });
  document.querySelector('#reset-filters').addEventListener('click', () => {
    category = 'Todas';
    setSearch('');
    sortSelect.value = 'featured';
    render(true);
    categoryRail.querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
    keepSelectedCategoryVisible();
  });
  searchInput.addEventListener('input', (event) => {
    searchTerm = event.target.value.trim();
    clearSearch.hidden = event.target.value.length === 0;
    render();
  });
  clearSearch.addEventListener('click', () => {
    searchInput.focus();
    setSearch('');
    render(true);
  });
  searchPanel.addEventListener('submit', (event) => {
    event.preventDefault();
    filterStart.scrollIntoView({
      behavior: reducedMotion.matches ? 'instant' : 'smooth',
      block: 'start',
    });
  });
  reducedMotion.addEventListener('change', (event) => {
    if (event.matches) resultAnimation?.cancel();
  });

  load()
    .then((data) => {
      products = data;
      buildCategoryButtons();
      render();
    })
    .catch(() => {
      document.querySelector('#error').hidden = false;
      resultCount.textContent = 'Colección no disponible';
    });

  return { showCategory };
})();
