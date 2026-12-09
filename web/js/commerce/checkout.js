// Datos del comprador y envío del pedido a CrezcaPay.
(() => {
  const { escapeHTML, setupDialog, showDialog, setStatus } = A444.utils;
  const { request, getPending, setPending, onPendingChange, safePaymentURL, uncertainError } =
    A444.api;
  const { state, refresh, render, dialog: cartDialog, checkoutButton } = A444.cart;
  const checkoutDialog = document.querySelector('#checkout-dialog');
  const payButton = document.querySelector('#pay-button');
  let submitting = false;

  const canPay = () => !!state.cart?.payment_methods?.includes('crezcapay');
  function updatePayButton() {
    payButton.disabled = submitting || !!getPending() || !canPay() || !A444.shipping.ready();
  }

  async function openCheckout() {
    if (state.busy || getPending()) return;
    state.busy = true;
    checkoutButton.disabled = true;
    try {
      await refresh();
      if (!state.cart.items.length) throw Error('Tu carrito está vacío.');
      showDialog(checkoutDialog);
      await A444.shipping.recalculate();
      updatePayButton();
      setStatus(
        '#checkout-status',
        canPay()
          ? ''
          : 'Puedes revisar tus datos. CrezcaPay no está disponible; el pago está deshabilitado.',
        !canPay(),
      );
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
    if (!A444.shipping.ready()) {
      setStatus('#checkout-status', 'Calcula y confirma un envío disponible antes de pagar.', true);
      return;
    }
    if (!canPay()) {
      updatePayButton();
      setStatus('#checkout-status', 'CrezcaPay no está disponible para este pedido.', true);
      return;
    }

    submitting = true;
    state.busy = true;
    event.target.inert = true;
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
      if (!A444.shipping.ready())
        throw Error(
          'No hay un envío confirmado para este destino. Revisa la dirección y calcula de nuevo.',
        );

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
      state.busy = false;
      event.target.inert = false;
      updatePayButton();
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
  document.addEventListener('active444:shipping', updatePayButton);
  checkoutButton.addEventListener('click', openCheckout);
  document.querySelector('#back-to-cart').addEventListener('click', () => showDialog(cartDialog));
  document.querySelector('#checkout-form').addEventListener('submit', submitOrder);
  onPendingChange(() => {
    updatePayButton();
    render();
  });
  loadStates();
})();
