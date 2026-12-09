// El resumen no debe presentar una estimación automática como envío confirmado.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const elements = new Map();
const element = (selector) => {
  if (!elements.has(selector))
    elements.set(selector, {
      addEventListener() {},
      setAttribute() {},
      textContent: '',
      innerHTML: '',
    });
  return elements.get(selector);
};
const context = {
  A444: {
    utils: { escapeHTML: (value) => value, setupDialog() {}, showDialog() {}, setStatus() {} },
    api: {
      // Mantener la carga inicial pendiente: esta prueba solo renderiza datos simulados.
      request: () => new Promise(() => {}),
      getPending: () => null,
      safePaymentURL: () => null,
      plain: (value) => value,
    },
  },
  document: { querySelector: element, querySelectorAll: () => [], addEventListener() {} },
};
vm.runInNewContext(fs.readFileSync(`${__dirname}/../web/js/commerce/cart.js`, 'utf8'), context);
const { state, render } = context.A444.cart;
const money = (selector) => Number(element(selector).textContent.replace(/\D/g, ''));
state.cart = {
  items: [
    {
      key: 'test',
      name: 'Top de prueba',
      quantity: 1,
      quantity_limits: { maximum: 20 },
      totals: { line_total: '140000' },
    },
  ],
  needs_shipping: true,
  totals: {
    total_items: '140000',
    total_shipping: '18000',
    total_price: '158000',
    currency_code: 'COP',
    currency_minor_unit: 0,
  },
};
render();
assert.equal(money('#cart-subtotal'), 140000);
assert.equal(money('#cart-total'), 140000, 'El destino por defecto no infla el subtotal');
assert.equal(element('#cart-total-label').textContent, 'Subtotal');
assert.equal(element('#cart-price-shipping').textContent, '+ envío');
assert.equal(element('#cart-shipping-row').hidden, true);
assert.equal(money('#checkout-total'), 140000);
assert.equal(element('#checkout-price-shipping').textContent, '+ envío');
assert.doesNotMatch(element('#cart-items').innerHTML, /\+ envío|Envío sin costo/);
assert.doesNotMatch(element('#checkout-items').innerHTML, /\+ envío|Envío sin costo/);
assert.equal(element('#cart-shipping-note').hidden, false);

context.A444.shipping = { ready: () => true, render() {} };
render();
assert.equal(money('#cart-total'), 158000);
assert.equal(money('#cart-shipping'), 18000);
assert.equal(money('#checkout-total'), 158000);
assert.equal(element('#cart-total-label').textContent, 'Total');
assert.equal(element('#cart-shipping-note').hidden, true);
assert.equal(element('#cart-price-shipping').hidden, true);
assert.equal(element('#cart-shipping-row').hidden, false);

context.A444.shipping.ready = () => false;
render();
assert.equal(money('#cart-total'), 140000, 'Un destino cambiado oculta la tarifa anterior');
assert.equal(element('#cart-price-shipping').textContent, '+ envío');

context.A444.shipping.ready = () => true;
state.cart.totals.total_shipping = '0';
state.cart.totals.total_price = '140000';
render();
assert.equal(element('#cart-shipping').textContent, 'Sin costo');
assert.doesNotMatch(element('#cart-items').innerHTML, /\+ envío|Envío sin costo/);
assert.equal(money('#cart-total'), 140000);

context.A444.shipping.ready = () => false;
Object.assign(state.cart.totals, {
  total_items_tax: '26600',
  total_discount: '10000',
  total_discount_tax: '1900',
  total_fees: '2000',
  total_fees_tax: '380',
});
render();
assert.equal(money('#cart-subtotal'), 154700, 'Subtotal conserva descuentos e impuestos');
assert.equal(money('#cart-fees'), 2380);
assert.equal(money('#cart-total'), 157080, 'Los cargos se muestran sin incluir envío pendiente');
assert.equal(element('#cart-fees-row').hidden, false);
state.cart.needs_shipping = false;
state.cart.totals.total_price = '157080';
render();
assert.equal(element('#cart-shipping').textContent, 'No aplica');
assert.equal(money('#cart-total'), 157080);

// Un subtotal alto por sí solo no debe prometer envío gratis: la regla viene del servidor.
state.cart.needs_shipping = true;
Object.assign(state.cart.totals, {
  total_items: '560000',
  total_items_tax: '0',
  total_discount: '0',
  total_discount_tax: '0',
  total_fees: '0',
  total_fees_tax: '0',
  total_shipping: '18000',
  total_price: '578000',
});
render();
assert.equal(element('#cart-price-shipping').textContent, '+ envío');
state.cart.extensions = { active444: { free_shipping_in_colombia: true } };
render();
assert.equal(element('#cart-price-shipping').textContent, 'Envío sin costo');
assert.doesNotMatch(element('#cart-items').innerHTML, /\+ envío|Envío sin costo/);
assert.doesNotMatch(element('#checkout-items').innerHTML, /\+ envío|Envío sin costo/);
assert.equal(money('#cart-total'), 560000);
assert.equal(money('#checkout-total'), 560000);
state.cart.extensions.active444.free_shipping_in_colombia = false;
render();
assert.equal(
  element('#cart-price-shipping').textContent,
  '+ envío',
  'Al perder la elegibilidad vuelve + envío',
);
console.log(
  'Carrito: destino pendiente, envío confirmado/gratis, cambio de destino, descuentos e impuestos verificados.',
);
