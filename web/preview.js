const grid = document.querySelector('#products');
const dialog = document.querySelector('#detail');
const categoryRail = document.querySelector('.catalog-tools .categories');
const filterStart = document.querySelector('#catalogo-filtros');
const searchInput = document.querySelector('#product-search');
const clearSearch = document.querySelector('#clear-search');
const sortSelect = document.querySelector('#sort');
const resultCount = document.querySelector('#count');
const emptyResults = document.querySelector('#empty-results');
const money = value => new Intl.NumberFormat('es-CO', {style:'currency',currency:'COP',maximumFractionDigits:0}).format(value);
const escapeHTML = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let products = [], category = 'Todas', currentProduct, selection = {}, searchTerm = '', imageRequest = 0, activeImage = '';
const featured = ['donatella','amaranta','ava','mia','giulia','serena','emma','monaco'];
const productCards = new Map();
const byName = (a, b) => a.nombre.localeCompare(b.nombre, 'es');
const featuredRank = slug => featured.includes(slug) ? featured.indexOf(slug) : featured.length;
const byTreintaRank = key => (a, b) => (a.ordenTreinta?.[key] ?? Number.MAX_SAFE_INTEGER) -
  (b.ordenTreinta?.[key] ?? Number.MAX_SAFE_INTEGER) || byName(a, b);
const comparators = {
  featured: (a, b) => a.orden !== undefined ? Number(b.destacado) - Number(a.destacado) || a.orden - b.orden || byName(a, b) : featuredRank(a.slug) - featuredRank(b.slug) || byName(a, b),
  name: byName,
  low: (a, b) => a.precio - b.precio || byName(a, b),
  high: (a, b) => b.precio - a.precio || byName(a, b),
  newest: (a, b) => a.fechaCreacion !== undefined ? b.fechaCreacion - a.fechaCreacion || byName(a, b) : byTreintaRank('newest')(a, b),
  discount: (a, b) => a.descuento !== undefined ? b.descuento - a.descuento || byName(a, b) : byTreintaRank('discount')(a, b),
};
let resultAnimation;

const heroVideo = document.querySelector('.hero-video');
const videoToggle = document.querySelector('.video-toggle');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
function syncVideoControl() {
  videoToggle.innerHTML = heroVideo.paused ? 'Reproducir video <span aria-hidden="true">▷</span>' : 'Pausar video <span aria-hidden="true">Ⅱ</span>';
  videoToggle.setAttribute('aria-label', heroVideo.paused ? 'Reproducir video de portada' : 'Pausar video de portada');
}
heroVideo.addEventListener('play', syncVideoControl);
heroVideo.addEventListener('pause', syncVideoControl);
videoToggle.addEventListener('click', () => {
  if (heroVideo.paused) heroVideo.play().catch(syncVideoControl);
  else heroVideo.pause();
});
if (reducedMotion.matches) { heroVideo.autoplay = false; heroVideo.pause(); }
reducedMotion.addEventListener('change', e => {
  if (e.matches) {
    heroVideo.pause();
    resultAnimation?.cancel();
  }
});
syncVideoControl();

function productCard(p) {
  if (!productCards.has(p.id)) {
    const card = document.createElement('article');
    card.className = 'product';
    const secondPhoto = p.galeriaImagenes?.[1];
    card.innerHTML = `
      <button class="product-photo" data-id="${escapeHTML(p.id)}" aria-label="Ver ${escapeHTML(p.nombre)}">
        <img src="${escapeHTML(p.imagenPrincipal)}" alt="${escapeHTML(p.nombre)}" loading="lazy" width="600" height="900">
        ${secondPhoto ? `<img class="second" src="${escapeHTML(secondPhoto)}" alt="" loading="lazy" width="600" height="900">` : ''}
        <span class="photo-arrow" aria-hidden="true">↗</span>
      </button>
      <div class="product-info"><div><h3>${escapeHTML(p.nombre)}</h3><p>${escapeHTML(p.categoria)}</p></div><span class="product-price">${money(p.precio)}</span></div>
      ${p.colores.length ? `<div class="color-label">${p.colores.length} ${p.colores.length === 1 ? 'color' : 'colores'}</div>` : ''}`;
    productCards.set(p.id, card);
  }
  return productCards.get(p.id);
}

