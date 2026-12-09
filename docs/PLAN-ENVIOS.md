# Plan: tarifas de envío y tiempo estimado en el checkout

Borrador para iniciar otra conversación. Es una tarea expresa para cambiar la política de envío (`AGENTS.md` lo exige). Nada de esto se instala en Tienda 3 sin respaldo y autorización.

## Objetivo

Antes de pagar, la persona elige o indica a dónde quiere el envío. La tienda le muestra el **costo** y el **tiempo estimado** según el destino, suma el envío al total y CrezcaPay cobra el total completo.

## Estado actual (versión 1.3.3)

- `wordpress/inc/shipping.php`: un filtro de `woocommerce_cart_needs_shipping` devuelve `false` si el carrito solo tiene productos 4.44. No hay zonas ni tarifas.
- `docs/COMMERCE-CONTRACT.md`: la dueña pidió excluir el cobro de envío; el checkout solo recoge la dirección.
- `web/index.html`: el formulario pide dirección, ciudad (texto libre), departamento (lista de WooCommerce) y código postal. La sección «Envíos» (editable en «Mi tienda 4.44») pide escribir por WhatsApp para confirmar cobertura, costo y tiempo.
- `web/js/commerce/checkout.js`: llama a `cart/update-customer`, compara el total y luego a `checkout` con `expected_total`. Si el total cambia, pide confirmar de nuevo. Esa protección ya sirve para el envío.
- Total mostrado hoy: «Total de prendas» (`checkout-total`), sin línea de envío.

## Tarifas de ejemplo para la primera prueba

Valores de ejemplo indicados por Daniel el 2026-12-09 para probar si la información es relevante. **No son tarifas aprobadas por la dueña**; hay que confirmarlas antes de instalar en Tienda 3.

| Destino | Costo | Tiempo estimado |
| --- | --- | --- |
| Bucaramanga | 8.000 COP | Por definir (ejemplo de prueba: 1 a 2 días hábiles) |
| Resto de Santander | 11.000 COP | Por definir (ejemplo: 2 a 3 días hábiles) |
| Resto de Colombia | 18.000 COP | Por definir (ejemplo: 3 a 5 días hábiles) |

**Envío gratis:** si la compra supera **500.000 COP**, el envío cuesta 0 en todas las zonas (ejemplo de Daniel, 2026-12-09, sin aprobar por la dueña). WooCommerce lo resuelve con el método nativo «Envío gratuito» y la condición «Importe mínimo del pedido» en cada zona; cuando se cumple, se oculta la tarifa de pago o se muestra junto a la gratuita (ajustar para que solo aparezca la gratuita). Por definir:

- «Más de 500.000» es mayor estricto; el campo de WooCommerce usa «mayor o igual». Para el caso exacto de 500.000 hay que decidir si es gratis o no.
- Sobre qué importe se mide: subtotal de las prendas, con o sin cupones/descuentos, y sin contar el envío. Recomendado: subtotal de prendas después de descuentos, para que un cupón no regale el envío.
- El checkout debe mostrar «Envío gratis» y, si falta poco, un aviso del tipo «Te faltan X para envío gratis».
- Pruebas: 499.999, 500.000, 500.001 y un carrito que baja del umbral al quitar una prenda.

Cobertura: **toda Colombia**, por lo que la pregunta 1 de abajo queda resuelta para esta prueba. Los tiempos de la tabla son marcadores que propuso Claude, no datos del negocio.

Consecuencia técnica: las zonas de WooCommerce se definen por país, departamento (`state`) o código postal, **no por ciudad**. Santander y el resto del país se resuelven por departamento. Bucaramanga necesita una de estas opciones:

- (a) Convertir la ciudad en una lista de municipios de Santander (o normalizar el texto) y calcular la tarifa en un filtro propio. Es la más fiable.
- (b) Zona por rango de códigos postales de Bucaramanga (680001–680099, verificar). Hoy el código postal es opcional y habría que volverlo obligatorio.

Hay que decidir si Floridablanca, Girón y Piedecuesta cuentan como «Bucaramanga» (8.000) o como «resto de Santander» (11.000). Orden de las zonas en WooCommerce: la más específica primero (Bucaramanga, Santander, Colombia).

