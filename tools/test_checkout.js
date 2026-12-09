// Pruebas del checkout con API simulada: no contactan WordPress ni crean pagos reales.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(`${__dirname}/../web/js/commerce/checkout.js`, 'utf8');

function fixture(methods = [], items = [{ id: 1 }]) {
  const elements = new Map();
  const element = (selector) => {
    if (!elements.has(selector))
      elements.set(selector, {
        disabled: false,
        addEventListener(name, callback) {
          this[name] = callback;
        },
      });
    return elements.get(selector);
  };
  const state = { cart: { items, payment_methods: methods, totals: { total_price: '100000' } } };
  const calls = [];
  const statuses = {};
  let pending = null;
  let pendingChange;
  let opened = false;
  let customerMethods = methods;
  const api = {
    async request(route) {
      calls.push(route);
      if (route === 'cart/update-customer') {
        return { ...state.cart, payment_methods: customerMethods };
      }
      return { order_id: 1, payment_result: { redirect_url: 'https://example.test/pay' } };
    },
    getPending: () => pending,
    setPending: (value) => {
      pending = value;
    },
    onPendingChange: (callback) => {
      pendingChange = callback;
    },
    safePaymentURL: (value) => (value ? new URL(value) : null),
    uncertainError: (message) => Error(message),
  };
  vm.runInNewContext(source, {
    A444: {
      shipping: { ready: () => true, recalculate: async () => {} },
      utils: {
        escapeHTML: (value) => value,
        setupDialog() {},
        showDialog() {
          opened = true;
        },
        setStatus: (selector, message) => {
          statuses[selector] = message;
        },
      },
      api,
      cart: {
        state,
        refresh: async () => {},
        render() {},
        checkoutButton: element('#checkout-open'),
      },
    },
    document: { querySelector: element, addEventListener() {} },
    window: { ACTIVE444: { states: { SAN: 'Santander' } } },
    FormData: class {
      *[Symbol.iterator]() {
        yield ['country', 'CO'];
      }
    },
    location: {
      assign() {
        calls.push('redirect');
      },
    },
  });
  return {
    element,
    calls,
    statuses,
    opened: () => opened,
    customerMethods: (value) => {
      customerMethods = value;
    },
    pending: (value) => {
      pending = value;
      pendingChange();
    },
    open: () => element('#checkout-open').click(),
    submit: () =>
      element('#checkout-form').submit({
        preventDefault() {},
        target: { reportValidity: () => true },
      }),
  };
}

(async () => {
  const unavailable = fixture();
  await unavailable.open();
  assert.equal(unavailable.opened(), true, 'El formulario abre sin pasarela');
  assert.equal(unavailable.element('#pay-button').disabled, true);
  assert.match(unavailable.statuses['#checkout-status'], /CrezcaPay no está disponible/);
  await unavailable.submit();
  assert.deepEqual(
    unavailable.calls,
    [],
    'Ni un submit programático actualiza datos o inicia pagos',
  );
  unavailable.pending(null);
  assert.equal(
    unavailable.element('#pay-button').disabled,
    true,
    'Los eventos de pago no habilitan una pasarela ausente',
  );

  const available = fixture(['crezcapay']);
  await available.open();
  assert.equal(available.element('#pay-button').disabled, false);
  await available.submit();
  assert.deepEqual(available.calls, ['cart/update-customer', 'checkout', 'redirect']);
  assert.equal(
    available.element('#pay-button').disabled,
    true,
    'El intento pendiente bloquea otro pago',
  );

  const disappears = fixture(['crezcapay']);
  disappears.customerMethods([]);
  await disappears.open();
  await disappears.submit();
  assert.deepEqual(
    disappears.calls,
    ['cart/update-customer'],
    'Se vuelve a verificar la pasarela antes de enviar el pedido',
  );
  assert.equal(disappears.element('#pay-button').disabled, true);

  const empty = fixture([], []);
  await empty.open();
  assert.equal(empty.opened(), false, 'Un carrito vacío no abre el checkout');
  const pending = fixture(['crezcapay']);
  pending.pending({ state: 'processing' });
  await pending.open();
  await pending.submit();
  assert.equal(pending.opened(), false);
  assert.deepEqual(pending.calls, [], 'No se repite un pago pendiente');
  console.log(
    'Checkout: apertura sin pasarela, pago disponible, pérdida de pasarela, carrito vacío y pago pendiente verificados.',
  );
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
