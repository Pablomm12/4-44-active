// Cotización nativa: consultar envíos no crea pedidos ni necesita pasarela.
A444.shipping = (() => {
  const { state, render: renderCart, renderTotals, amount } = A444.cart;
  const { request, plain, getPending } = A444.api;
  const { escapeHTML, setStatus } = A444.utils;
  const form = document.querySelector('#checkout-form');
  const options = document.querySelector('#shipping-options');
  const button = document.querySelector('#shipping-calculate');
  const fields = ['country', 'state', 'city', 'postcode', 'address_1', 'address_2'];
  let version = 0;
  let timer;
  let queue = Promise.resolve();
  let busy = false;
  let quotedKey = '';
  let error = '';

  const address = () =>
    Object.fromEntries(fields.map((name) => [name, form.elements[name].value.trim()]));
  const key = () => JSON.stringify(address());
  const packages = () => state.cart?.shipping_rates || [];
  const selected = () =>
    packages().length > 0 &&
    packages().every((pack) => pack.shipping_rates.some((rate) => rate.selected));
  const ready = () =>
    !!state.cart &&
    (!state.cart.needs_shipping || (!busy && !error && quotedKey === key() && selected()));

  function render() {
    const needed = state.cart?.needs_shipping;
    const current = quotedKey === key() && !error;
    options.innerHTML = current
      ? packages()
          .map(
            (pack) =>
              `<fieldset class="shipping-package"${
                packages().length > 1 ? '' : ' aria-label="Opciones de envío"'
              }>${packages().length > 1 ? `<legend>${escapeHTML(plain(pack.name || 'Envío'))}</legend>` : ''}` +
              pack.shipping_rates
                .map((rate) => {
                  const price = Number(rate.price) + Number(rate.taxes || 0);
                  return (
                    `<label class="shipping-rate"><input type="radio" name="shipping-${pack.package_id}" ` +
                    `data-package="${pack.package_id}" value="${escapeHTML(rate.rate_id)}" ` +
                    `${rate.selected ? 'checked' : ''} ${busy || getPending() ? 'disabled' : ''}>` +
                    `<span>${escapeHTML(plain(rate.name))}` +
                    `${rate.delivery_time ? `<small>${escapeHTML(plain(rate.delivery_time))}</small>` : ''}</span>` +
                    `<strong>${price === 0 ? 'Gratis' : amount(price, rate)}</strong></label>`
                  );
                })
                .join('') +
              '</fieldset>',
          )
          .join('')
      : '';
    let message =
      'Indica departamento y ciudad para calcular el envío. Si tu zona usa código postal, complétalo también.';
    if (!needed) message = 'Este carrito no requiere envío.';
    else if (busy) message = 'Calculando envío…';
    else if (error) message = error;
    else if (current)
      message = selected()
        ? 'Envío calculado para tu destino.'
        : 'No hay un envío disponible para este destino. Revisa los datos o consulta por WhatsApp en la sección Envíos.';
    setStatus('#shipping-status', message, !!error || (!!needed && current && !selected()));
    renderTotals(ready());
    button.disabled = busy || !!getPending() || !needed;
    button.hidden = !needed || (current && selected());
    document.dispatchEvent(new Event('active444:shipping'));
  }

  async function run(route, body, revision, destinationKey) {
    // Serializar mutaciones: una dirección anterior nunca debe quedar aplicada después de la nueva.
    const task = queue.then(() => request(route, body));
    queue = task.catch(() => {});
    try {
      const cart = await task;
      if (revision !== version) return;
      state.cart = cart;
      quotedKey = destinationKey;
    } catch (failure) {
      if (revision === version)
        error = `${failure.message} Pulsa Calcular envío para volver a intentar.`;
    } finally {
      if (revision === version) {
        busy = false;
        renderCart();
      }
    }
  }

  function recalculate() {
    clearTimeout(timer);
    if (getPending()) return Promise.resolve();
    const revision = ++version;
    quotedKey = '';
    error = '';
    const destination = address();
    busy = false;
    if (!destination.state || !destination.city || !state.cart?.items?.length) {
      renderCart();
      return Promise.resolve();
    }
    busy = true;
    renderCart();
    return run('cart/update-customer', { shipping_address: destination }, revision, key());
  }

  form.addEventListener('input', (event) => {
    if (!fields.includes(event.target.name) || getPending()) return;
    ++version;
    quotedKey = '';
    error = '';
    busy = true;
    clearTimeout(timer);
    renderCart();
    timer = setTimeout(recalculate, 500);
  });
  // Selects y autocompletado también pueden emitir únicamente change.
  form.addEventListener('change', (event) => {
    if (fields.includes(event.target.name)) recalculate();
  });
  button.addEventListener('click', recalculate);
  options.addEventListener('change', (event) => {
    const input = event.target;
    if (!input.matches('input[data-package]') || busy || getPending() || quotedKey !== key())
      return;
    const revision = ++version;
    busy = true;
    error = '';
    renderCart();
    return run(
      'cart/select-shipping-rate',
      { package_id: Number(input.dataset.package), rate_id: input.value },
      revision,
      key(),
    );
  });
  return { render, ready, recalculate };
})();
