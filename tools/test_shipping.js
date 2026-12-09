// Pruebas de cotización con API simulada, sin red ni pedidos.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(`${__dirname}/../web/js/commerce/shipping.js`, 'utf8');

function fixture() {
  const elements = new Map();
  const element = (selector) => {
    if (!elements.has(selector))
      elements.set(selector, {
        textContent: '',
        innerHTML: '',
        addEventListener(event, callback) {
          this[event] = callback;
        },
      });
    return elements.get(selector);
  };
  const fields = Object.fromEntries(
    ['country', 'state', 'city', 'postcode', 'address_1', 'address_2'].map((name) => [
      name,
      { value: '' },
    ]),
  );
  fields.country.value = 'CO';
  element('#checkout-form').elements = fields;
  const state = {
    cart: {
      items: [{ id: 10 }],
      needs_shipping: true,
      shipping_rates: [],
      totals: { total_price: '140000' },
    },
  };
  const calls = [];
  const pending = [];
  const statuses = {};
  let totalsConfirmed = false;
  const context = {
    A444: {
      cart: {
        state,
        renderTotals(confirmed) {
          totalsConfirmed = confirmed;
        },
        amount: (value) => `COP ${value}`,
        render() {
          element('#checkout-total').textContent = state.cart.totals.total_price;
          context.A444.shipping?.render();
        },
      },
      api: {
        getPending: () => null,
        plain: (value) => value,
        request(route, body) {
          calls.push({ route, body });
          return new Promise((resolve, reject) => pending.push({ resolve, reject }));
        },
      },
      utils: {
        escapeHTML: (value) => String(value).replaceAll('<', '&lt;').replaceAll('"', '&quot;'),
        setStatus: (selector, message) => {
          statuses[selector] = message;
        },
      },
    },
    document: { querySelector: element, dispatchEvent() {} },
    Event: class {},
    setTimeout,
    clearTimeout,
  };
  vm.runInNewContext(source, context);
  const cart = (price = '18000', covered = true) => ({
    items: [{ id: 10 }],
    needs_shipping: true,
    totals: {
      total_shipping: price,
      total_shipping_tax: '0',
      total_price: String(140000 + Number(price)),
    },
    shipping_rates: [
      {
        package_id: 0,
        name: 'Envío',
        shipping_rates: covered
          ? [
              {
                rate_id: 'flat_rate:6',
                name: 'Colombia — 3 a 5 días',
                price,
                taxes: '0',
                selected: true,
              },
            ]
          : [],
      },
    ],
  });
  return {
    shipping: context.A444.shipping,
    fields,
    calls,
    pending,
    element,
    state,
    statuses,
    cart,
    totalsConfirmed: () => totalsConfirmed,
  };
}
const tick = () => new Promise((resolve) => setImmediate(resolve));

(async () => {
  const f = fixture();
  await f.shipping.recalculate();
  assert.equal(f.calls.length, 0, 'Sin destino no se consulta');
  f.fields.state.value = 'CO-CUN';
  f.fields.city.value = 'Bogota';
  let task = f.shipping.recalculate();
  await tick();
  assert.equal(f.shipping.ready(), false);
  assert.equal(f.totalsConfirmed(), false);
  assert.equal(f.calls[0].route, 'cart/update-customer');
  assert.equal(f.calls[0].body.shipping_address.postcode, '', 'Código postal opcional');
  f.pending.shift().resolve(f.cart());
  await task;
  assert.equal(f.shipping.ready(), true);
  assert.equal(f.totalsConfirmed(), true);
  assert.match(f.element('#shipping-options').innerHTML, /3 a 5 días/);

  task = f.element('#shipping-options').change({
    target: {
      matches: () => true,
      dataset: { package: '0' },
      value: 'free_shipping:7',
    },
  });
  await tick();
  assert.equal(f.calls.at(-1).route, 'cart/select-shipping-rate');
  f.pending.shift().resolve(f.cart('0'));
  await task;
  assert.equal(f.totalsConfirmed(), true);

  f.fields.city.value = 'Sin cobertura';
  assert.equal(f.shipping.ready(), false, 'Cambiar destino invalida la tarifa anterior');
  task = f.shipping.recalculate();
  await tick();
  f.pending.shift().resolve(f.cart('0', false));
  await task;
  assert.equal(f.shipping.ready(), false);
  assert.equal(f.totalsConfirmed(), false);
  assert.match(f.statuses['#shipping-status'], /No hay un envío disponible/);

  task = f.shipping.recalculate();
  await tick();
  f.pending.shift().reject(Error('Sin conexión'));
  await task;
  assert.equal(f.shipping.ready(), false);
  assert.equal(f.element('#shipping-calculate').disabled, false, 'Se permite reintentar');

  const old = f.shipping.recalculate();
  await tick();
  f.fields.city.value = 'Nuevo destino';
  const latest = f.shipping.recalculate();
  assert.equal(f.pending.length, 1, 'Las mutaciones se serializan');
  f.pending.shift().resolve(f.cart('11000'));
  await old;
  await tick();
  assert.equal(f.shipping.ready(), false, 'No se confirma una respuesta obsoleta');
  f.pending.shift().resolve(f.cart('18000'));
  await latest;
  assert.equal(f.shipping.ready(), true);
  assert.equal(f.totalsConfirmed(), true);
  assert.equal(
    f.calls.some((call) => call.route === 'checkout'),
    false,
  );
  console.log(
    'Envíos: tarifas, selección, gratuidad, cobertura, error y cambios rápidos de dirección verificados.',
  );
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
