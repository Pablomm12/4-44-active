// Comprueba los datos de municipios y que la lista de ciudades siga al departamento.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const read = (file) => fs.readFileSync(`${__dirname}/../web/js/commerce/${file}`, 'utf8');

const A444 = { utils: { escapeHTML: (text) => String(text).replace(/&/g, '&amp;').replace(/"/g, '&quot;') } };
vm.runInNewContext(read('municipios.js'), { A444 });
const data = A444.municipios;

const total = Object.values(data).reduce((sum, names) => sum + names.length, 0);
assert.equal(Object.keys(data).length, 33, '32 departamentos y Bogotá');
assert.ok(total > 1100 && total < 1120, `municipios inesperados: ${total}`);
for (const [code, names] of Object.entries(data)) {
  assert.match(code, /^CO-[A-Z]{2,3}$/);
  assert.equal(new Set(names).size, names.length, `repetidos en ${code}`);
}
assert.ok(data['CO-SAN'].includes('Bucaramanga') && data['CO-SAN'].includes('Floridablanca'));
assert.ok(!data['CO-SAN'].includes('Bogotá, D.C.'), 'Bogotá no está en Santander');
assert.equal(JSON.stringify(data['CO-DC']), JSON.stringify(['Bogotá, D.C.']));

const listeners = {};
const city = { innerHTML: '', value: '' };
const state = { value: '' };
const form = { elements: { state, city }, addEventListener: (name, fn) => (listeners[name] = fn) };
vm.runInNewContext(read('ciudad.js'), { A444: { ...A444, municipios: data }, document: { querySelector: () => form } });
assert.match(city.innerHTML, /Primero elige el departamento/);
state.value = 'CO-SAN';
listeners.change({ target: state });
assert.match(city.innerHTML, /Selecciona tu ciudad/);
assert.match(city.innerHTML, /value="Bucaramanga"/);
assert.doesNotMatch(city.innerHTML, /Medell/, 'No mezcla departamentos');
state.value = 'CO-ANT';
listeners.change({ target: state });
assert.match(city.innerHTML, /Medell/);
assert.doesNotMatch(city.innerHTML, /Bucaramanga/);
listeners.change({ target: city });
assert.match(city.innerHTML, /Medell/, 'Solo el departamento reconstruye la lista');
console.log(`Ciudad: ${total} municipios en 33 departamentos; la lista sigue al departamento.`);
