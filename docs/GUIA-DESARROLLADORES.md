> **1.3.0 en revisión.** Tienda 3 sigue con 1.1.0. Consulta [la evidencia de pruebas locales](VALIDACION-1.3.0.md). Para ensayar la actualización sigue [Activar la edición de portada de 1.3.0](DESPLIEGUE.md#activar-la-edición-de-portada-de-130).

> **Tema activo final:** `active444-editor` (4.44 Active - Administrable 1.1.0). `active444-pruebas` fue la etapa previa de carga y migración y se conserva como respaldo. El paquete `dist/active444-editor-1.1.0.zip` incluye video y código; requiere las fotos ya migradas en uploads. No sirve por sí solo para una instalación inicial.

> **Actualización 2026-12-04:** 1.1.0 instalada y activada en Tienda 3, carpeta `active444-pruebas`; 1.0.3 conservada como tema separado. Medios completos y migrados. Ver evidencia actual al final de `VALIDACION-1.1.0.md`. Los apartados siguientes conservan el procedimiento para reinstalar o trasladar la entrega.

# Autonomía de 4.44 — guía para Pablo y Daniel

## Resultado y estado

La entrega local **1.1.0** permite operar productos desde WooCommerce y contenido editorial desde **Mi tienda 4.44**. Ya está desplegada en Tienda 3 de desarrollo. No confundir el ZIP nuevo con la versión activa: el handoff anterior documenta producción 1.0.3, 19 productos y 112 variantes. Verificar el estado actual antes de tocar el servidor.

La barrera anterior era la doble fuente WooCommerce + `web/productos.json`. Ahora WooCommerce decide publicación, nombre, descripción, categorías, atributos, variaciones, precio, stock, principal y galería. El JSON queda como archivo histórico del importador y compatibilidad temporal de medios; no añadir allí productos nuevos. No volver a importar para actualizar contenido.

## Mapa técnico

| Archivo | Responsabilidad |
| --- | --- |
| `wordpress/functions.php` | Solo cargador: versión de assets, soporte del tema y carga de `inc/`. |
| `wordpress/inc/catalog.php` | Adaptador WooCommerce al contrato ya consumido por el frontend; checkbox de pertenencia al catálogo. |
| `wordpress/inc/owner.php` | Mi tienda 4.44, logo y contacto, guía y acceso a reportes. |
| `wordpress/inc/home-editor.php`, `wordpress/editor/` | Migración de configuración a la página Inicio, bloques, vista previa, permisos y estilos del editor. |
| `wordpress/inc/storefront.php` | Catálogo y configuración por AJAX; encola CSS y JS en orden. |
| `wordpress/inc/shipping.php` | Omite el cálculo de envío en carritos solo de 4.44. |
| `wordpress/inc/setup-page.php`, `importer.php`, `asset-uploader.php` | Pantalla de preparación, importador histórico y subida de medios por partes. |
| `wordpress/inc/media-migration.php` | Migración de fotos a Medios desde el administrador. |
| `tools/build_wordpress.py` | Compila plantilla y vincula campos de texto/medios; genera ZIP completo 1.1.0 y ligero. |
| `tools/migrate_media.php` | Migración WP-CLI repetible de fotos del tema a Medios por producto. |
| `web/js/core/utils.js` | Utilidades compartidas: escape de HTML, moneda, diálogos y mensajes. |
| `web/js/store/` | Portada, datos y orden del catálogo, ficha de producto y menú. |
| `web/js/commerce/` | `api.js` (Store API y pago pendiente), `cart.js` (carrito) y `checkout.js` (pedido). |
| `web/css/` | Estilos; se cargan en el orden `preview`, `preview-ui`, `commerce`. |
| `docs/CATALOG-CONTRACT.md` | Contrato público y exclusiones. |

Los scripts son clásicos (sin empaquetador) y comparten el espacio `window.A444`; cada archivo publica solo lo que otros usan. Al añadir, quitar o reordenar uno, cambiar las dos listas: `web/index.html` y `wordpress/inc/storefront.php`.

**Pago pendiente.** `web/js/commerce/api.js` guarda el intento en `localStorage` (`active444-payment-v1`) durante una hora; lo comparten las pestañas del navegador y `native.php` lo libera al confirmar el pedido. Si la respuesta de la tienda fue incierta, revisar el pedido antes de volver a pagar, incluso después de la hora. Para evitar duplicados entre dispositivos haría falta control en el servidor.

El storefront conserva la estructura visual. `web/index.html` sigue siendo la referencia estática; el build sustituye campos concretos por helpers escapados. Si cambia el texto fuente, actualizar el mapa del build; sus aserciones detectan campos ausentes. `native.php` comparte logo y frase. Las opciones se guardan en base de datos, fuera del ZIP, por lo que sobreviven a reconstruir el tema.

El panel no cambia maquetación, checkout, pagos, reglas de envío ni colores. Evita instalar un constructor visual para resolver cambios que caben en estos campos. La dueña usa formularios y biblioteca de Medios, nunca el editor de archivos.

## Desplegar y migrar sin perder trabajo de Daniel

1. Comparar las fuentes entregadas con el tema instalado y recuperar cambios hechos directamente en servidor. Esta carpeta no contiene metadatos Git; crear un repositorio o importar el cambio al repositorio de trabajo del equipo antes de desarrollar en paralelo.
2. Hacer respaldo completo de base de datos y `wp-content`. Guardar copia exacta de 1.0.3 y probar que se puede restaurar. Un ZIP del tema no respalda pedidos, configuración ni Medios.
3. Clonar en staging privado. Deshabilitar correos a clientes, tareas de cobro y pasarela real allí; no copiar secretos a documentos. Usar cuentas de prueba. Confirmar versiones PHP/WordPress/WooCommerce y disponibilidad de WP-CLI.
4. Ejecutar `python3 tools/build_wordpress.py`. Instalar el **ZIP completo** `dist/active444-1.1.0.zip` en staging. El instalador ligero excluye fotos y video y no debe reemplazar una carpeta con medios existentes. El hosting tenía límite de 2 MB: usar SFTP/panel del hosting para el ZIP completo, o conservar medios y actualizar archivos por un despliegue controlado. No recomendar el editor de temas a la propietaria.
5. La colección funciona inicialmente con compatibilidad de fotos antiguas. Migrar antes de enseñar edición de imágenes. Copiar `tools/migrate_media.php` a una ruta accesible por WP-CLI y, desde la raíz de WordPress, ejecutar `wp eval-file /ruta/segura/migrate_media.php`. El script requiere el tema nuevo activo. No se ejecuta desde el navegador ni viene en el ZIP del tema.
6. La migración busca productos por SKU, reutiliza adjuntos por `_active444_original_path`, completa galería/fotos de variación vacías y marca cada producto con `_active444_media_migrated=yes`. No cambia precios, cantidades, SKU ni fotos ya asignadas. Se puede repetir si se interrumpe; revisar avisos de prendas ausentes. Verificar galería de cada producto y color antes de borrar cualquier respaldo. Puede tardar por generación de miniaturas.
7. Si no hay WP-CLI, usar **Apariencia → Migrar fotos 4.44 → Migrar fotos a WordPress**, disponible solo para administradores. Procesa una prenda por petición y puede repetirse tras un corte. El módulo es `wordpress/inc/media-migration.php`. No entregar la operación a la dueña con compatibilidad pendiente: al borrar fotos seguirían apareciendo archivos antiguos. No usar «Importar catálogo» como sustituto de esta migración.
8. Crear cuenta individual de **Gestor de tienda / Shop manager** para la dueña y probar sus permisos. Pablo y Daniel conservan cuentas Administrador separadas. La propietaria necesita productos, pedidos, informes, subir medios y Mi tienda 4.44; no necesita instalar plugins ni editar PHP. El importador histórico queda restringido a administradores en esta versión.
9. Configurar la caché para no congelar el HTML de la portada después de guardar productos u opciones; excluir portada de caché de página inicialmente o integrar purga del proveedor. El catálogo inline se genera por petición PHP: una caché externa puede retenerlo. El endpoint AJAX no se cachea, pero la portada usa el inline. Probar actualización como visitante.
10. Completar la matriz siguiente y el ensayo con la dueña. Repetir despliegue y migración en producción en ventana acordada, respaldar justo antes y comprobar sin enviar pedidos reales. No copiar una base de staging sobre producción que ya recibe pedidos.

Si aparece un fallo de plantilla, volver a los archivos del tema anterior conservando Medios y base de datos. Si la migración cambió datos que hay que revertir, coordinar restauración selectiva; restaurar una base vieja completa puede perder pedidos nuevos. Conservar opciones nuevas permite volver a 1.1.0. No borrar adjuntos durante el rollback.

## Matriz de aceptación en staging

Registrar fecha, versión, persona, resultado y evidencia sanitizada para cada fila. **Pendiente hasta ejecutarla en WordPress real.**

| Prueba | Resultado esperado |
| --- | --- |
| Inventario de migración | Las 19 prendas/112 variantes originales siguen vinculadas; sin duplicados; precios y stock previos iguales. Galería completa y fotos por color. |
| Crear simple con SKU vacío | Marcado 4.44 y publicado aparece, compra por ID real; desmarcado no aparece. |
| Duplicar variable | Corregir nombre, SKU, inventario, ofertas, atributos y fotos; aparece sin tocar JSON. |
| Atributos locales y globales | Tallas/colores y etiquetas legibles; cada combinación añade el ID exacto al carrito. Probar una combinación inexistente. |
| Stock | Agotado no se compra, otras tallas sí; configuración global de ocultar agotados respetada. Probar inventario heredado del padre si se usa. |
| Visibilidad | Borrador, privado, protegido por contraseña, oculto y demo ajeno no aparecen. Retirar un producto no revela su registro histórico. |
| Fotos migradas | Cambiar principal/galería/foto de color se refleja; retirar una foto no revive la antigua. Repetir migración no duplica medios. |
| Categorías | Nueva categoría aparece al asignarla; producto con dos categorías se encuentra por ambas. Cabecera mantiene accesos curados. |
| Precios | Oferta inmediata y programada; seleccionar variante y carrito concuerdan. Ver impuestos si se configuran. Orden por precio/novedad/descuento. |
| Editorial | Gestor guarda textos, WhatsApp, redes, logo, poster y MP4; se ven como visitante. Original recuperable. Cadena HTML se muestra como texto. |
| Permisos | Suscriptor no accede ni guarda opciones; POST sin nonce se rechaza; Gestor no ve importador. Medios incorrectos y WhatsApp inválido conservan valor previo. |
| Responsive | 390 px y escritorio: títulos largos, categoría nueva, galería, pausa de video, movimiento reducido, teclado y foco. |
| Comercio heredado | Repetir colección de carrito, añadir/quitar una variante nueva y una antigua; sin crear pedidos/pagos. Prueba de pasarela sandbox separada. |
| Operación | Confirmar envío, cobertura, pago confirmado, cancelación, reembolso y correos antes de delegarlos. |

No se ha validado liquidación ni webhooks de CrezcaPay con un pago real en la evidencia heredada. Esa confirmación y la política de entregas siguen pendientes. Mantener el filtro de no cobrar envío para prendas marcadas 4.44 hasta que se acuerde otra política. Antes de incluir nuevas prendas, confirmar que aplica la misma política.

## Qué demuestra la validación local

`node --check web/preview.js`, `node --check web/commerce.js`, compilar tema y verificar integridad de ZIP comprueban artefactos y sintaxis JS. `php tools/test_catalog.php` verifica aislamiento del catálogo, publicaciones, fotos, opciones y precios con dobles de WooCommerce; no reemplaza staging. Si no hay PHP en la máquina, registrar la limitación en vez de afirmar que se ejecutó. La colección Postman histórica apunta al preview/comercio real: no correrla como si validara esta nueva versión local.

Postman CLI 1.74.0: `status` no existe, `whoami` sin autenticación e `init --json` falla con `SecItemCopyMatching failed -50`. Se omitió Context Graph y búsqueda de contratos de equipo. No se publicaron recursos ni se enviaron mensajes a Daniel.

## Entrega y mantenimiento

Completar junto con la propietaria: dominio y administración definitivos; acceso personal y recuperación de cuenta; responsable técnico y canal/horario de soporte; quién paga hosting/dominio/plugins y fechas de renovación; proveedor de backup, frecuencia, retención y última restauración exitosa; canal de incidencias de pagos; política de envíos, cambios y devoluciones aprobada por el negocio. Guardar credenciales en gestor de contraseñas, nunca en esta guía.

Propuesta: backup diario y antes de actualizar, retención acordada según ventas, actualizaciones mensuales probadas primero en staging y prueba de restauración trimestral. Confirmar qué automatiza realmente el hosting: el tema no implementa backups, monitorización ni renovación. Desactivar edición de archivos con `DISALLOW_FILE_EDIT` desde configuración del hosting y usar despliegues con control de versiones. Mantener tema de recuperación.

La entrega se considera completada cuando la dueña hace sin ayuda: duplicar borrador, publicar una prenda, cambiar una foto, agotar una talla, reponerla, cambiar portada, revisar un pedido y corregir un error voluntario. Usar `PLAN-CAPACITACION.md` para videos y ensayo. Conservar `GUIA-MANTENIMIENTO.md` como manual de consulta, con capturas de la instalación real después del despliegue.

## Instalación actual de pruebas

Para el límite de 2 MB se usó `active444-pruebas-1.1.0-installer.zip` (carpeta `active444-pruebas`) y se cargaron las 132 partes de `dist/asset-parts` desde **Apariencia → Preparar 4.44 Active**, sin volver a importar productos. El tema original `active444` sigue instalado. No reemplazar ahora el tema de pruebas usando el instalador ligero: borraría sus medios. Para actualizar archivos individuales usar un despliegue que conserve medios, o una transferencia completa controlada.

La casilla «Mostrar en 4.44 Active» está en **Datos del producto → Inventario**: WooCommerce oculta General para variables sin impuestos. Corrección aplicada y conservada en fuentes. El producto de capacitación ID 177 quedó como borrador (precio normal 160000, rebajado 140000, cantidad 3). La colección `4.44-owner-workflows` requiere publicarlo en staging con esos valores antes de correrla; acepta `demo_id` como variable. Volver a borrador al terminar. No ejecutarla contra productos de negocio elegidos al azar.


## Edición híbrida y estadísticas

`wordpress/editor/schema.json` define qué campos pertenecen a cada bloque. Los valores por defecto salen de `active444_owner_fields()`. El build extrae las tres secciones de `web/index.html` y las usa como plantillas PHP. El catálogo, la cabecera, el pie y los diálogos conservan sus selectores y clases. La página guarda atributos de bloques y revisiones nativas. La tienda usa la versión publicada y la vista previa autenticada usa el guardado automático del editor.

La migración conserva una copia en `active444_owner`. Si aún no se ha preparado Inicio, la tienda usa esos campos y el formulario continúa disponible. El ID de la página está en `active444_home_page_id`. Si la página se deja de publicar o se protege con contraseña, el tema vuelve a los valores anteriores. Preparar la página requiere permisos de administrador, editarla usa capacidades nativas de páginas. Los tres bloques mantienen sus posiciones. Los párrafos e imágenes adicionales se gestionan dentro de Nuestra marca.

**Ventas y análisis** agrupa enlaces a reportes nativos con `view_woocommerce_reports`. WooCommerce calcula las cifras y genera el CSV. La tienda comparte instalación con datos históricos y de ensayo. Si hay pedidos de prueba o productos ajenos en los informes, revisar el período y filtrar por prenda o categoría antes de sacar conclusiones. Confirmar con el negocio de dónde vendrían pedidos externos y acordar una migración separada. Para informes largos o importación de pedidos ya registrados, verificar las tareas programadas y el correo de WordPress.

Para la dueña todo sucede en el WordPress alojado. El servidor local se usa para que Pablo y Daniel validen código y permisos antes de instalar una versión.
