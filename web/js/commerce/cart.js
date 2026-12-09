// Carrito: contenido, cantidades y botón «Añadir al carrito».
A444.cart = (() => {
  const { escapeHTML, setupDialog, showDialog, setStatus } = A444.utils;
  const { request, hasToken, getPending, safePaymentURL, plain } = A444.api;
  const cartDialog = document.querySelector('#cart-dialog');
  const addButton = document.querySelector('#add-to-cart');
  const checkoutButton = document.querySelector('#checkout-open');

  // Estado compartido con checkout.js.
  const state = { cart: null, busy: false };
  let selected = null;
  let pendingCartErrors = [];

  // Importes de la Store API: vienen en unidades menores de la moneda.
  const amount = (value, totals = state.cart?.totals) =>
    new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: totals?.currency_code || 'COP',
      maximumFractionDigits: totals?.currency_minor_unit || 0,
    }).format(Number(value || 0) / 10 ** (totals?.currency_minor_unit || 0));

  function quantityControls(item) {
    const key = escapeHTML(item.key);
    const name = escapeHTML(plain(item.name));
    const disabled = state.busy ? 'disabled' : '';
    const atMaximum = state.busy || item.quantity >= item.quantity_limits.maximum;
    return (
      `<div class="quantity-controls">` +
      `<button data-cart-key="${key}" data-quantity="${item.quantity - 1}" aria-label="Reducir cantidad de ${name}" ${disabled}>−</button>` +
      `<span>${item.quantity}</span>` +
      `<button data-cart-key="${key}" data-quantity="${item.quantity + 1}" aria-label="Aumentar cantidad de ${name}" ${atMaximum ? 'disabled' : ''}>+</button>` +
      `</div>` +
      `<button class="remove-item" data-cart-key="${key}" data-remove="true" ${disabled}>Quitar</button>`
    );
  }

  // «editable» muestra los controles; en el resumen del checkout solo la cantidad.
  function itemMarkup(item, editable) {
    const details = (item.variation || [])
      .map((v) => `${plain(v.attribute)}: ${plain(v.value)}`)
      .join(' · ');
    const name = escapeHTML(plain(item.name));
    return (
      `<article class="cart-item">` +
      `<img src="${escapeHTML(item.images?.[0]?.src || '')}" alt="${name}" width="74" height="105">` +
      `<div><h3>${name}</h3><p>${escapeHTML(details)}</p>` +
      `<p class="line-price">${amount(item.totals.line_total, item.totals)}</p>` +
      (editable ? quantityControls(item) : `<p>Cantidad: ${item.quantity}</p>`) +
      `</div></article>`
    );
  }

  // Si ya se abrió la pasarela, ofrece volver a ese pago en lugar de iniciar otro.
  function renderResumeLink() {
    const resume = document.querySelector('#resume-payment');
    const url = safePaymentURL(getPending()?.redirect);
    resume.hidden = !url;
    if (url) resume.href = url.href;
    checkoutButton.hidden = !!url;
  }

  function renderTotals(shippingConfirmed = false) {
    const cart = state.cart;
    const totals = cart?.totals;
    const merchandise =
      Number(totals?.total_items || 0) +
      Number(totals?.total_items_tax || 0) -
      Number(totals?.total_discount || 0) -
      Number(totals?.total_discount_tax || 0);
    const fees = Number(totals?.total_fees || 0) + Number(totals?.total_fees_tax || 0);
    const shipping = Number(totals?.total_shipping || 0) + Number(totals?.total_shipping_tax || 0);
    const pendingShipping = !!cart?.needs_shipping && !shippingConfirmed;
    const freeBeforeDestination =
      pendingShipping && cart?.extensions?.active444?.free_shipping_in_colombia === true;
    const delivery = !cart?.needs_shipping
      ? 'No aplica'
      : pendingShipping
        ? '+ envío'
        : shipping === 0
          ? 'Sin costo'
          : amount(shipping);

    for (const prefix of ['cart', 'checkout']) {
      document.querySelector(`#${prefix}-subtotal`).textContent = cart ? amount(merchandise) : '—';
      document.querySelector(`#${prefix}-shipping`).textContent = delivery;
      document.querySelector(`#${prefix}-shipping-row`).hidden = pendingShipping;
      document.querySelector(`#${prefix}-fees-row`).hidden = !fees;
      document.querySelector(`#${prefix}-fees`).textContent = amount(fees);
    }
    // WooCommerce puede estimar con el país por defecto o un destino de otra visita.
    // Hasta cotizar el destino actual, mostrar solo el subtotal y no presentar ese envío como confirmado.
    document.querySelector('#cart-total').textContent = cart
      ? amount(pendingShipping ? merchandise + fees : totals.total_price)
      : '—';
    for (const prefix of ['cart', 'checkout']) {
      document.querySelector(`#${prefix}-total-label`).textContent = pendingShipping
        ? 'Subtotal'
        : 'Total';
    }
    document.querySelector('#cart-shipping-note').hidden = !pendingShipping;
    for (const prefix of ['cart', 'checkout']) {
      document.querySelector(`#${prefix}-price-shipping`).textContent = pendingShipping
        ? freeBeforeDestination
          ? 'Envío sin costo'
          : '+ envío'
        : '';
      document.querySelector(`#${prefix}-price-shipping`).hidden = !pendingShipping;
    }
    document.querySelector('#checkout-total').textContent = cart
      ? amount(pendingShipping ? merchandise + fees : totals.total_price)
      : '—';
  }

  function render() {
    const cart = state.cart;
    const items = cart?.items || [];
    const units = items.reduce((total, item) => total + item.quantity, 0);

    document.querySelector('#cart-count').textContent = units;
    document
      .querySelector('#cart-toggle')
      .setAttribute('aria-label', `Abrir carrito, ${units} prendas`);
    document.querySelector('#cart-items').innerHTML = items.length
      ? items.map((item) => itemMarkup(item, true)).join('')
      : '<p class="cart-empty">Tu próximo movimiento empieza aquí.<br>Explora la colección y elige tus favoritos.</p>';
    document.querySelector('#checkout-items').innerHTML = items
      .map((item) => itemMarkup(item, false))
      .join('');
    renderTotals(A444.shipping?.ready() || false);
    A444.shipping?.render();
    checkoutButton.disabled = !items.length || state.busy || !!getPending();

    renderResumeLink();
  }

  function showCartStatus(message) {
    const errors = [
      ...pendingCartErrors,
      ...(state.cart?.errors || []).map((error) => plain(error.message)),
    ];
    pendingCartErrors = [];
    setStatus('#cart-status', [...new Set(errors)].join(' ') || message, errors.length > 0);
  }

  async function refresh() {
    state.cart = await request('cart');
    pendingCartErrors.push(...(state.cart.errors || []).map((error) => plain(error.message)));
    render();
    return state.cart;
  }

  const canAddSelection = () => !!selected?.variant?.wooId && selected.variant.stock >= 1;

  function addButtonLabel(variant, soldOut) {
    if (soldOut) return 'Agotado';
    if (!variant) return 'Selecciona tus opciones';
    return variant.wooId ? 'Añadir al carrito' : 'Producto aún no disponible';
  }

  document.addEventListener('active444:selection', (event) => {
    selected = event.detail;
    const { variant } = selected;
    const soldOut = selected.soldOut || variant?.stock === 0;
    addButton.disabled = state.busy || !canAddSelection();
    addButton.textContent = addButtonLabel(variant, soldOut);
    addButton.classList.toggle('is-sold-out', soldOut);
    const quantityInput = document.querySelector('#product-quantity');
    quantityInput.disabled = soldOut;
    quantityInput.max = variant && !soldOut ? Math.min(99, variant.stock) : 99;
  });

  addButton.addEventListener('click', async () => {
    if (state.busy || !selected?.variant?.wooId) return;
    const variant = selected.variant;
    const quantity = Number(document.querySelector('#product-quantity').value);
    const available = Math.min(99, variant.stock);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > available) {
      setStatus('#add-status', 'Selecciona una cantidad disponible.', true);
      return;
    }
    state.busy = true;
    addButton.disabled = true;
    addButton.textContent = 'Añadiendo…';
    try {
      if (!hasToken()) await refresh();
      state.cart = await request('cart/add-item', { id: variant.wooId, quantity });
      render();
      showCartStatus('Añadido a tu carrito.');
      showDialog(cartDialog);
    } catch (error) {
      setStatus('#add-status', error.message, true);
    } finally {
      state.busy = false;
      render();
      addButton.disabled = !canAddSelection();
      addButton.textContent = 'Añadir al carrito';
    }
  });

  document.querySelector('#cart-toggle').addEventListener('click', async () => {
    showDialog(cartDialog);
    setStatus('#cart-status', 'Actualizando tu carrito…');
    try {
      await refresh();
      showCartStatus(
        getPending()
          ? 'Hay un intento de pago pendiente de confirmación. Evita iniciar otro pago.'
          : '',
      );
    } catch (error) {
      setStatus('#cart-status', error.message, true);
    }
  });

  document.querySelector('#cart-items').addEventListener('click', async (event) => {
    const button = event.target.closest('[data-cart-key]');
    if (!button || state.busy) return;
    state.busy = true;
    render();
    const key = button.dataset.cartKey;
    const quantity = Number(button.dataset.quantity);
    const remove = button.dataset.remove || quantity === 0;
    try {
      state.cart = remove
        ? await request('cart/remove-item', { key })
        : await request('cart/update-item', { key, quantity });
      showCartStatus('Carrito actualizado.');
    } catch (error) {
      setStatus('#cart-status', error.message, true);
    } finally {
      state.busy = false;
      render();
    }
  });

  setupDialog(cartDialog);
  document.querySelectorAll('[data-close]').forEach((button) => {
    button.addEventListener('click', () => document.getElementById(button.dataset.close).close());
  });

  refresh().catch(() =>
    setStatus(
      '#cart-status',
      'No pudimos conectar con la tienda. Vuelve a abrir el carrito para intentar de nuevo.',
      true,
    ),
  );

  return { state, refresh, render, renderTotals, amount, dialog: cartDialog, checkoutButton };
})();