function render(animate = false) {
  const normalize = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const query = normalize(searchTerm);
  const items = products.filter(product => {
    if (category !== 'Todas' && !(product.categorias ?? [product.categoria]).includes(category)) return false;
    const terms = [product.nombre, product.categoria, ...product.colores.map(color => color.nombre)];
    return normalize(terms.join(' ')).includes(query);
  }).sort(comparators[sortSelect.value] ?? comparators.featured);

  const count = `${items.length} ${items.length === 1 ? 'prenda' : 'prendas'}`;
  if (resultCount.textContent !== count) resultCount.textContent = count;
  categoryRail.querySelectorAll('button').forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.filterCategory === category));
  });
  document.querySelectorAll('[data-category]').forEach(link => {
    if (link.dataset.category === category) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  });

  emptyResults.hidden = items.length > 0;
  grid.hidden = items.length === 0;
  const cards = items.map(productCard);
  if (cards.length === grid.childElementCount && cards.every((card, index) => card === grid.children[index])) return;
  grid.replaceChildren(...cards);
  resultAnimation?.cancel();
  if (animate && cards.length && !reducedMotion.matches) {
    resultAnimation = grid.animate([{opacity: .78, transform: 'translateY(4px)'}, {opacity: 1, transform: 'none'}], {duration: 175, easing: 'ease-out'});
  }
}
function setImage(path) {
  if (!path) return;
  activeImage = path;
  const request = ++imageRequest;
  const stage = document.querySelector('.image-stage');
  const image = document.querySelector('#detail-image');
  stage.setAttribute('aria-busy','true');
  document.querySelector('#image-error').hidden = true;
  document.querySelectorAll('#thumbnails button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.path===path)));
  const index = currentProduct.imagenes.findIndex(i=>i.archivo===path);
  document.querySelector('#photo-count').textContent = `${String(index+1).padStart(2,'0')} / ${String(currentProduct.imagenes.length).padStart(2,'0')}`;
  const loader = new Image();
  loader.onload = () => {
    if (request !== imageRequest) return;
    image.src = path;
    stage.setAttribute('aria-busy','false');
  };
  loader.onerror = () => {
    if (request !== imageRequest) return;
    image.removeAttribute('src');
    stage.setAttribute('aria-busy','false');
    document.querySelector('#image-error').hidden = false;
  };
  loader.src = path;
}
function updateVariant() {
  const variants = currentProduct.variantes.filter(v => Object.entries(selection).every(([key,value]) => v.seleccion[key] === value));
  const complete = Object.keys(selection).length === Object.keys(currentProduct.opcionesVariantes).length;
  const match = variants[0];
  const status = document.querySelector('#variant-status');
  status.textContent = !complete ? 'Selecciona tus opciones.' : !match ? 'Esta combinación no está disponible.' : !match.wooId ? 'Disponibilidad por confirmar.' : match.stock > 0 ? 'Disponible.' : 'Agotado.';
  document.querySelector('#detail-price').textContent = money(complete && match ? match.precio : currentProduct.precio);
  if (match?.imagenes?.[0] && (complete || selection.Color)) setImage(match.imagenes[0]);
  document.dispatchEvent(new CustomEvent('active444:selection',{detail:{product:currentProduct,variant:complete?match:null}}));
}
function openProduct(id) {
  currentProduct = products.find(p => p.id === id); if (!currentProduct) return;
  selection = {};
  document.querySelector('#detail-title').textContent = currentProduct.nombre;
  document.querySelector('#detail-category').textContent = currentProduct.categoria;
  document.querySelector('.detail-note').textContent = currentProduct.descripcion || 'Encuentra tu próxima prenda favorita.';
  document.querySelector('#detail-price').textContent = money(currentProduct.precio);
  document.querySelector('#detail-image').alt = currentProduct.nombre;
  document.querySelector('#product-quantity').value=1;
  document.querySelector('#add-status').textContent='';
  document.querySelector('#thumbnails').innerHTML = currentProduct.imagenes.map((img,i)=>`<button data-path="${escapeHTML(img.archivo)}" aria-label="Ver foto ${i+1}" aria-pressed="false"><img src="${escapeHTML(img.archivo)}" alt="" loading="lazy"></button>`).join('');
  setImage(currentProduct.imagenPrincipal);
  document.querySelector('#variant-options').innerHTML = Object.entries(currentProduct.opcionesVariantes).map(([key,values])=>`<fieldset><legend>${escapeHTML(key)}</legend>${values.map(value=>`<button data-key="${escapeHTML(key)}" data-value="${escapeHTML(value)}" aria-pressed="false">${escapeHTML(value)}</button>`).join('')}</fieldset>`).join('');
  updateVariant(); dialog.showModal(); dialog.scrollTop=0;document.querySelector('.detail-copy').scrollTop=0;document.querySelector('#thumbnails').scrollLeft=0;document.body.style.overflow='hidden';
}
grid.addEventListener('click', e => {const button=e.target.closest('[data-id]');if(button)openProduct(button.dataset.id);});

function returnToFilterStart() {
  const toolbar = filterStart.nextElementSibling;
  if (filterStart.getBoundingClientRect().top < toolbar.getBoundingClientRect().top - 2) {
    filterStart.scrollIntoView({behavior: 'instant', block: 'start'});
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

sortSelect.addEventListener('change', () => {
  returnToFilterStart();
  render(true);
});
categoryRail.addEventListener('click', event => {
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
  categoryRail.querySelector('[aria-pressed="true"]').focus({preventScroll: true});
  keepSelectedCategoryVisible();
});
document.querySelector('#thumbnails').addEventListener('click',e=>{const button=e.target.closest('button');if(button)setImage(button.dataset.path);});
function movePhoto(direction) {
  const images=currentProduct.imagenes;
  const index=images.findIndex(i=>i.archivo===activeImage);
  const next=(index+direction+images.length)%images.length;
  setImage(images[next].archivo);
  const thumb=document.querySelectorAll('#thumbnails button')[next];
  const strip=document.querySelector('#thumbnails');
  strip.scrollTo({left:thumb.offsetLeft-strip.offsetLeft-strip.clientWidth/2+thumb.clientWidth/2,behavior:reducedMotion.matches?'instant':'smooth'});
}
document.querySelector('#photo-prev').addEventListener('click',()=>movePhoto(-1));
document.querySelector('#photo-next').addEventListener('click',()=>movePhoto(1));
document.querySelector('#variant-options').addEventListener('click',e=>{const button=e.target.closest('button');if(!button)return;selection[button.dataset.key]=button.dataset.value;button.closest('fieldset').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));updateVariant();});
document.querySelector('.close').addEventListener('click',()=>dialog.close());
dialog.addEventListener('close',()=>document.body.style.overflow=[...document.querySelectorAll('dialog')].some(d=>d.open)?'hidden':'');
dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
const menuToggle=document.querySelector('#menu-toggle');
const mainNav=document.querySelector('#main-nav');
const searchPanel=document.querySelector('#search-panel');
function closeMenu(){mainNav.classList.remove('is-open');menuToggle.setAttribute('aria-expanded','false');menuToggle.setAttribute('aria-label','Abrir menú');}
menuToggle.addEventListener('click',()=>{const open=menuToggle.getAttribute('aria-expanded')!=='true';mainNav.classList.toggle('is-open',open);menuToggle.setAttribute('aria-expanded',String(open));menuToggle.setAttribute('aria-label',open?'Cerrar menú':'Abrir menú');});
mainNav.addEventListener('click', event => {
  const link = event.target.closest('a');
  if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  closeMenu();
  if (link.dataset.category) {
    category = link.dataset.category;
    setSearch('');
    render();
    keepSelectedCategoryVisible();
  }
});
document.addEventListener('click', event => {
  if (!event.target.closest('.storefront-header')) closeMenu();
});
document.querySelector('#cart-toggle').addEventListener('click', closeMenu);
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && mainNav.classList.contains('is-open') && !document.querySelector('dialog[open]')) {
    closeMenu();
    menuToggle.focus();
  }
});
window.matchMedia('(max-width: 940px)').addEventListener('change', closeMenu);
searchInput.addEventListener('input', event => {
  searchTerm = event.target.value.trim();
  clearSearch.hidden = event.target.value.length === 0;
  render();
});
clearSearch.addEventListener('click', () => {
  searchInput.focus();
  setSearch('');
  render(true);
});
searchPanel.addEventListener('submit', event => {
  event.preventDefault();
  filterStart.scrollIntoView({behavior: reducedMotion.matches ? 'instant' : 'smooth', block: 'start'});
});