## Decisiones que debe tomar la dueña (bloquean el diseño)

Pueden ir al cuestionario `docs/PREGUNTAS-PROPIETARIA.md`.

1. ¿A qué destinos envía? Para la prueba: todo Colombia. Confirmar si hay zonas a las que no llega (por ejemplo, municipios apartados).
2. Tarifa por zona: confirmar 8.000 / 11.000 / 18.000 COP y si Floridablanca, Girón y Piedecuesta entran en la tarifa de Bucaramanga.
3. ¿Qué transportadora usa y cómo calcula? ¿Cambia con el peso o el número de prendas?
4. Tiempo estimado por zona (por ejemplo «1–2 días hábiles»).
5. Envío gratis: para la prueba, compras de más de 500.000 COP (confirmar el valor y si incluye exactamente 500.000). ¿Recogida en tienda a costo 0?
6. ¿Pago contra entrega? (Probablemente no: el único método es CrezcaPay.)
7. ¿Quién actualiza las tarifas y cada cuánto?

## Enfoque técnico recomendado

Usar las **zonas de envío nativas de WooCommerce** (WooCommerce → Ajustes → Envío) en lugar de código propio. La Store API ya devuelve `shipping_rates` y suma el envío al total, y la dueña puede editar tarifas sin tocar código.

1. **Zonas y tarifas en WooCommerce.** Crear zonas por departamento o por región, con «Tarifa plana» o tarifa por clase de envío. Colombia está en la lista de países y departamentos de WooCommerce.
2. **Tiempo estimado.** WooCommerce no tiene campo nativo. Opciones: (a) incluirlo en el nombre de la tarifa («Bucaramanga — 1 a 2 días hábiles») o (b) un campo propio por zona/tarifa guardado en meta y mostrado desde un filtro. Recomendado: empezar con (a) por sencillez.
3. **Quitar el filtro.** Cambiar o retirar `woocommerce_cart_needs_shipping` en `shipping.php` para que 4.44 calcule envío. Mantener el cambio solo para este catálogo y no afectar otros productos.
4. **Interfaz de checkout** (`web/index.html`, `web/js/commerce/checkout.js`, `web/js/commerce/cart.js`, `web/css/commerce.css`):
   - Elegir primero departamento (y ciudad). Al cambiarlos, llamar a `cart/update-customer` con la dirección de envío y leer `shipping_rates`.
   - Mostrar las opciones de envío con costo y tiempo, seleccionar una (`cart/select-shipping-rate`) y mostrar líneas «Prendas», «Envío» y «Total».
   - Bloquear «Continuar a CrezcaPay» hasta que haya una tarifa elegida. Si el destino no tiene cobertura, mostrar un mensaje claro y el enlace de WhatsApp.
   - Conservar la comparación `expected_total` y el bloqueo de pago repetido (`active444-payment-v1`).
5. **Cobertura sin tarifa.** Definir qué pasa con destinos sin zona: mensaje de no disponible, no un total sin envío.
6. **Sección «Envíos» y «Mi tienda 4.44».** Actualizar el texto (hoy pide escribir por WhatsApp) y el campo `shipping_copy`. Mantener el contacto como alternativa.
7. **Servidor.** El total que cobra la pasarela debe incluir el envío y venir del servidor; el navegador no es autoritativo. Verificar que el pedido guarda el método y el costo de envío.
8. **Documentación.** `docs/COMMERCE-CONTRACT.md` (hoy dice «sin cobro de envío»), `docs/GUIA-MANTENIMIENTO.md` (cómo cambiar tarifas), `CHANGELOG.md`, versión nueva en `wordpress/functions.php` y `tools/build_wordpress.py`.

## Riesgos y puntos a comprobar

- **CrezcaPay:** confirmar con Pablo o el proveedor que el plugin cobra `order total` con envío y que el reintento o el webhook no ignoran el envío. No cambiar credenciales ni código de la pasarela.
- **Carritos existentes:** quien tiene un carrito abierto durante la instalación puede ver un total distinto; ya se pide confirmar.
- **Ciudad de texto libre:** si las tarifas dependen de la ciudad, convertirla en lista o normalizarla. Por departamento es más simple.
- **Impuestos y redondeo:** revisar que el envío se muestre en COP sin decimales, igual que los precios.
- **Rollback:** volver a la versión anterior no borra las zonas de WooCommerce; documentar que, al retirar el tema, el envío vuelve a omitirse.

