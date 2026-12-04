# 4.44 Active — rediseño de WordPress

> Registro histórico. Las rutas y comandos que cita son anteriores a la reorganización en `web/`, `tools/` y `datos/`.

## Objetivo

Adaptar Tienda 3 a 4.44 Active, marca de ropa deportiva de Bucaramanga. El usuario autorizó editar y publicar los cambios en WordPress el 3 de diciembre de 2026.

## Dirección visual acordada

- Diseño muy limpio, deportivo y cálido, con beige como base.
- Referencias indicadas por el usuario: Lululemon, Atmos Movement y Gymshark. Pendiente revisar visualmente sus referencias; no se han copiado diseños.
- Portada a pantalla completa con video de tenis o pádel, pendiente de entrega por el usuario. Evitar generar o sustituir este video sin indicación.
- Catálogo inmediatamente después de la portada, aprovechando el espacio para una colección pequeña.
- Tarjetas contiguas y fotos protagonistas; cambio entre imágenes reales del mismo producto al pasar el cursor. Ofrecer acceso a las imágenes también con teclado y en móvil.
- Diseño adaptable a escritorio y móvil, con movimiento reducido cuando el visitante lo prefiera.

## Fuentes

- WordPress: https://tienda3.tiendascrezcapay.com/
- Catálogo original: https://catalogo.treinta.co/444active-dde8a2
- Instagram: https://www.instagram.com/4.44active/
- Datos locales: `productos.json`, `categorias.json`, `colores.json`.
- Fotos locales: `imagenes/`; trazabilidad en `imagenes-manifiesto.json`.

La extracción local contiene 19 productos, 127 imágenes y seis categorías. Los precios están en COP. Existencias y precios son una captura del 3 de diciembre de 2026, no una sincronización en vivo. Conservar nombres, combinaciones y fotografías originales; no inventar atributos ni existencias.

## Revisión de WordPress — 2026-12-03

La portada pública muestra Tienda 3 con el tema Twenty Twenty-Five y una instalación básica con blog y enlaces a Shop, Cart y Checkout. La plantilla de galletas mencionada por el usuario no aparece en la portada observada. No se ha comprobado el inventario de temas ni el estado administrativo de WooCommerce.

La pantalla de acceso carga. El inicio de sesión no se completó: el entorno devuelve `runtime_access_denied` al utilizar la entrada protegida por stdin del navegador Orca. No se ha verificado la contraseña. No se han publicado cambios ni alterado productos o ajustes.

## Integración comercial — completada

- Publicado el tema 4.44 Active 1.0.1 en https://tienda3.tiendascrezcapay.com/ y actualizada la vista local http://localhost:4444.
- Importados 19 productos y 112 variantes en WooCommerce; precios y existencias se consultan desde WordPress. Se conservan los productos anteriores y Twenty Twenty-Five.
- Carrito nativo con cantidades, variantes, eliminación y checkout que llama al plugin CrezcaPay instalado. El motor devuelve el enlace; las credenciales no pasan al frontend ni al servidor de vista previa.
- Buscador trasladado junto al catálogo. Cabecera oscura para integrar el logo original sin alterar sus colores.
- El usuario indicó no considerar el cobro de envío. No se crearon tarifas ni zonas; solo se omite el cálculo para carritos enteramente de productos 4.44, manteniendo las prendas como físicas.
- Pruebas: 12 solicitudes reales y 17 comprobaciones aprobadas en Postman, más carrito y formulario en escritorio y móvil. Pedido de prueba 171 generó enlace de CrezcaPay para 160.000 COP, sin abrirlo ni pagar; cancelación confirmada. Detalles en `docs/COMMERCE-CONTRACT.md`.
- Se corrigió un error de argumentos del hook de activación. El hosting respondió temporalmente 503, después recuperó el acceso y la corrección se guardó mediante el editor nativo.
- Instalador ligero y paquete completo en `dist/`; construir desde `tools/build_wordpress.py`. La subida completa superó el límite del hosting; los medios se transfirieron en partes verificadas con SHA-256.

## Flujo de mantenimiento

1. Editar fuentes locales y reconstruir el paquete; `dist/active444` es resultado generado.
2. Conservar datos y medios al actualizar WordPress. El instalador ligero no sustituye una copia completa de los medios.
3. Ejecutar las comprobaciones guardadas del carrito. `tools/verify_gateway.py --create-test-order` requiere cancelación explícita del pedido informado y nunca completa pagos.
4. La liquidación de pagos y webhooks siguen en el plugin CrezcaPay; no se realizaron pagos reales para verificarlos.

## Registro de sesión

### Vista previa local

Actualización de marca y detalle:
- Logo original de `marca/logo-4-44-active-instagram.jpg` integrado sin modificar sus colores, en cabecera y pie. Fuente de 150 × 150 px; se presenta a 52 px.
- Navegación fija con accesos a categorías, búsqueda funcional por nombre/categoría/color y menú móvil.
- Ficha con dimensiones estables, marco de imagen independiente de las proporciones originales, miniaturas contenidas, flechas y contador de fotos. En escritorio desplazan los detalles; en móvil desplaza la ficha y el botón de cierre permanece accesible.
- Eliminado el cambio automático a la primera variante al abrir la ficha. Las cargas de imágenes anteriores no pueden reemplazar una selección posterior.
- Verificado: las 21 imágenes de Amaranta no alteran posición ni dimensiones de la ficha en escritorio; en móvil de 390 px se mantiene en 367 × 776 px al cambiar imágenes y variantes, sin desbordamiento horizontal. Menú móvil, filtros, búsqueda con acentos, resultados vacíos y cierre probados.

- Implementada en `index.html`, `preview.css` y `preview.js`, con datos de `productos.json` y fotografías locales.
- Servidor: `python3 preview_server.py`, http://localhost:4444, limitado a los archivos de la vista previa y las imágenes.
- Incluye portada editorial provisional con foto, tarjetas contiguas con segunda imagen al pasar el cursor, categorías, orden por nombre/precio y detalle con galería y variantes.
- Las compras enlazan al catálogo original; no existe carrito ni pago local. WordPress sigue sin cambios.
- Verificado en navegador: 19 tarjetas, siete vestidos al filtrar, modal de Amaranta con 21 imágenes y restauración de toda la colección. En móvil de 390 px: dos columnas, sin desbordamiento horizontal. Comprobadas las 127 rutas de imágenes y la sintaxis JavaScript.
- Video de portada integrado desde `videos/hero/ai_generated_hero.mp4`: ocupa toda la portada, con reproducción automática en silencio, bucle, reproducción inline en móvil y botón para pausar/reanudar. Imagen de respaldo extraída del mismo video. Se respeta la preferencia de movimiento reducido.
- Comprobado en navegador: video H.264 de 15 segundos reproduciéndose sin errores; pausa y reanudación funcionales; ancho completo en escritorio y móvil de 390 px sin desbordamiento; se mantienen las 19 tarjetas. El servidor local admite peticiones de rangos del MP4.
- Integración de WordPress pendiente. La pestaña de administración ya aparece autenticada; continuar desde esa sesión cuando se retome la integración.

Se revisaron las instrucciones y memoria del proyecto WordPress Tiendas, se verificó el catálogo local y se abrió la tienda pública y su acceso en Orca. No se almacenaron credenciales en los archivos del proyecto. Registro reconciliado con Obsidian en la sesión 2026-12-03 - 4.44 Active vista previa y en las decisiones del hub WordPress Tiendas.
