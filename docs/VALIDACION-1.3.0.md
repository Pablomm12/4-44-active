# Validación de la edición híbrida · 2026-12-07

Pruebas en WordPress 7.1.5, WooCommerce 11.2.1 y PHP 8.2 en una instalación local del equipo con datos ficticios. La cuenta de prueba tenía el rol Gestor de tienda. Tienda 3 sigue sirviendo 1.1.0.

| Flujo | Resultado |
| --- | --- |
| Preparación | La página Inicio recibió el título y la descripción guardados anteriormente. Se creó su primera revisión y ejecutar la preparación otra vez devolvió la misma página. |
| Permisos | El Gestor pudo editar Inicio, elegir medios y abrir Análisis. La cuenta carecía de permiso para borrar Inicio o ejecutar la preparación de portada. |
| Vista previa y publicación | La vista previa autenticada mostró el título cambiado. La URL pública conservó el título anterior hasta pulsar Guardar. |
| Revisiones | Se abrió Revisiones, se eligió una anterior y se restauró, retirando el orden de prendas guardado en la versión posterior. |
| Medios | Desde el editor se eligieron un MP4 y un JPG de Medios. Las dos URLs guardadas se cargaron como `source` y `poster` en la portada. |
| Colección | Se eligieron dos prendas ficticias, se cambió su orden con las flechas y el catálogo recibió ese orden en Selección 4.44. |
| Diseño | Comparación con 1.2.0 a 390 y 1440 px, usando los mismos textos. La franja, cabecera, portada, título, colección, marca y pie conservaron dimensiones y posiciones, sin desbordamiento horizontal. El diálogo de checkout sigue en la plantilla. |
| Análisis y CSV | El Gestor abrió Prendas más vendidas. El pedido ficticio se reflejó con dos unidades y 130.000 COP. El botón Descargar generó un CSV en el navegador. |

Pendiente en Tienda 3 después de autorizar el despliegue: repetir el ensayo con la cuenta que usará la dueña, comprobar enlaces de contacto, anuncios y medios existentes, y recorrer el carrito. Los pedidos de prueba locales no se enviaron a la pasarela. La prueba de CSV cubre la descarga inmediata en un informe pequeño. Si se requieren informes por correo o una importación histórica, verificar los trabajos en segundo plano del hosting.

Esta actualización parte de `main` 1.2.0. El PR 1.2.1 de Daniel se revisa por separado.
