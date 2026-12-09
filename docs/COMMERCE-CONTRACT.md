# 4.44 Active — comercio

Se reutiliza la Store API de WooCommerce, sin modificar el plugin CrezcaPay.

La información del envío se muestra en el resumen de importes, no junto al precio de cada prenda del carrito o checkout.

El carrito separa prendas, envío y otros cargos. Hasta cotizar el destino actual en checkout, muestra el subtotal sin envío con «+ envío» al lado del importe. No presenta como confirmado un envío estimado por WooCommerce con la ubicación por defecto o una dirección guardada en sesión. Tras cotizar, muestra el envío y el total nativo completo. Cuando el envío confirmado cuesta cero, se muestra «Envío sin costo». Desde 1.3.9, `extensions.active444.free_shipping_in_colombia` en la respuesta del carrito indica si todos los métodos gratuitos de las zonas que podrían cubrir Colombia admiten el carrito actual y existe una zona nacional sin límite postal. Antes de conocer el destino, solo ese indicador permite mostrar «Envío sin costo». No se duplica el mínimo en JavaScript y se delega el efecto de cupones e impuestos a la disponibilidad nativa. La cobertura y selección de tarifa siguen siendo obligatorias antes de pagar. No se modifican los totales del servidor para ocultar estimaciones.

El formulario de checkout puede abrirse con prendas aunque CrezcaPay no esté disponible. Se muestra un aviso y se deshabilita el botón de pago; también se rechaza el envío del formulario antes de actualizar el cliente o crear un pedido. Al confirmar un pago disponible, se comprueba de nuevo la disponibilidad después de actualizar el cliente. Abrir el formulario no simula una pasarela. La cotización de envío funciona aunque no haya pasarela.

- `GET /wc/store/v1/cart`: carrito y token anónimo de sesión.
- `POST /wc/store/v1/cart/add-item`: `{id: ID de variante WooCommerce, quantity}`. No se envían precios.
- `POST /wc/store/v1/cart/update-item`: `{key, quantity}`.
- `POST /wc/store/v1/cart/remove-item`: `{key}`.
- `POST /wc/store/v1/cart/update-customer`: dirección para validación, tarifas y totales nativos. La cotización envía solo la dirección de envío; no necesita nombre, correo o teléfono.
- `POST /wc/store/v1/cart/select-shipping-rate`: `{package_id, rate_id}` para seleccionar un método disponible.
- `POST /wc/store/v1/checkout`: direcciones, `payment_method: crezcapay`, `payment_data: []`, `expected_total` igual al total confirmado del carrito. WooCommerce llama al gateway instalado.
- Todos los POST llevan `Cart-Token`. Se impide el envío simultáneo y no se reintenta automáticamente una creación de pago con respuesta incierta. Los tokens no se registran en evidencias.

El servidor de vista previa únicamente retransmite estas rutas nativas a Tienda 3 y el catálogo público. No usa credenciales de administrador ni registra cuerpos, tokens o datos personales. En WordPress se accede directamente a la API nativa.

Los productos y sus variantes se importan una sola vez por SKU de origen. Los reintentos no reinician existencias. Solo se administra el catálogo de 4.44; se conservan los productos de demostración y el tema anterior. El importador exige sesión administrativa, capacidad `manage_woocommerce` y nonce.

Desde la rama de envíos (1.3.5, validación local), los productos físicos usan las zonas y métodos nativos de WooCommerce. El tema no crea zonas, precios ni umbrales de gratuidad. La única regla propia es el envío gratis por ciudad en Bucaramanga y Floridablanca (desde 1.3.11; solo se compara la ciudad normalizada, no el departamento), porque las zonas de WooCommerce no distinguen municipios; si esa ciudad está en la lista, la tarifa gratuita sustituye a las de pago. La tarifa se consulta al cambiar la dirección, incluso sin pasarela. Se exige una opción seleccionada por paquete antes de pagar; un destino sin opciones no se interpreta como envío gratis. El total confirmado incluye envío, descuentos, impuestos y cargos calculados por el servidor. Las reglas de WooCommerce para otros catálogos se conservan. Antes de instalar fuera de local deben aprobarse las condiciones comerciales y probarse la pasarela. La política anterior excluía el envío para carritos exclusivos de 4.44.

Fuente primaria: https://developer.woocommerce.com/docs/apis/store-api/resources-endpoints/cart/ y https://developer.woocommerce.com/docs/apis/store-api/resources-endpoints/checkout/.

Descubrimiento: se verificó en el administrador que WooCommerce y CrezcaPay están activos, moneda COP, gateway `crezcapay` habilitado y soporte de bloques declarado por el plugin. Postman CLI instalado no soporta `status`, `whoami` indica sesión no autenticada y `init` termina con `SecItemCopyMatching failed -50`. Se omiten búsquedas de equipo y no se publican recursos; se conservan contrato y verificaciones locales.

## Evidencia del 3 de diciembre de 2026

- Tema 4.44 Active 1.0.1 instalado en Tienda 3. Se conserva Twenty Twenty-Five como recuperación y se conservan los productos anteriores.
- 19 productos y 112 variantes de WooCommerce, importados desde los archivos originales. Fotos y video transferidos en 132 partes con verificación SHA-256 debido al límite de subida del hosting.
- Colección `postman/collections/4.44-commerce`: 12 solicitudes contra WooCommerce real, 17 comprobaciones aprobadas, cero fallos, código de salida 0. No se publicaron los resultados ni tokens. Comando: `/Users/pablomartinez/.local/bin/postman collection run postman/collections/4.44-commerce --no-report-events --delay-request 150 --timeout-request 30000`.
- La colección prueba sesiones, precio del servidor frente a adulteración del cliente, cantidades inválidas, dos variantes distintas, actualización, eliminación, carrito vacío y checkout vacío rechazado. No inicia pagos.
- Prueba adicional real del gateway: pedido 171 de 160.000 COP, método `crezcapay`, enlace devuelto por `pay.pagos.crezcamos.com`. No se siguió el enlace ni se efectuó pago. Pedido cancelado mediante el administrador; `date_paid` ausente. Evidencia sin tokens ni enlaces efímeros en `gateway-verification.json`.
- Verificado el formulario y carrito en escritorio y móvil de 390 px sin desbordamiento. La portada pública responde 200 sin sesión y muestra catálogo y checkout.
- La activación inicial reveló un número incorrecto de argumentos del hook `after_switch_theme`; corregido con `accepted_args=2`, aplicado mediante el editor nativo de WordPress y comprobado sin errores PHP. El hosting respondió 503 temporalmente y luego recuperó el acceso. El tema fuente y el instalado incluyen la corrección.

La evidencia verifica la generación de un enlace, no la liquidación de un pago ni los webhooks posteriores. Esas operaciones siguen bajo el plugin existente. No se ejecutaron simulaciones de fallos del motor financiero.
