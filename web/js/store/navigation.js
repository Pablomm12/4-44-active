// Menú principal del encabezado.
(() => {
  const toggle = document.querySelector('#menu-toggle');
  const nav = document.querySelector('#main-nav');

  function setMenu(open) {
    nav.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
  }
  const closeMenu = () => setMenu(false);

  toggle.addEventListener('click', () => {
    setMenu(toggle.getAttribute('aria-expanded') !== 'true');
  });
  nav.addEventListener('click', (event) => {
    const link = event.target.closest('a');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    closeMenu();
    if (link.dataset.category) A444.catalog.showCategory(link.dataset.category);
  });
  document.addEventListener('click', (event) => {
    if (!event.target.closest('.storefront-header')) closeMenu();
  });
  document.querySelector('#cart-toggle').addEventListener('click', closeMenu);
  document.addEventListener('keydown', (event) => {
    const menuOpen = nav.classList.contains('is-open');
    if (event.key === 'Escape' && menuOpen && !document.querySelector('dialog[open]')) {
      closeMenu();
      toggle.focus();
    }
  });
  window.matchMedia('(max-width: 940px)').addEventListener('change', closeMenu);
})();
