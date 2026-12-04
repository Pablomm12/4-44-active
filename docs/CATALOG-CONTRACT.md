# Catálogo público — contrato 1.1.0

Cambio local, aún no desplegado. Consumidores conocidos: `web/js/store/catalog-data.js` y `product-detail.js`, `preview_server.py` y script inline de WordPress. No se pudo consultar contexto organizacional: CLI sin `status`; conservar esta limitación en la entrega.

`GET /wp-admin/admin-ajax.php?action=active444_catalog` sigue devolviendo un array JSON sin autenticación. Solo datos comerciales públicos; nunca pedidos, clientes ni metadatos privados. WooCommerce ausente: HTTP 503. Sin prendas publicadas: `[]` (no volver al JSON antiguo).

Se conservan `id` (string), `wooId` (entero), `nombre`, `slug`, `categoria`, `precio` (número COP), `imagenPrincipal`, `galeriaImagenes` (URLs), `imagenes` (`{archivo}`), `colores` (`{nombre}`), `opcionesVariantes` (etiqueta → valores), `variantes` (`id`, `wooId`, `seleccion`, `precio`, `stock`, `imagenes`). Se añaden `categorias`, `descripcion`, `fechaCreacion`, `orden`, `descuento`. Productos simples tienen una variante sintética con su ID real y selección vacía. Variaciones «Cualquier…» se expanden a selecciones explícitas, conservando el ID real de compra.

Solo productos simples/variables publicados, visibles en catálogo y marcados 4.44; los importados se reconocen por `_active444_source`. `_active444_catalog=no` excluye explícitamente. Los borradores, privados, ocultos y productos de demostración no se exponen. Se respeta ocultar agotados de WooCommerce. Los precios se calculan para mostrar según impuestos WooCommerce; Store API conserva autoridad al comprar.

Los productos antiguos usan fotos del JSON como compatibilidad hasta migrar sus medios. Tras la migración, borrar una foto en WooCommerce también la retira de portada. Orden: `menu_order`, destacados primero; novedades: fecha real de WooCommerce; descuento: mayor porcentaje activo. Se retiran los rankings congelados de Treinta para datos vivos.

Validación repetible local: `php tools/test_catalog.php`; integración de staging y prueba de permisos según `docs/GUIA-DESARROLLADORES.md`. La prueba PHP usa dobles del modelo WooCommerce; no demuestra un pago, el runtime del hosting ni la administración de WordPress.

## Migración administrativa de medios

`POST admin-ajax.php`, action `active444_migrate_media`, `nonce` de `active444-migrate-media`, `index` entero de producto histórico. Solo usuarios con `manage_options`; sin handler público. Procesa una prenda por solicitud para limitar tiempos. Rechazo por capacidad: 403; nonce inválido: 403; índice inválido: 400; fallo de copia: 500; éxito: JSON WordPress con nombre e ID. Repetir una prenda migrada no cambia sus medios. No modifica precios, existencias ni SKU. La activación del tema no inicia esta migración. No se exponen rutas ni trazas internas en errores públicos.
