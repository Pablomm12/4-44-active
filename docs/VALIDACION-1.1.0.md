> **Estado actual — 2026-12-04:** versión 1.1.0 instalada en Tienda 3 como **4.44 Active - Administrable**, carpeta `active444-editor`. PHP y pruebas de catálogo/carrito aprobadas. Las secciones iniciales de este archivo registran el estado histórico previo al despliegue. Ver evidencia actual al final y `owner-release-verification.json`.

# Validación local — 2026-12-03

Versión preparada: **1.1.0**. No desplegada ni verificada en el WordPress del hosting.

| Comprobación ejecutada | Resultado |
| --- | --- |
| `node --check preview.js` y `node --check commerce.js` | Aprobada, salida 0. |
| Compilación Python de build y empaquetador | Aprobada. |
| `python3 tools/build_wordpress.py` | ZIP completo y ligero generados; campos editoriales encontrados por aserciones. |
| `python3 tools/package_handoff.py` | ZIP de entrega íntegro, documentación y tema incluidos. |
| `postman collection lint postman/collections/4.44-catalog` | 1 solicitud, 0 errores, 0 advertencias. Solo validación estructural. |

No ejecutadas: sintaxis PHP, `php tools/test_catalog.php`, WordPress/WooCommerce real, permisos en administrador, migración de medios, QA visual, colección HTTP nueva y pagos. No hay PHP local; acceso al socket Docker denegado. La descarga de utilidades de validación falló con ENOTFOUND de npm. Estas limitaciones no prueban ni descartan defectos PHP. La matriz de staging está en `GUIA-DESARROLLADORES.md` y es requisito de publicación.

Para la colección nueva, una vez desplegada en staging:

```sh
/Users/pablomartinez/.local/bin/postman collection run postman/collections/4.44-catalog --env-var 'site_url=https://URL-DE-STAGING' --no-report-events
```

Es una comprobación de lectura del contrato; puede aprobar un catálogo vacío y no demuestra que la migración retuvo todas las prendas. Comparar cantidades e imágenes por separado. La colección histórica `4.44-commerce` mantiene la expectativa de 19 prendas y requisitos de inventario; usar una copia ajustada a los datos de staging para una colección ampliada, sin sustituir la evidencia histórica por resultados de otra versión.

Postman sin sesión; `init --json` falla con Keychain `SecItemCopyMatching failed -50`; Context Graph no consultado. No se enviaron mensajes ni se cambiaron recursos en la tienda real.

## Preparación de Tienda 3 — 2026-12-04

Pablo autorizó usar directamente Tienda 3 como instalación de desarrollo. Se accedió mediante la sesión administrativa abierta en el navegador de Orca. Se instaló y activó UpdraftPlus 1.26.16 y se ejecutó respaldo manual de base de datos, plugins, temas, subidas y otros archivos. El panel informó «La copia de seguridad se ha realizado correctamente y se ha completado» a las 17:28:02 según el reloj de WordPress; copia iniciada a las 17:27. Disponible en Ajustes → UpdraftPlus → Copia de seguridad / Restaurar. La copia permanece en el servidor; no se configuró almacenamiento remoto ni se probó restaurarla. No incluye necesariamente configuración externa al alcance del plugin.

WordPress muestra «Próximamente» y nueve tareas programadas atrasadas. El respaldo manual terminó pese al aviso. El tema continúa en 1.0.3 según confirmación del usuario; no se sustituyeron sus archivos ni se editaron productos o ajustes de la pasarela. La instalación y las pruebas de 1.1.0 siguen pendientes.

## Instalador paralelo para límite de 2 MB

Se generó `dist/active444-pruebas-1.1.0-installer.zip` con carpeta raíz `active444-pruebas` y nombre «4.44 Active - Pruebas 1.1.0». Instala un tema distinto, sin reemplazar `active444` 1.0.3. No contiene fotos ni video: tras instalarlo, se requiere completar la transferencia de las 132 partes de `dist/asset-parts` con su manifest antes de dar por validada la portada. No reimportar los productos. ZIP verificado localmente, menor de 2 MB; instalación, activación y PHP todavía pendientes.

## Despliegue y pruebas completados — 2026-12-04

- Se activó primero `active444-pruebas`, se transfirieron 132 partes con verificación SHA-256 y se migraron medios desde la nueva pantalla administrativa. Las 19 prendas y sus fotos por variación ahora usan URLs de uploads de WordPress. Repetir la migración no cambió las galerías.
- PHP 8.2 mediante Docker: sintaxis de todas las fuentes y plantillas aprobada; 9 pruebas del adaptador aprobadas. Se pudo ejecutar tras habilitar permisos en esta sesión.
- Se corrigió la ubicación de «Mostrar en 4.44 Active»: General está oculto para variables en este WooCommerce; la casilla está en Inventario. El editor nativo revirtió el cambio al fallar su comprobación de loopback. Se desplegó por el instalador oficial un tema separado `active444-editor`, con la corrección y el video incluidos (ZIP de 1.797.449 bytes). No se sustituyeron ni borraron `active444` 1.0.3 ni `active444-pruebas`. Se verificó la casilla visible y marcada en Serena, producto variable existente.
- `4.44-catalog`: 1 solicitud, 4 aserciones aprobadas contra el tema final. `4.44-owner-workflows`: 6 solicitudes, 6 aserciones aprobadas al publicar el demo 177; oferta 140000, stock 3, precio autoritativo del servidor, exceso de stock rechazado y limpieza del carrito de invitado. Migración anónima rechazada; petición con sesión y nonce inválido rechazada con 403.
- `4.44-commerce`: 12 solicitudes, 17 aserciones aprobadas contra WooCommerce de Tienda 3 a través del preview local. Dos variantes, cantidades, precio adulterado y checkout vacío. No se generaron pedidos ni pagos.
- Se creó un producto simple desde el editor nativo de WooCommerce, se publicó y apareció en portada sin editar JSON. Precio rebajado y cambio de stock a 0 se reflejaron. Quedó en Borrador con cantidad 3 y precios 160000/140000 para capacitación; el catálogo final volvió a 19 prendas y 112 variantes. Los IDs, precios y existencias originales coinciden con la lectura previa.
- Se guardó una franja de prueba en Mi tienda 4.44, se observó sin sesión y se restauró. Revisión visual a 390 px y 1280 px; detalle Amaranta Celeste/SM carga foto propia y permite compra. Video HTTP 206, bytes iniciales iguales al original. Sin desbordamiento horizontal en portada; sin imágenes con URL rota en la revisión final. No se alteró el carrito abierto de la sesión del navegador; las pruebas usaron carritos nuevos independientes.

Pendientes de entrega: validar cuenta Gestor de tienda y ensayo con la propietaria; compras sandbox/liquidación/webhooks; cobertura/envíos; restauración de respaldo; tareas programadas atrasadas del hosting. No se probaron todos los atributos globales ni todas las combinaciones visualmente. El tema final usa la biblioteca de Medios para las fotos: el ZIP pequeño **requiere la base de datos y uploads migrados de esta instalación**, no es un sitio completo ni una instalación inicial del catálogo. Para migrar de hosting hace falta respaldo completo.
