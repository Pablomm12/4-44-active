// La ciudad se elige de la lista de municipios del departamento: evita combinaciones
// inexistentes (Bogotá en Santander) y nombres mal escritos que cambiarían la tarifa.
// Debe cargarse antes de shipping.js: su evento «change» ha de vaciar la ciudad antes de cotizar.
(() => {
  const { escapeHTML } = A444.utils;
  const form = document.querySelector('#checkout-form');
  const { state, city } = form.elements;

  function fill() {
    const names = A444.municipios[state.value] || [];
    city.innerHTML =
      `<option value="">${state.value ? 'Selecciona tu ciudad' : 'Primero elige el departamento'}</option>` +
      names
        .map((name) => `<option value="${escapeHTML(name)}">${escapeHTML(name)}</option>`)
        .join('');
  }

  form.addEventListener('change', (event) => {
    if (event.target === state) fill();
  });
  fill();
})();
