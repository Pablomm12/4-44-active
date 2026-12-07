// Carga y ordenamiento del catálogo. No toca la página.
A444.catalogData = (() => {
  const featured = ['donatella', 'amaranta', 'ava', 'mia', 'giulia', 'serena', 'emma', 'monaco'];

  const byName = (a, b) => a.nombre.localeCompare(b.nombre, 'es');

  const featuredRank = (slug) =>
    featured.includes(slug) ? featured.indexOf(slug) : featured.length;

  const byTreintaRank = (key) => (a, b) =>
    (a.ordenTreinta?.[key] ?? Number.MAX_SAFE_INTEGER) -
      (b.ordenTreinta?.[key] ?? Number.MAX_SAFE_INTEGER) || byName(a, b);

  // Las claves coinciden con los valores del selector «Ordenar».
  const comparators = {
    featured: (a, b) =>
      a.orden !== undefined
        ? Number(b.destacado) - Number(a.destacado) || a.orden - b.orden || byName(a, b)
        : featuredRank(a.slug) - featuredRank(b.slug) || byName(a, b),
    name: byName,
    low: (a, b) => a.precio - b.precio || byName(a, b),
    high: (a, b) => b.precio - a.precio || byName(a, b),
    newest: (a, b) =>
      a.fechaCreacion !== undefined
        ? b.fechaCreacion - a.fechaCreacion || byName(a, b)
        : byTreintaRank('newest')(a, b),
    discount: (a, b) =>
      a.descuento !== undefined
        ? b.descuento - a.descuento || byName(a, b)
        : byTreintaRank('discount')(a, b),
  };

  async function read(url) {
    const response = await fetch(url);
    if (!response.ok) throw new Error('Colección no disponible');
    const data = await response.json();
    if (!Array.isArray(data)) throw new Error('Catálogo inválido');
    return data;
  }

  async function load() {
    // WooCommerce desactivado: muestra el aviso de colección no disponible.
    if (window.ACTIVE444?.available === false) throw new Error('Colección no disponible');

    // En WordPress el catálogo ya viene incluido en la página.
    if (Array.isArray(window.ACTIVE444_PRODUCTS)) return window.ACTIVE444_PRODUCTS;

    const live = await read('/store-api/catalog').catch(() => read('productos.json'));
    if (live.every((product) => product.ordenTreinta)) return live;

    // The live preview can be pointed at a theme version that predates these ranks.
    const local = await read('productos.json').catch(() => []);
    const ranks = new Map(local.map((product) => [product.id, product.ordenTreinta]));
    return live.map((product) => ({
      ...product,
      ordenTreinta: product.ordenTreinta ?? ranks.get(product.id),
    }));
  }

  return { comparators, load };
})();
