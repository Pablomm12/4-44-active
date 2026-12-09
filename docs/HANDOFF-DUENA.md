# Handoff para Daniel y Pablo · entrega de la tienda a su dueña

**Base de referencia:** tema **4.44 Active - Administrable 1.3.3** (`active444-editor`), desplegado el 9 de diciembre de 2026 en Tienda 3 desde `eed2033` (PR #14). Repositorio `Pablomm12/4-44-active`.

La dueña entra al WordPress alojado desde el navegador con su cuenta **Gestor de tienda**. Su rutina empieza en **Mi tienda 4.44** y **Productos**. La tienda conserva cambios de negocio en WordPress y WooCommerce. GitHub conserva el código del tema, el manual y los guiones. Docker y la vista local son herramientas del equipo técnico.

## Punto de partida para el agente de Daniel

> Lee este archivo, `docs/GUIA-MANTENIMIENTO.md`, `docs/PLAN-CAPACITACION.md`, `CONTRIBUTING.md` y `docs/VALIDACION-1.3.0.md`. El siguiente objetivo es repetir los casos de aceptación en una copia autorizada usando la cuenta Gestor de tienda, registrar qué puede hacer la dueña sin ayuda y ajustar los guiones con los nombres observados antes de grabar. Confirma el entorno y la versión antes de escribir datos. Usa la cuenta real de entrega solo en el entorno y alcance acordados. Si falta acceso, prepara el ensayo y registra qué quedó pendiente. Conserva WooCommerce como fuente del catálogo y WordPress como editor de contenido. Reporta cada fallo con pasos y evidencia y abre cambios separados por tarea para revisión de Pablo y Daniel.

## Qué se sabe y qué falta confirmar

- **Tienda 3, 1.3.3:** WordPress confirmó la actualización. La portada pública respondió HTTP 200 y entregó estilos 1.3.3. Eso comprueba el despliegue, pero el ensayo de la dueña en esa instalación sigue pendiente.
- **Pruebas locales:** con 1.3.0 se probaron permisos de Gestor, edición y revisión de Inicio, medios, destacados y CSV pequeño con un pedido ficticio. Con 1.3.3 se comprobó localmente el tratamiento del aviso de retirada del carrito. Repite los flujos de esta entrega en el entorno que se grabará.
- **Pendientes operativos:** cobertura y tarifas acordadas, procedimiento de pago confirmado con CrezcaPay, restauración de respaldo, y salud del Programador de acciones. Si ves `%1$d past-due action`, guarda la hora y captura para soporte. Puede afectar trabajos en segundo plano. La causa y el resultado de los CSV enviados por correo o de la importación histórica requieren comprobación aparte.

## Preparación del ensayo

1. Acordar una copia autorizada para cambios. Confirmar URL, tema activo y versión de WooCommerce. Para grabar, usar datos ficticios y ocultar avisos o pantallas que expongan información privada. En una tienda con datos reales, hacer solo las comprobaciones de lectura acordadas.
2. Entrar como **Gestor de tienda** en un perfil separado. Abrir **Mi tienda 4.44** y verificar **Editar portada**, **Ventas y análisis**, **Ver mis productos** y **Ver pedidos**. Si falta un acceso, el equipo verifica permisos y, para portada, que exista **Inicio · 4.44 Active**. El administrador prepara la página si hace falta.
3. Crear un borrador de práctica con dos variaciones exactas, **Negro / SM** y **Negro / ML**, dos fotos y cantidades iniciales 3 y 2. Usar precios distintos, por ejemplo 160000 y 170000 COP. Preparar un JPG, un MP4 y un pedido ficticio elegible para Análisis en la copia, con dos unidades de una segunda prenda de práctica a 65000 COP para obtener 130000 COP de ventas netas sin cupones ni devoluciones. Usar el pedido también para practicar lectura y notas privadas. Evitar pasarela activa y correos reales en el ensayo.
4. Abrir una ventana de visitante para comprobar portada, catálogo y carrito. Anotar valores iniciales de los campos y revisiones que se modificarán. La dueña conduce el ensayo leyendo solo la tarea y el manual. Otra persona registra dónde se detuvo y cualquier pista que necesitó.
5. Al terminar, restaurar textos, medios, orden y contacto del entorno. Pasar la prenda publicada de práctica a borrador y limpiar el carrito. Conservar los datos ficticios solo en la copia destinada a grabación.

## Casos de aceptación

Las rutas y botones de 4.44 se contrastaron con el tema 1.3.3. Las etiquetas nativas de WordPress y WooCommerce se deben anotar tal como aparezcan en el panel de destino.

| Caso | Tarea para la dueña | Resultado que observa el equipo |
| --- | --- | --- |
| A01 | Encontrar dónde editar una prenda, la portada y las ventas. | Llega a los tres lugares desde **Mi tienda 4.44**. Usa su rol habitual. |
| A02 | Duplicar el ejemplo, completar y publicar la prenda. | Borrador hasta pulsar **Publicar**. Nombre, SKU, fotos, categoría, visibilidad y casilla 4.44 correctos. Cada variación vendible tiene precio y cantidad. Aparece en la tienda. |
| A03 | Cambiar la foto principal, reordenar la galería, cambiar una foto de variación y editar la descripción corta. | La tarjeta, su segunda foto en escritorio, la galería y la imagen correspondiente al seleccionar la variante se ven como se espera. Revisar también en móvil. |
| A04 | Agotar SM, reponerla y luego agotar toda la prenda. | Con SM en 0 y ML con existencias, solo ML se puede agregar. Reponer SM la vuelve vendible. Con todas en 0 se ve **Agotado** y ninguna se puede agregar, salvo que la tienda esté configurada para ocultar agotados. Mantener reservas desactivadas en la prueba. |
| A05 | Cambiar precio y poner y retirar una oferta. | Coinciden detalle y carrito para la variante elegida. Al terminar la oferta vuelve el precio normal. |
| A06 | Asignar categoría, destacar la prenda, retirarla y volverla a publicar. | Aparece en su filtro. Se respeta el orden con **Selección 4.44**. El borrador desaparece para visitantes y vuelve al publicar. |
| A07 | Cambiar texto, imagen o video de portada, revisar antes de guardar y recuperar una revisión. | La vista previa muestra el cambio y la tienda pública conserva el anterior hasta **Guardar**. Tras guardar y restaurar, ambas comprobaciones públicas coinciden. Verificar también franja, botón y sección Nuestra marca. |
| A08 | Cambiar logo, WhatsApp, redes y texto de envíos en la copia. | Tras guardar, se ven los cambios y funcionan los enlaces. **Envíos** conserva su carácter informativo. Se restauran los datos iniciales. |
| A09 | Leer un pedido simulado y explicar cuándo lo despacharía. | Identifica artículo, variante, cantidad, dirección, notas y estado. Distingue confirmación de pago de un enlace generado. |
| A10 | Encontrar lo vendido este mes, la variante más vendida y lo que falta reponer. Descargar e importar el CSV en una hoja. | Período y filtros visibles. La fila, unidades y ventas coinciden con el pedido semilla. Comprueba columnas del CSV. Si el informe pide exportación por correo, registrar si llegó y abrió. |
| A11 | Agregar la variante disponible, ponerla en 0 desde el Gestor y volver al carrito visitante. | En la copia, verificar retirada y aviso una sola vez. Reponer, recargar y comprobar que añadir al carrito otra vez no repite el aviso anterior. No enviar el formulario de pago. |
| A12 | Recuperarse al ver «no aparece mi cambio». | Comprueba guardado, recarga como visitante y revisa el campo específico. Puede explicar el error al equipo con pasos y hora. |

Registrar cada caso como **sola**, **con una pista**, **requiere repetir** o **bloqueado** y guardar fecha, versión, rol, resultado observado y evidencia. Una fila de ejemplo de formato, sin resultado simulado:

```text
A04 | Fecha | Entorno y versión | Gestor de tienda | Resultado observado | Pista o bloqueo | Evidencia | Responsable
```

## Siguiente iteración y entrega

- Uno de los dos prepara entorno y datos. El otro observa y anota los pasos que causan dudas. Intercambien roles antes de grabar.
- Si la dueña encuentra la ruta pero los clics son poco claros, ajustar el [manual](GUIA-MANTENIMIENTO.md) y el [guion](PLAN-CAPACITACION.md). Si los pasos correctos fallan o se prestan a error, crear una Issue con caso de aceptación, versión, rol, pasos, resultado esperado y evidencia sin datos privados.
- Traer `origin/main` antes de crear una rama corta. Un PR por cambio revisable, con revisión del compañero. Cambios de interfaz o permisos llevan actualización del manual y del guion en ese mismo PR. Consultar [colaboración](../CONTRIBUTING.md) y [despliegue](DESPLIEGUE.md).
- Grabar cuando el flujo haya pasado con el rol adecuado. Entregar a la dueña un favorito al panel, acceso a **Guía de edición**, enlaces de los videos y contacto de soporte.
- El equipo conserva temas, plugins, respaldos, hosting, ajustes de pago y envío, importaciones masivas y resolución de incidencias. Las modificaciones de diseño fuera de los controles de portada pasan por `web/` o `wordpress/` y una nueva versión del tema.
