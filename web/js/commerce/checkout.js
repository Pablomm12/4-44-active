// Datos del comprador y envío del pedido a CrezcaPay.
(() => {
  const { escapeHTML, setupDialog, showDialog, setStatus } = A444.utils;
  const { request, getPending, setPending, onPendingChange, safePaymentURL, uncertainError } =
    A444.api;
  const { state, refresh, render, dialog: cartDialog, checkoutButton } = A444.cart;
  const checkoutDialog = document.querySelector('#checkout-dialog');
  const payButton = document.querySelector('#pay-button');
  let submitting = false;

  async function openCheckout() {
    if (state.busy || getPending()) return;
    state.busy = true;
    checkoutButton.disabled = true;
    try {
      await refresh();
      if (!state.cart.items.length) throw Error('Tu carrito está vacío.');
      if (!state.cart.payment_methods?.includes('crezcapay'))
        throw Error('CrezcaPay no está disponible en este momento.');
      showDialog(checkoutDialog);
      setStatus('#checkout-status', '');
    } catch (error) {
      setStatus('#cart-status', error.message, true);
    } finally {
      state.busy = false;
      render();
    }
  }

  async function submitOrder(event) {
    event.preventDefault();
    if (submitting || !state.cart?.items?.length) return;
    if (getPending()) {
      setStatus(
        '#checkout-status',
        'Hay un intento de pago pendiente de confirmación. No vuelvas a enviarlo.',
        true,
      );
      return;
    }
    if (!event.target.reportValidity()) return;

    submitting = true;
    payButton.disabled = true;
    payButton.textContent = 'Confirmando tu pedido…';
    const fields = Object.fromEntries(new FormData(event.target));
    const shipping = { ...fields };
    delete shipping.email;
    delete shipping.phone;
    // Verdadero desde que se envía el pedido: a partir de ahí repetir podría cobrar dos veces.
    let processing = false;

    try {
      const confirmedTotal = state.cart.totals.total_price;
      state.cart = await request('cart/update-customer', {
        billing_address: fields,
        shipping_address: shipping,
      });
      render();
      if (state.cart.totals.total_price !== confirmedTotal) {
        setStatus(
          '#checkout-status',
          'El total cambió. Revisa el resumen y vuelve a confirmar.',
          true,
        );
        return;
      }
      if (!state.cart.payment_methods?.includes('crezcapay'))
        throw Error('CrezcaPay no está disponible para este pedido.');

      // Otra pestaña pudo iniciar un pago mientras se actualizaban los datos.
      if (getPending()) {
        setStatus(
          '#checkout-status',
          'Ya hay un pago en curso en otra pestaña. No lo repitas.',
          true,
        );
        return;
      }
      processing = true;
      setPending({ state: 'processing' });
      const result = await request('checkout', {
        billing_address: fields,
        shipping_address: shipping,
        payment_method: 'crezcapay',
        payment_data: [],
        create_account: false,
        expected_total: confirmedTotal,
      });
      const target = safePaymentURL(result.payment_result?.redirect_url);
      if (!target) {
        throw uncertainError(
          'Tu pedido se envió, pero no recibimos un destino de pago válido. No repitas el pago.',
        );
      }
      setPending({ state: 'redirected', orderId: result.order_id, redirect: target.href });
      setStatus('#checkout-status', 'Abriendo el checkout seguro de CrezcaPay…');
      location.assign(target.href);
    } catch (error) {
      if (processing && error.uncertain) {
        setStatus(
          '#checkout-status',
          'No recibimos confirmación del intento. Por seguridad, no vuelvas a enviarlo hasta revisar su estado en la tienda.',
          true,
        );
      } else {
        if (processing) setPending(null);
        setStatus('#checkout-status', error.message, true);
      }
    } finally {
      submitting = false;
      payButton.disabled = !!getPending();
      payButton.textContent = 'Continuar a CrezcaPay ↗';
      render();
    }
  }

  function loadStates() {
    // WordPress los incluye en la página; la vista previa los pide al servidor local.
    const config = window.ACTIVE444?.states
      ? Promise.resolve(window.ACTIVE444)
      : fetch('/store-api/config').then((response) => {
          if (!response.ok) throw Error();
          return response.json();
        });
    config
      .then((data) => {
        const options = Object.entries(data.states || {}).map(
          ([value, label]) => `<option value="${escapeHTML(value)}">${escapeHTML(label)}</option>`,
        );
        document.querySelector('[name=state]').innerHTML =
          '<option value="">Selecciona</option>' + options.join('');
      })
      .catch(() =>
        setStatus(
          '#checkout-status',
          'No pudimos cargar los departamentos. Recarga antes de continuar.',
          true,
        ),
      );
  }

  setupDialog(checkoutDialog);
  checkoutButton.addEventListener('click', openCheckout);
  document.querySelector('#back-to-cart').addEventListener('click', () => showDialog(cartDialog));
  document.querySelector('#checkout-form').addEventListener('submit', submitOrder);
  onPendingChange(() => {
    payButton.disabled = submitting || !!getPending();
    render();
  });
  loadStates();
})();