async function readCatalog(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error('Colección no disponible');
  const data = await response.json();
  if (!Array.isArray(data)) throw new Error('Catálogo inválido');
  return data;
}

async function loadCatalog() {
  if (Array.isArray(window.ACTIVE444_PRODUCTS)) return window.ACTIVE444_PRODUCTS;

  const live = await readCatalog('/store-api/catalog').catch(() => readCatalog('productos.json'));
  if (live.every(product => product.ordenTreinta)) return live;

  // The live preview can be pointed at a theme version that predates these ranks.
  const local = await readCatalog('productos.json').catch(() => []);
  const ranks = new Map(local.map(product => [product.id, product.ordenTreinta]));
  return live.map(product => ({...product, ordenTreinta: product.ordenTreinta ?? ranks.get(product.id)}));
}

loadCatalog().then(data => {
  products = data;
  const categories = [...new Set(data.flatMap(p => p.categorias ?? [p.categoria]))].sort((a,b)=>a.localeCompare(b,'es'));
  categoryRail.innerHTML = ['Todas', ...categories.filter(c=>c!=='Todas')].map((name,i)=>`<button type="button" data-filter-category="${escapeHTML(name)}" aria-pressed="${i===0}">${escapeHTML(name === 'Crop tops' ? 'Tops' : name)}</button>`).join('');
  document.querySelectorAll('#main-nav [data-category]').forEach(link=>{link.hidden=link.dataset.category!=='Todas' && !categories.includes(link.dataset.category);});
  render();
}).catch(() => {
  document.querySelector('#error').hidden = false;
  resultCount.textContent = 'Colección no disponible';
});
