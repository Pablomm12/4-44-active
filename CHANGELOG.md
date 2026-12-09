# Historial de cambios

## 1.3.11 — En revisión local

- Envío gratis en Bucaramanga y Floridablanca (misma área de entrega): el tema lo resuelve solo por ciudad (sin distinguir mayúsculas, tildes ni espacios); el departamento no se comprueba. Son las únicas reglas por municipio; la lista se puede ampliar con el filtro `active444_free_shipping_cities`.
- El checkout pide primero el departamento y luego elige la ciudad de una lista con los municipios de ese departamento (DIVIPOLA, DANE; `tools/build_municipios.py`). Ya no se puede escribir una ciudad que no existe o que no pertenece al departamento. Las opciones de envío se muestran como tarjetas en la columna del formulario, sin el título «Shipment» de WooCommerce, y el resumen queda solo con importes.
- Las compras mayores de $500.000 COP tienen envío gratis en toda Colombia con el método nativo «Envío gratuito» de cada zona. Santander (11.000) y el resto de Colombia (18.000) siguen con tarifa plana.

## 1.3.10 — En revisión local

- Se retira la anotación de envío junto al precio de cada prenda. «+ envío» y «Envío sin costo» se muestran solo en el resumen inferior del carrito y checkout.

## 1.3.9 — En revisión local

- El carrito anuncia «Envío sin costo» antes de elegir destino cuando las reglas nativas de envío gratuito se cumplen en todas las zonas que cubren Colombia. El umbral se administra en WooCommerce, sin duplicarlo en JavaScript.
- Para carritos de 4.44, una opción gratuita nativa disponible sustituye las opciones de pago. Se conserva la cobertura: no se crea envío gratis para destinos sin método.

## 1.3.8 — En revisión local

- «+ envío» y «Envío sin costo» conservan la tipografía y el color del precio junto al que aparecen.

## 1.3.7 — En revisión local

- Los importes de prendas y el subtotal muestran «+ envío» antes de cotizar. Una tarifa gratuita confirmada muestra «Envío sin costo»; no se inventa un precio anterior para tacharlo.

## 1.3.6 — En revisión local

- El carrito separa prendas y envío. Hasta cotizar el destino actual muestra el subtotal y «Envío por calcular», aunque WooCommerce devuelva una tarifa estimada por defecto o de una visita anterior.

## 1.3.5 — En revisión local

- El checkout consulta las tarifas nativas al cambiar el destino, permite elegir método y muestra prendas, envío y total, incluso sin pasarela. Sin cobertura o durante el cálculo, el pago queda bloqueado.
- Se retira la exclusión de envío del catálogo 4.44. Las tarifas y condiciones se mantienen en WooCommerce; no se crean zonas ni precios desde el tema.

## 1.3.4 — En revisión

- El formulario de checkout puede abrirse sin CrezcaPay disponible para revisar los datos. El botón de pago permanece deshabilitado y no se envían pedidos en ese estado.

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
