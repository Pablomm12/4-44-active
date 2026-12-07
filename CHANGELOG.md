# Historial de cambios

## 1.3.3 — En revisión

- Enlace Envíos en el menú principal, con información editable y contacto por WhatsApp antes de pagar.
- La etiqueta Agotado gana tamaño y contraste tipográfico. El aviso de una prenda retirada se muestra una sola vez en el carrito.

## 1.3.2 — En revisión

- Se centra la X del carrito y se usa el mismo negro del logo en la cabecera y el menú móvil.
- Las prendas agotadas se identifican sobre la foto y en el botón del detalle.

## 1.3.1 — En revisión

- Las prendas variables agotadas quedan bloqueadas en la colección y en el carrito aunque alguna variación conserve existencias.

## 1.3.0 — En revisión

- Portada con edición visual, vista previa y revisiones desde Inicio. Los textos y medios previos se conservan al preparar la página.
- Selección y orden de prendas desde el bloque Colección. La marca puede ocultarse sin borrar sus textos.
- Ventas y análisis desde Mi tienda 4.44, con accesos a los informes de WooCommerce y pasos para descargar CSV.
- Guía de edición en WordPress y capacitación desde el navegador.
- La portada ya no falla si WooCommerce está desactivado: muestra la colección como no disponible.
- Los textos de la tienda se convierten a texto plano sin ejecutar código incrustado.
- `verify_gateway.py` pide confirmación y no sobrescribe evidencias anteriores.
- Preguntas para la dueña, pruebas de catálogo sin número fijo de productos y nombre correcto del tema al compilar en Windows.

## 1.2.0 — 2026-12-04

Pendiente de instalar en Tienda 3.

- El título de portada recupera su salto de línea («Encuentra / tu ritmo.») y se puede cambiar desde **Mi tienda 4.44** con Enter.
- Un intento de pago bloquea también las demás pestañas del mismo navegador; caduca a la hora. No cubre otros dispositivos.
- La subida de medios recorta los archivos que quedaban con restos de una versión más larga.
- Reimportar ya no repone existencias antiguas: las variantes recreadas quedan en 0.
- Código dividido por responsabilidad: `web/js/`, `web/css/` y `wordpress/inc/`, con formato legible. Sin cambios de comportamiento previstos; el tema compilado sí cambia de archivos, así que la próxima entrega necesita número de versión nuevo.
- Fuentes reorganizadas en `web/`, `tools/` y `datos/`; evidencias e históricos dentro de `docs/`. El tema compilado no cambia. La vista previa se abre con `python tools/preview_server.py`.
- Eliminados `resumen.json`, `nombres-imagenes.json` y `LEEME.txt`, que repetían o ya no aportaban datos.
- Repositorio compartido en GitHub: colaboración mediante PR, revisión, plantillas de tareas y guías de despliegue.
- Validación local y CI sin acceso a WordPress; paquetes generados como artifacts.
- Compilación limpia para evitar archivos obsoletos y empaquetado de fuentes desde archivos versionados.

## 1.1.0 — 2026-12-04

- Catálogo de portada alimentado por WooCommerce: productos, nombres, descripciones, categorías, fotos, precios y variantes.
- Panel **Mi tienda 4.44** para contenido editorial, contacto, logo y video.
- Migración administrativa de fotos a Medios y casilla de pertenencia en **Inventario** para productos simples y variables.
- Categorías dinámicas y orden desde datos vigentes de WooCommerce.
- Instalación en Tienda 3 como tema administrable separado; originales conservados.
- 9 pruebas PHP y 27 aserciones de catálogo/carrito aprobadas. No valida liquidación o webhooks de pagos.

## 1.0.3 — 2026-12-03

- Entrega previa: cabecera y navegación, búsqueda/filtros, órdenes de catálogo, contacto y ajuste del cierre del checkout.
- Catálogo visual mantenido en JSON, con precios y existencias vinculados a WooCommerce.

Los cambios de organización del repositorio no implican un nuevo despliegue de WordPress.