## Fases

1. **Definir (sin código):** respuestas de la dueña a las 7 preguntas y confirmación con Pablo sobre CrezcaPay.
2. **Entorno local:** WordPress + WooCommerce + PHP locales con datos ficticios, como en `docs/VALIDACION-1.3.0.md`. Configurar zonas de ejemplo.
3. **Desarrollo:** filtro de envío, interfaz de checkout, textos y documentación. Un solo PR.
4. **Pruebas locales:**
   - cada zona devuelve su tarifa y tiempo;
   - destino sin cobertura;
   - envío gratis y recogida, si aplica;
   - total correcto en carrito, resumen y en la orden;
   - cambio de dirección recalcula;
   - móvil 390 px y escritorio;
   - ampliar `tools/test_catalog.php` o las colecciones Postman (`postman/collections/4.44-commerce`) con aserciones de `shipping_rates`;
   - ajustar las pruebas de pago simuladas.
5. **Revisión:** PR con aprobación de Pablo (`main` está protegida).
6. **Instalación (solo con autorización):** respaldo, zonas reales configuradas por la dueña o Pablo, instalar el ZIP, probar con carrito sin pagar. Un pago real de bajo valor solo si ellos lo autorizan.

## Límites para quien continúe

- No iniciar pagos como validación rutinaria ni pedidos de prueba reales sin permiso.
- El preview y Postman operan contra la tienda real: usar un WordPress local.
- No subir, hacer PR ni instalar sin que el usuario lo pida; un PR por entrega.
- Documentación en español.

## Avance local — 1.3.5 (9 de diciembre de 2026)

- Implementado: cálculo nativo al cambiar destino, selección de métodos, resumen separado y bloqueo si falta cobertura o hay un cálculo pendiente. Cotizar no necesita CrezcaPay ni crea pedidos.
- Las tarifas provienen de las zonas existentes; no se modificaron precios ni condiciones. En el local, una prenda de 140.000 COP más el envío a Bogotá de 18.000 COP da 158.000 COP.
- Comprobado por API local: Bogotá sin código postal devuelve 18.000 COP; Bucaramanga sin código postal coincide con Santander y devuelve 11.000 COP. Un destino de EE. UU. no tiene tarifas. Un carrito de 560.000 COP sigue devolviendo 18.000 COP de envío: la gratuidad no está configurada para ese caso. Se vaciaron los carritos ficticios y no se llamó a checkout.
- Pendiente: regla específica por municipio para Bucaramanga sin código postal, decisiones comerciales de gratuidad y cobertura, aviso de cuánto falta para gratuidad, validación visual móvil/escritorio y pasarela/pedidos/webhooks en entorno autorizado.
- Sin instalación en Tienda 3. El preview de 4444 sigue apuntando a Tienda 3; para probar esta versión se usa WordPress local en 8088.

## Gratuidad — 1.3.9 (preparada, configuración local pendiente)

- El usuario espera envío sin costo por encima de 500.000 COP. Para COP sin decimales, el mínimo nativo recomendado es 500001, después de cupones; exactamente 500.000 queda excluido.
- El servidor comunica si las zonas nativas garantizan gratuidad para Colombia; el carrito usa esa respuesta en lugar de asumir un umbral fijo. Cuando hay una opción gratuita disponible, el catálogo 4.44 deja de ofrecer las de pago.
- En la última prueba local, el carrito ficticio de 560.000 COP todavía devuelve 18.000 COP de envío y elegibilidad falsa. Falta guardar el método gratuito en las zonas desde el administrador. La revisión automática rechazó acceder al contenedor (requiere aprobación y la sesión no admite solicitarla).
- Pasan las pruebas JavaScript. La prueba PHP nueva `tools/test_shipping.php` queda pendiente de ejecución: PHP no está en PATH y el contenedor está bloqueado. La API local ejecuta el código nuevo sin error para el caso no elegible. No se iniciaron pagos.
