// Utilidades compartidas por el catálogo y el carrito.
// Debe cargarse antes que los demás scripts de la tienda.
window.A444 = window.A444 || {};

A444.utils = (() => {
  const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const escapeHTML = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => entities[c]);

  // Precios del catálogo, que ya vienen en pesos.
  const money = (value) =>
    new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      maximumFractionDigits: 0,
    }).format(value);

  // Bloquea el desplazamiento de la página mientras haya un diálogo abierto.
  function syncScroll() {
    document.body.style.overflow = document.querySelector('dialog[open]') ? 'hidden' : '';
  }

  // Cierra el diálogo al hacer clic fuera de su caja y restaura el desplazamiento.
  function setupDialog(dialog) {
    dialog.addEventListener('close', syncScroll);
    dialog.addEventListener('click', (event) => {
      if (event.target !== dialog) return;
      const box = dialog.getBoundingClientRect();
      const outside =
        event.clientX < box.left ||
        event.clientX > box.right ||
        event.clientY < box.top ||
        event.clientY > box.bottom;
      if (outside) dialog.close();
    });
  }

  function showDialog(dialog) {
    document.querySelectorAll('dialog[open]').forEach((other) => {
      if (other !== dialog) other.close();
    });
    dialog.showModal();
    dialog.scrollTop = 0;
    syncScroll();
  }

  function setStatus(selector, message, error = false) {
    const element = document.querySelector(selector);
    element.textContent = message;
    element.classList.toggle('is-error', error);
  }

  return { escapeHTML, money, reducedMotion, setupDialog, showDialog, setStatus };
})();
