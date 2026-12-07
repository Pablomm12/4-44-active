// Ficha de producto: galería, variantes y precio.
// Avisa la selección al carrito con el evento «active444:selection».
A444.productDetail = (() => {
  const { escapeHTML, money, reducedMotion, setupDialog } = A444.utils;
  const dialog = document.querySelector('#detail');
  const thumbnails = document.querySelector('#thumbnails');
  const variantOptions = document.querySelector('#variant-options');
  let currentProduct;
  let selection = {};
  let imageRequest = 0;
  let activeImage = '';

  function setImage(path) {
    if (!path) return;
    activeImage = path;
    // Solo se muestra la última foto pedida, aunque otra anterior cargue más tarde.
    const request = ++imageRequest;
    const stage = document.querySelector('.image-stage');
    const image = document.querySelector('#detail-image');
    stage.setAttribute('aria-busy', 'true');
    document.querySelector('#image-error').hidden = true;
    document
      .querySelectorAll('#thumbnails button')
      .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.path === path)));
    const index = currentProduct.imagenes.findIndex((i) => i.archivo === path);
    const position = String(index + 1).padStart(2, '0');
    const total = String(currentProduct.imagenes.length).padStart(2, '0');
    document.querySelector('#photo-count').textContent = `${position} / ${total}`;

    const loader = new Image();
    loader.onload = () => {
      if (request !== imageRequest) return;
      image.src = path;
      stage.setAttribute('aria-busy', 'false');
    };
    loader.onerror = () => {
      if (request !== imageRequest) return;
      image.removeAttribute('src');
      stage.setAttribute('aria-busy', 'false');
      document.querySelector('#image-error').hidden = false;
    };
    loader.src = path;
  }

  function variantMessage(complete, match, soldOut) {
    if (soldOut) return 'Agotado.';
    if (!complete) return 'Selecciona tus opciones.';
    if (!match) return 'Esta combinación no está disponible.';
    if (!match.wooId) return 'Disponibilidad por confirmar.';
    return match.stock > 0 ? 'Disponible.' : 'Agotado.';
  }

  function updateVariant() {
    const variants = currentProduct.variantes.filter((v) =>
      Object.entries(selection).every(([key, value]) => v.seleccion[key] === value),
    );
    const complete =
      Object.keys(selection).length === Object.keys(currentProduct.opcionesVariantes).length;
    const match = variants[0];
    const soldOut = currentProduct.variantes.every((variant) => variant.stock === 0);

    document.querySelector('#variant-status').textContent = variantMessage(complete, match, soldOut);
    document.querySelector('#detail-price').textContent = money(
      complete && match ? match.precio : currentProduct.precio,
    );
    if (match?.imagenes?.[0] && (complete || selection.Color)) setImage(match.imagenes[0]);

    document.dispatchEvent(
      new CustomEvent('active444:selection', {
        detail: { product: currentProduct, variant: complete ? match : null, soldOut },
      }),
    );
  }

  const thumbnailMarkup = (image, index) =>
    `<button data-path="${escapeHTML(image.archivo)}" aria-label="Ver foto ${index + 1}" aria-pressed="false">` +
    `<img src="${escapeHTML(image.archivo)}" alt="" loading="lazy"></button>`;

  const optionButtonMarkup = (key, value) =>
    `<button data-key="${escapeHTML(key)}" data-value="${escapeHTML(value)}" aria-pressed="false">${escapeHTML(value)}</button>`;

  const optionGroupMarkup = ([key, values]) =>
    `<fieldset><legend>${escapeHTML(key)}</legend>` +
    `${values.map((value) => optionButtonMarkup(key, value)).join('')}</fieldset>`;

  function open(product) {
    currentProduct = product;
    selection = {};
    document.querySelector('#detail-title').textContent = product.nombre;
    document.querySelector('#detail-category').textContent = product.categoria;
    document.querySelector('.detail-note').textContent =
      product.descripcion || 'Encuentra tu próxima prenda favorita.';
    document.querySelector('#detail-price').textContent = money(product.precio);
    document.querySelector('#detail-image').alt = product.nombre;
    document.querySelector('#product-quantity').value = 1;
    document.querySelector('#add-status').textContent = '';
    thumbnails.innerHTML = product.imagenes.map(thumbnailMarkup).join('');
    setImage(product.imagenPrincipal);
    variantOptions.innerHTML = Object.entries(product.opcionesVariantes)
      .map(optionGroupMarkup)
      .join('');
    updateVariant();
    dialog.showModal();
    dialog.scrollTop = 0;
    document.querySelector('.detail-copy').scrollTop = 0;
    thumbnails.scrollLeft = 0;
    document.body.style.overflow = 'hidden';
  }

  function movePhoto(direction) {
    const images = currentProduct.imagenes;
    const index = images.findIndex((i) => i.archivo === activeImage);
    const next = (index + direction + images.length) % images.length;
    setImage(images[next].archivo);
    const thumb = document.querySelectorAll('#thumbnails button')[next];
    thumbnails.scrollTo({
      left:
        thumb.offsetLeft -
        thumbnails.offsetLeft -
        thumbnails.clientWidth / 2 +
        thumb.clientWidth / 2,
      behavior: reducedMotion.matches ? 'instant' : 'smooth',
    });
  }

  thumbnails.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (button) setImage(button.dataset.path);
  });
  document.querySelector('#photo-prev').addEventListener('click', () => movePhoto(-1));
  document.querySelector('#photo-next').addEventListener('click', () => movePhoto(1));
  variantOptions.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    selection[button.dataset.key] = button.dataset.value;
    button
      .closest('fieldset')
      .querySelectorAll('button')
      .forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
    updateVariant();
  });
  document.querySelector('.close').addEventListener('click', () => dialog.close());
  setupDialog(dialog);

  return { open };
})();
