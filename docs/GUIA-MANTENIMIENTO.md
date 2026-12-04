# Tu tienda 4.44 Active

**Para la dueña de la marca · guía de la versión 1.1.0.** Esta versión está instalada en Tienda 3 como tema separado «4.44 Active - Administrable». Se migraron las fotos y se verificaron catálogo, edición de portada y carrito. Sigue pendiente el ensayo con la propietaria y su cuenta Gestor de tienda.

Tu rutina tiene tres lugares: **Productos** para prendas, **Mi tienda 4.44** para portada y contacto, y **WooCommerce → Pedidos** para ventas. No necesitas abrir archivos ni escribir código.

Entra en la dirección de administración que te entregue el equipo. En la instalación de pruebas es [wp-admin de Tienda 3](https://tienda3.tiendascrezcapay.com/wp-admin/). Guarda el enlace definitivo como favorito. Usa tu cuenta personal; el equipo te dará el acceso por separado.

## Antes de empezar

Una **prenda** es un producto, como «Vestido Amaranta». Una **variación** es la combinación que vendes, como «Negro / SM». Cada combinación tiene su precio y su cantidad. **Guardar variaciones** guarda esos datos; **Actualizar** guarda y publica el producto completo. Un **borrador** sirve para preparar una prenda sin mostrarla a clientes.

Regla para cada cambio: **editar → guardar → abrir la tienda → comprobar**. Una pestaña abierta antes del cambio puede necesitar recargarse. Si no ves el cambio, sigue la ayuda al final.

## Quiero reponer una talla o marcarla como agotada

1. Ve a **Productos → Todos los productos**, busca el nombre y pulsa **Editar**.
2. En **Datos del producto → Variaciones**, abre el color y la talla exactos.
3. Activa **Gestionar inventario** en esa combinación. Escribe la cantidad total que tienes: si quedaban 3 y llegaron 5, escribe **8**, no 5. Si no queda ninguna, escribe **0**. Mantén **No permitir reservas** para vender solo unidades disponibles.
4. Pulsa **Guardar cambios** en las variaciones y **Actualizar** en el producto.
5. Abre la tienda, entra en la prenda y elige esa combinación. Con 0 debe indicar agotado; las demás tallas conservan sus cantidades.

Si no hay tallas ni colores (producto simple), la cantidad está en **Datos del producto → Inventario**. Una venta puede descontar existencias; revisa el valor actual antes de reponer. No uses cantidad 0 para retirar toda una colección: usa Borrador.

## Quiero cambiar un precio o hacer una oferta

1. Abre la combinación en **Variaciones**. Escribe el precio normal en pesos: **160000** significa $160.000 COP. No escribas puntos ni el símbolo $.
2. Para una oferta, escribe un **Precio rebajado** menor. Puedes usar **Programar** si quieres fechas; revisa la zona horaria con el equipo antes de la primera campaña.
3. Si la oferta aplica a todas las tallas, revisa cada combinación. Guarda variaciones y actualiza.
4. Comprueba el precio eligiendo la talla y color en la tienda. Con precios distintos, la tarjeta puede mostrar el precio menor de la prenda. El carrito muestra el precio de la combinación elegida.

Para terminar una oferta inmediata, borra el precio rebajado y guarda. «Mayor descuento» ordena por el mayor porcentaje activo entre las combinaciones; el precio anterior tachado y el porcentaje no se dibujan en las tarjetas. No anuncies códigos de cupón: el checkout actual no tiene campo para introducirlos.

## Quiero añadir una prenda

Lo más fácil suele ser **duplicar una prenda parecida**. Pide al equipo que deje un ejemplo limpio con tallas y colores habituales.

1. En **Productos**, busca el ejemplo y pulsa **Duplicar**. La copia queda como borrador. Cambia el nombre; no dejes «Copia» en el nombre final.
2. Revisa la descripción corta (se muestra en el detalle), la categoría y las fotos. Cambia **Imagen del producto** para la foto principal. Añade fotos a **Galería del producto**; arrástralas para cambiar su orden. La segunda foto aparece al pasar el cursor sobre la tarjeta.
3. En **Datos del producto → Inventario**, comprueba **Mostrar en 4.44 Active**. No cambies los SKU de prendas existentes. Para una copia nueva usa un SKU único o déjalo vacío; pide ayuda si aparece «SKU duplicado».
4. Si tiene tallas o colores, elige **Producto variable**. En **Atributos**, revisa los valores de Color y Talla y activa **Usado para variaciones**. En atributos locales, separa los valores con `|`, por ejemplo `SM | ML`. Guarda atributos.
5. En **Variaciones**, crea las combinaciones que realmente vendes. Cada una debe tener color y talla exactos, estar habilitada y tener precio, inventario y cantidad inicial. Elimina combinaciones que no ofreces. No dejes «Cualquier color» ni «Cualquier talla» en tu rutina habitual.
6. Selecciona la foto correspondiente en cada variación, por ejemplo la foto negra para Negro / SM. Revisa todas las combinaciones: duplicar también puede copiar precios, ofertas y cantidades que debes corregir.
7. Guarda variaciones. Revisa nombre, categoría, descripción, fotos, precio y cantidades. Pulsa **Publicar**.
8. Abre la tienda en otra pestaña. Busca la prenda, comprueba su filtro y abre cada combinación. Añade una al carrito, verifica foto, talla, color y precio y retírala. No hace falta enviar un pedido ni pagar.

Para una prenda sin opciones, elige **Producto simple** y completa precio e inventario directamente. Si te resulta más fácil empezar de cero, usa **Productos → Añadir nuevo** y sigue los mismos puntos.

## Quiero cambiar fotos, nombre o descripción

Entra en el producto y cambia el título, la descripción corta, la imagen principal o la galería. Guarda con **Actualizar** y comprueba la tienda. La descripción admite texto; en la portada se presenta como texto sencillo, sin maquetación especial.

Usa fotos verticales con encuadre parecido, buena luz y fondo consistente. Como punto de partida, exporta JPG de unos 1200 px de ancho, procurando un peso menor a 400 KB; conserva los originales aparte. El límite real lo indica la pantalla de Medios. Escribe texto alternativo que describa la prenda, por ejemplo «Vestido Amaranta negro, vista frontal». No borres archivos de Medios que aún use otra prenda. Cambiar una foto de la galería no cambia automáticamente la foto específica de cada color.

## Quiero organizar o retirar prendas

- **Categoría:** selecciona la categoría en el producto. Puedes crear una en **Productos → Categorías** y asignarla. El filtro aparece cuando tenga una prenda publicada y marcada 4.44. Una prenda puede aparecer en varias categorías. Los accesos rápidos de cabecera siguen siendo los seleccionados por el equipo.
- **Destacar:** en la lista de Productos, pulsa la estrella de la prenda. Los destacados aparecen primero con «Selección 4.44». Para cambiar su orden, usa **Productos → Ordenar** y arrastra las prendas; confirma el resultado en la tienda.
- **Retirar temporalmente:** cambia el estado del producto a **Borrador** y guarda. Para devolverlo, publícalo otra vez. Desmarcar **Mostrar en 4.44 Active** lo retira de la portada, pero puede seguir existiendo su ficha nativa: usa Borrador si quieres retirarlo del sitio.
- **Agotado:** cantidad 0 evita vender esa combinación. No borres el producto: conserva su historial.

## Quiero cambiar portada, contacto, logo o video

1. Abre **Mi tienda 4.44** en el menú izquierdo.
2. Cambia la franja superior, el título, la descripción, el texto del botón o la frase de marca. Mantén títulos breves para que se lean bien en celular. En el título, Enter decide dónde pasa a la siguiente línea.
3. Para WhatsApp escribe país y número completo, por ejemplo `573165730995`. Para redes pega el enlace completo que empieza por `https://`.
4. Para logo, video o imagen de portada pulsa **Elegir archivo**, selecciona uno de Medios o súbelo. El video debe ser MP4. Si supera el límite de subida, pide al equipo que lo suba. **Usar original** recupera el archivo original de la marca para ese campo.
5. Pulsa **Guardar cambios de mi tienda**. Los cambios quedan públicos al guardar; esta pantalla no tiene vista previa privada ni historial de versiones. Copia los textos anteriores antes de reemplazarlos.
6. Abre la tienda en celular y computador. Revisa legibilidad, logo, enlaces y video. La imagen de portada se muestra antes de que arranque el video.

Esta pantalla mantiene el diseño. Para cambiar distribución, colores, tipografía, textos del pago o políticas, contacta al equipo.

## Quiero revisar una venta y preparar su entrega

1. Entra en **WooCommerce → Pedidos** y abre el pedido.
2. Revisa estado, notas, prendas, tallas, cantidades, contacto y dirección.
3. Confirma el pago registrado y su referencia siguiendo el procedimiento que el equipo valide con CrezcaPay. **Un enlace de pago generado, una captura o la página de regreso no prueban por sí solos que se recibió el dinero.** Si hay dudas, confirma con el equipo antes de despachar.
4. Prepara y entrega el pedido según el acuerdo del negocio. Añade una nota privada para dejar registro y actualiza el estado cuando corresponda. Los cambios de estado pueden enviar correos al cliente.

Un pedido pendiente aún espera pago; procesando suele indicar que ya puede prepararse; completado indica finalización. El equipo debe validar estos estados con la pasarela antes de entregarte la operación. No marques pagado para «arreglar» un pedido. Para cancelaciones, devoluciones y reembolsos, sigue el procedimiento acordado; cambiar el estado no garantiza devolver el dinero por la pasarela.

**Envíos:** la versión heredada no cobra envío automáticamente para el catálogo 4.44. Coordina el costo y la cobertura con el equipo antes de comunicar condiciones al público. Cambiar una frase no cambia las reglas del checkout.

## Quiero ver ventas e inventario

Abre **Análisis → Resumen**, elige el rango de fechas y consulta ingresos y pedidos. En **Productos / Variaciones** revisa qué combinaciones se venden más. Para inventario usa **Productos** y sus filtros de existencias o el informe de inventario disponible en tu instalación. Compara períodos con el mismo rango y los mismos estados. Los informes pueden tardar en actualizarse y no equivalen al saldo liquidado por la pasarela.

## Si algo no sale como esperabas

| Problema | Qué revisar |
| --- | --- |
| No aparece una prenda | Publicada, «Mostrar en 4.44 Active» activo, visibilidad en catálogo, categoría y buscador sin filtros. Si se ocultan agotados globalmente, revisa existencias. |
| No puedo comprar una talla | Combinación exacta habilitada, precio guardado, inventario y cantidad. Guarda variaciones y Actualizar. |
| Aparece la foto equivocada | Imagen principal, galería y foto propia de esa variación. |
| No veo mi cambio | Guarda, recarga, prueba una ventana privada y consulta al equipo por la caché. No repitas una importación. |
| Me equivoqué de precio o cantidad | Vuelve a escribir el valor correcto, guarda y comprueba. Si ya hubo una venta, avisa al equipo antes de cambiar el pedido. |
| Cambié un texto y quiero volver | Pega el texto anterior que copiaste y guarda. Para imágenes usa «Usar original». |
| Error al cobrar o pantalla caída | Envía al equipo hora, producto, acción, texto del error y número de pedido si existe. No envíes contraseñas ni datos de tarjetas. No repitas un pago incierto. |

## Rutina sencilla

**Cada día con ventas:** revisar pedidos y pagos, preparar entregas y revisar faltantes. **Cada semana:** comprobar contacto, fotos, ofertas vigentes y existencias. **Cada mes con el equipo:** comprobar respaldos y restauración, actualizaciones probadas, accesos y renovación de dominio/hosting. La dueña gestiona contenido y negocio; el equipo mantiene el software y resuelve incidencias.

Referencia para ampliar: [productos variables de WooCommerce](https://woocommerce.com/document/variable-product/), [editor de productos](https://woocommerce.com/document/managing-products/product-editor-settings/) y [categorías y atributos](https://woocommerce.com/document/managing-product-taxonomies/). Los nombres exactos de botones pueden variar según la versión e idioma instalados.
