# 4.44 Active — comercio

Se reutiliza la Store API de WooCommerce, sin modificar el plugin CrezcaPay.

- `GET /wc/store/v1/cart`: carrito y token anónimo de sesión.
- `POST /wc/store/v1/cart/add-item`: `{id: ID de variante WooCommerce, quantity}`. No se envían precios.
- `POST /wc/store/v1/cart/update-item`: `{key, quantity}`.
- `POST /wc/store/v1/cart/remove-item`: `{key}`.
- `POST /wc/store/v1/cart/update-customer`: dirección para validación y totales nativos.
- `POST /wc/store/v1/checkout`: direcciones, `payment_method: crezcapay`, `payment_data: []`, `expected_total` igual al total confirmado del carrito. WooCommerce llama al gateway instalado.
- Todos los POST llevan `Cart-Token`. Se impide el envío simultáneo y no se reintenta automáticamente una creación de pago con respuesta incierta. Los tokens no se registran en evidencias.

El servidor de vista previa únicamente retransmite estas rutas nativas a Tienda 3 y el catálogo público. No usa credenciales de administrador ni registra cuerpos, tokens o datos personales. En WordPress se accede directamente a la API nativa.

Los productos y sus variantes se importan una sola vez por SKU de origen. Los reintentos no reinician existencias. Solo se administra el catálogo de 4.44; se conservan los productos de demostración y el tema anterior. El importador exige sesión administrativa, capacidad `manage_woocommerce` y nonce.

El propietario indicó excluir el cobro del envío. No se crean tarifas ni zonas. Para carritos compuestos exclusivamente por productos de 4.44 se omite el cálculo de envío; los productos siguen siendo físicos y el checkout recoge la dirección. No se altera el cálculo de otros catálogos.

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
