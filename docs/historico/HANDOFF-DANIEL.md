> **Colaboración actual:** usar [README.md](../README.md) y [CONTRIBUTING.md](../../CONTRIBUTING.md). Este archivo conserva la entrega histórica; los instaladores revisados se comparten en [Releases](https://github.com/Pablomm12/4-44-active/releases).

> Registro histórico. Las rutas y comandos que cita son anteriores a la reorganización en `web/`, `tools/` y `datos/`.

> **Estado actual 2026-12-04:** Tienda 3 usa **4.44 Active - Administrable**, carpeta `active444-editor`, con fotos migradas a Medios. La 1.0.3 permanece instalada para recuperación. Hay respaldo previo en UpdraftPlus. Catálogo original conservado: 19 prendas, 112 variantes, mismos IDs/precios/stock. Detalle de pruebas y pendientes en [VALIDACION-1.1.0.md](../VALIDACION-1.1.0.md). La documentación anterior de esta entrega es histórica.

> **Registro histórico de preparación local — anterior al despliegue de 1.1.0.**
> El contenido de este handoff describe la entrega histórica 1.0.3. La siguiente versión elimina la doble edición de productos y añade **Mi tienda 4.44**. Empezar por [la guía de desarrolladores](../GUIA-DESARROLLADORES.md), migrar los medios y completar staging antes de instalarla en producción. Para la dueña: [manual](../GUIA-MANTENIMIENTO.md). Para videos y ensayo: [plan de capacitación](../PLAN-CAPACITACION.md). Los pasos históricos que indican editar el JSON o el tema para añadir prendas quedan superados tras instalar y validar 1.1.0.

# Entrega de 4.44 Active a Daniel

La versión **4.44 Active 1.0.3 está activa y verificada** en [Tienda 3](https://tienda3.tiendascrezcapay.com/). El trabajo puede continuar en esta misma instalación de WordPress. Para operar la tienda desde el administrador, empieza por la [guía de mantenimiento](../GUIA-MANTENIMIENTO.md). Para editar o reinstalar el tema, conserva las fuentes y el ZIP completo de la 1.0.3 (paquete histórico local; versiones nuevas en [Releases](https://github.com/Pablomm12/4-44-active/releases)).

## Dónde continuar

- Tienda: https://tienda3.tiendascrezcapay.com/
- Administración: https://tienda3.tiendascrezcapay.com/wp-admin/
- Tema: **4.44 Active 1.0.3**, carpeta `active444`.
- Código local: carpeta `tienda-4Active` incluida en la entrega.
- Vista previa local en Windows: ejecutar `python preview_server.py` desde la carpeta del proyecto y abrir http://localhost:4444. El carrito y checkout de esa vista se conectan al WordPress real.
- Credenciales: pedirlas a Pablo por el canal acordado. No están incluidas en esta documentación ni en el paquete.

## Cambios publicados en esta sesión

- **Cabecera y navegación.** Logo, enlaces y controles del carrito y menú móvil más grandes. Se retiró el enlace superior de Instagram.
- **Exploración del catálogo.** Barra de filtros fija mientras se recorre el catálogo, categorías deslizables en móvil y búsqueda combinada con la categoría. El botón «Limpiar filtros» restaura la selección. Las transiciones respetan la preferencia de movimiento reducido.
- **Orden.** Se mantuvo «Selección 4.44» y se incorporaron orden alfabético, precio ascendente, precio descendente, «Más nuevos» y «Mayor descuento». El orden por precio usa el importe de cada tarjeta. Los dos últimos usan las posiciones guardadas de Treinta en `productos.json`.
- **Pie y contacto.** Fondo negro y sección «Contáctanos» con iconos de [Instagram](https://www.instagram.com/4.44active/), [WhatsApp](https://api.whatsapp.com/send?phone=573165730995) y [Facebook](https://www.facebook.com/4.44active).
- **Checkout.** X centrada dentro de un botón circular de 44 px y alineada con «Finaliza tu compra». El cierre se probó en Chrome a ancho de escritorio y móvil con un carrito de prueba local.
- **Textos de marca.** La portada usa las prendas del catálogo, los deportes de la descripción pública de Facebook y «Grandeza, fuerza y feminidad», una traducción de los valores del [Linktree oficial](https://linktr.ee/cuatro.44active).

## Pendientes y decisiones

- **Entregas.** Se aplazó la restricción de destinos por instrucción de Pablo. Antes de retomarla, confirmar cobertura en Bucaramanga y Santander y si se incluye Norte de Santander. El formulario aún ofrece los departamentos colombianos. El cobro de envío sigue fuera de alcance.
- **Voz de marca.** Facebook e Instagram pidieron iniciar sesión para ver las publicaciones. Queda pendiente contrastar los textos vigentes con los captions si el equipo aporta acceso o ejemplos.
- **Autonomía del propietario.** Precios, existencias, rebajas, pedidos y estadísticas se administran desde WooCommerce. Para crear una prenda o editar lo que se muestra de ella en portada todavía hay que mantener el catálogo del tema. La [guía de mantenimiento](../GUIA-MANTENIMIENTO.md) explica ambos flujos. Si se necesita un único panel, la mejora pendiente es que la portada obtenga también esos datos directamente de WooCommerce.

### Evidencia de los órdenes de Treinta

En el [catálogo original](https://catalogo.treinta.co/444active-dde8a2), el selector usa `created-at-desc` para «Más nuevos» y `savings-desc` para «Mayor descuento». Se consultó la misma operación pública que usa el catálogo, con el campo `orderBy`, y se cotejaron los 19 identificadores con `fuente/listado.json` y `productos.json`. Las fichas y el listado local no exponen las fechas de creación.

- `created-at-desc` empieza por Fiorella, Emma y Giorgia. `created-at-asc` devuelve las mismas 19 prendas en orden inverso. Se conserva la posición devuelta por Treinta, sin atribuir fechas a las prendas.
- `savings-desc` devolvió las 19 prendas en el mismo orden que `name-asc`, todas con `promotion: null`. El catálogo de Treinta muestra descuentos a partir de `promotion.percent`, `promotion.effectivePrice` y el precio original cuando hay promoción. La consulta no permitió confirmar el cálculo de prioridad entre dos promociones activas. La tienda reproduce el orden observado sin anunciar descuentos ni recalcularlo a partir de precios de WooCommerce.
- Si se agregan productos o promociones en Treinta, volver a consultar esos dos órdenes y actualizar las posiciones por ID. Los productos sin posición quedan al final, ordenados por nombre.

## Lo que ya está publicado

- Hero con `videos/hero/ai_generated_hero.mp4`, a todo el ancho, en bucle y sin sonido. Pausa/reanudación y respeto de movimiento reducido.
- Logo original de `marca`, en cabecera negra y bloque del pie. El archivo disponible es JPG de 150 × 150 px; no es un vector ni tiene transparencia.
- Catálogo de 19 productos y 112 variantes en WooCommerce, con fotos originales. Las tarjetas contiguas y su segunda imagen con hover fueron aprobadas por Pablo.
- Detalle con marco estable, miniaturas, flechas y variantes. El marco conserva sus dimensiones al cambiar fotos.
- Navegación por categorías, menú móvil y buscador junto al catálogo.
- Carrito con variantes, cantidades y eliminación; checkout con contacto, facturación y plugin **CrezcaPay Gateway** existente. No se modificaron sus credenciales ni su código.
- Precios y disponibilidad de las variantes se obtienen de WooCommerce. El servidor valida precios, cantidades y existencias al añadir al carrito y confirmar el pedido.

## Cómo editar desde WordPress

El catálogo enlaza los productos y variantes de WooCommerce por SKU `444-<ID de origen>`. Los precios vigentes y las existencias se leen de WooCommerce. Para agregar prendas a la portada o cambiar los nombres, fotos, categorías y opciones visibles, actualiza también `productos.json` y revisa `active444_catalog()` si cambia la estructura de los datos.

La portada, la cabecera, el pie y los modales se editan en la plantilla y los estilos del tema. Para cambios directos usa **Apariencia → Editor de archivos de temas → 4.44 Active**. Conserva una copia del cambio en las fuentes locales para que se incluya al volver a compilar.

| Área | Fuente local | Archivo instalado |
| --- | --- | --- |
| Portada, navbar, footer y estructura de modales | `index.html` | `index.php` generado |
| Estética general y video | `preview.css` | `assets/preview.css` |
| Marca, navegación y detalle estable | `preview-ui.css` | `assets/preview-ui.css` |
| Carrito, checkout, cabecera negra y buscador | `commerce.css` | `assets/commerce.css` |
| Filtros, búsqueda, detalle, fotos y variantes | `preview.js` | `assets/preview.js` |
| Datos de catálogo y posiciones de Treinta | `productos.json` | `assets/productos.json` |
| Sesión de carrito, cantidades y pago | `commerce.js` | `assets/commerce.js` |
| Adaptador de catálogo, importación y configuración | `wordpress/functions.php` | `functions.php` |
| Páginas nativas y regreso del pago | `wordpress/native.php` | `native.php` |

Para ajustar el botón de cierre del checkout, revisar `.checkout-dialog-header` y su `.dialog-close` en `commerce.css`. Para el pie, revisar `footer`, `.footer-top` y `.footer-bottom` en las hojas de estilo. Los departamentos se obtienen de WooCommerce mediante `active444_config()`; una restricción de destinos debe validarse también en el servidor, no solo ocultar opciones del formulario.

## Actualizar sin perder medios ni datos

1. Respaldar la base de datos y `wp-content`, incluidos uploads, temas y plugins, antes de nuevos cambios. El ZIP del tema no es un respaldo de la instalación.
2. Editar las fuentes del proyecto y ejecutar `python tools/build_wordpress.py` en Windows. `dist/active444` contiene el resultado de la compilación.
3. El paquete completo actual es `dist/active444-1.0.3.zip`. Incrementar la versión del tema y de los assets al publicar otra actualización.
4. El límite de subida observado en WordPress es **2 MB por archivo**. El paquete completo pesa unos 15 MiB y la subida anterior recibió HTTP 413. En la instalación original se usó `active444-installer.zip` y se transfirieron los medios en 132 partes con SHA-256. Para actualizar el tema instalado, usa el editor o el acceso al hosting y conserva `assets/imagenes/`, `assets/videos/` y `assets/marca/`. Reemplazar la carpeta con el ZIP ligero puede borrar esos medios.
5. Apariencia → Preparar 4.44 Active contiene el importador y la carga de partes. El importador reconoce SKU existentes y no reinicia sus existencias al repetirlo. No hace falta reimportar productos para editar CSS o textos.
6. Conservar Twenty Twenty-Five como recuperación. Los productos de demostración anteriores también se conservaron.

Al publicar, comprueba el encabezado de versión en `style.css`, la versión de los estilos y scripts que carga la portada y el contenido de `index.php`. Durante esta entrega los recursos llegaron a indicar 1.0.3 mientras la plantilla seguía mostrando la portada anterior. El estado final se verificó con la plantilla y los recursos de la 1.0.3 en la tienda pública.

La primera activación reveló un error de argumentos del hook `after_switch_theme`. Está corregido con `accepted_args=2` en la fuente y en WordPress. No quitar esa corrección. Durante la instalación hubo un 503 temporal; el administrador volvió a responder y se terminó la publicación.

## Comercio y verificaciones

Al cerrar esta entrega, la portada pública y `style.css` respondieron con la **1.0.3**. WooCommerce devolvió **19 prendas y 112 variantes** vinculadas por SKU. El carrito de invitado respondió con HTTP 200 y el video de portada con HTTP 206 al solicitar un fragmento. Se comprobó el cambio de filtros, búsqueda y orden en Chrome de escritorio y a 390 px en la vista previa. La comprobación final en producción fue de solo lectura.

Leer [el contrato de comercio](../COMMERCE-CONTRACT.md) antes de modificar el pago. Se usa la Store API nativa con `Cart-Token`; los precios del navegador no se consideran autoritativos. La pasarela genera el enlace del pedido; no guardar enlaces efímeros como configuración ni afirmar que una redirección implica un pago aprobado.

Por instrucción de Pablo no se configuraron tarifas ni zonas de envío. Un filtro omite el cálculo de envío solo cuando todo el carrito corresponde a productos 4.44. Las prendas siguen siendo físicas y el checkout recoge la dirección. Revisar ese filtro cuando se retome la política de entregas.

En la publicación inicial se aprobaron 17 comprobaciones con 12 solicitudes de Postman contra WooCommerce real. Cubrieron sesiones, precios adulterados, cantidades inválidas, dos variantes, actualización, eliminación y checkout vacío. Para repetirlas, ejecutar desde la raíz:

```powershell
postman collection run postman/collections/4.44-commerce --no-report-events --delay-request 150 --timeout-request 30000
```

En otro equipo, usar la ruta de su Postman CLI. Para ejecutar esta colección debe estar iniciado el servidor local del preview. El runner usa un carrito de invitado independiente y lo vacía al finalizar; no inicia un pago.

Se verificó además un enlace real del plugin para un pedido de 160.000 COP. **No se abrió el enlace ni se pagó.** El pedido de prueba 171 quedó cancelado, sin fecha de pago. La evidencia sanitizada está en [gateway-verification.json](../evidencias/gateway-verification.json). `paymentStatus: success` en esa evidencia describe la obtención del enlace, no un cobro exitoso. No se probaron liquidación ni webhooks con pagos reales.

`tools/verify_gateway.py --create-test-order` crea otro pedido pendiente real: usarlo solo si hace falta esa prueba y cancelar después el pedido informado. No ejecutarlo como una comprobación rutinaria de estilos.

## Archivos para continuar

- [Guía de mantenimiento](../GUIA-MANTENIMIENTO.md) para el propietario y [contrato de comercio](../COMMERCE-CONTRACT.md) para quien mantenga la integración.
- Tema completo 1.0.3 (paquete histórico local; versiones nuevas en [Releases](https://github.com/Pablomm12/4-44-active/releases)) con el catálogo, las fotos y el video.
- [Verificación histórica de publicación](../evidencias/publication-verification.json) de la **1.0.1** y [evidencia del enlace de pago](../evidencias/gateway-verification.json) de la prueba inicial.

Para continuar en Tienda 3 basta con que Pablo entregue el acceso acordado. Para migrar a otro hosting, hace falta además un respaldo de la base de datos y la configuración segura de la pasarela. Esos datos no están incluidos en el tema.

Para volver a empaquetar las fuentes, medios, documentación y el tema de esta entrega, ejecuta `python tools/package_handoff.py` después de compilar el tema. El paquete se guarda como `dist/entrega-daniel-444active.zip`.
