# Versiones, instalación y recuperación

El repositorio y Actions no tienen credenciales de WordPress. Un push no publica la tienda. El despliegue lo realiza el equipo desde una Release revisada y sobre el entorno acordado.

## Qué paquete usar

| Paquete en `dist/` | Cuándo usarlo | Qué necesita |
| --- | --- | --- |
| `active444-<versión>.zip` | Instalación completa del tema base | Incluye fotos y video históricos; supera el límite de 2 MB observado |
| `active444-editor-<versión>.zip` | Tema administrable, después de migrar fotos a Medios | Base de datos y uploads de WordPress ya migrados; incluye video; carpeta `active444-editor` |
| `active444-pruebas-<versión>-installer.zip` | Instalar por separado para preparar una migración con límite de 2 MB | Cargar después las partes de medios y completar migración; carpeta `active444-pruebas` |
| `active444-installer.zip` | Instalador técnico de la carpeta base | No incluye fotos/video; no usar para reemplazar una carpeta con medios |
| `entrega-daniel-444active.zip` | Entrega de fuentes y documentación fuera de GitHub | No contiene instalación de WordPress, base de datos ni credenciales |

El tema de referencia de Tienda 3 es **4.44 Active - Administrable 1.1.0**, carpeta `active444-editor`. El ZIP pequeño cabe en 2 MB con los medios actuales; el build falla si crece por encima del límite. Cambiar la carpeta del tema puede afectar ajustes propios de WordPress: conservar la misma carpeta en actualizaciones normales y usar otra solo como prueba deliberada.

**No reemplazar un tema que conserva archivos de producto dentro de sus assets con un ZIP que los excluya.** Primero confirmar la migración a Medios y conservar una copia recuperable. Para un traslado de hosting se requiere respaldo completo de base de datos y `wp-content`; ningún ZIP de este proyecto sustituye ese respaldo.

## Crear una versión

1. Integrar los PR de la entrega en `main`, con CI verde y revisión de la otra persona.
2. Revisar el alcance y los pendientes; actualizar `CHANGELOG.md`, manuales y evidencia cuando corresponda.
3. Si cambia la versión del tema, actualizar `VERSION` en `tools/build_wordpress.py` y `ACTIVE444_VERSION` en `wordpress/functions.php`. No reutilizar una etiqueta ya publicada.
4. Desde una copia limpia de `main`, ejecutar:

```sh
python3 tools/check_project.py
python3 tools/build_wordpress.py
```

5. Probar el ZIP correcto en WordPress de pruebas: catálogo, fotos, variaciones, portada, móvil y carrito. Registrar resultados y limitaciones; no confundir los resultados locales con la instalación real.
6. Crear una Release en GitHub: **Releases → Draft a new release**, etiqueta `vX.Y.Z` sobre el commit revisado, título y notas. Adjuntar ZIP completo, ZIP administrable y sus SHA-256. Alternativamente usar `gh release create` con esos archivos. El tag no activa nada en WordPress.
7. Compartir el enlace de la Release, no un ZIP sin versión. Los artifacts de Actions son temporales y sirven para revisar PR; Releases conserva entregas estables.

## Instalar en WordPress

1. Confirmar entorno y respaldo reciente recuperable. Tienda 3 se usa para desarrollo; volver a confirmar antes de intervenir otra instalación.
2. Descargar la Release y elegir el paquete según la tabla. En WordPress: **Apariencia → Temas → Añadir tema → Subir tema**.
3. Si WordPress pide reemplazar, leer el nombre, versión y carpeta antes de continuar. No activar un instalador sin los medios necesarios.
4. Para la primera migración, completar partes de `dist/asset-parts` en **Apariencia → Preparar 4.44 Active** y ejecutar **Apariencia → Migrar fotos 4.44**. No reimportar los productos existentes.
5. Comprobar como visitante: 19 prendas/112 variantes para la referencia inicial; si ya creció el catálogo, usar el inventario acordado para esa entrega. Revisar principal, galería, color/talla, precio y stock; guardar un texto editorial y restaurarlo; añadir/quitar del carrito sin pagar.
6. Comprobar versión activa y purgar caché si el hosting la usa. Registrar fecha, commit/tag, entorno, persona y resultado en la Issue/PR de despliegue, sin credenciales ni datos de clientes.

## Volver atrás

Conservar tema y respaldo previos. Si falla el código, recuperar los archivos anteriores o activar el tema anterior desde **Apariencia → Temas**. Conservar uploads y la base de datos: restaurar una base antigua completa sobre una tienda con ventas puede perder pedidos recientes. Si también cambió el contenido o se ejecutó una migración, acordar la recuperación de esos datos antes de restaurar.

La 1.0.3 usa el catálogo histórico y no muestra automáticamente prendas nuevas creadas después de la migración. Sirve como recuperación temporal del código; comprobar su catálogo si se vuelve a activar.

La restauración con UpdraftPlus y los respaldos externos todavía requieren un ensayo documentado. Ante un fallo que impida acceder al administrador se necesita el responsable del hosting; mantener su contacto en el canal privado del equipo.


## Activar la edición de portada de 1.3.0

Con el tema instalado en el entorno de pruebas y un respaldo de base de datos y archivos, entra como administrador a **Mi tienda 4.44 → Preparar editor de portada**. La acción crea **Inicio · 4.44 Active** con los textos actuales, IDs de video y póster, y una revisión inicial. Conserva los valores anteriores en la opción del tema y no cambia la página de inicio de Ajustes → Lectura. Al volver al menú aparece **Editar portada**. Si repites la preparación, se abre la misma página.

Con una cuenta Gestor de tienda, prueba vista previa, guardado, revisión, medios, orden y visibilidad. Después abre **Ventas y análisis**, elige fechas y descarga un CSV de datos de prueba. Para retirar el tema nuevo basta reactivar el anterior o restaurar sus archivos. La página creada y sus revisiones quedan en WordPress para retomar la edición después. Al volver a un tema anterior, la portada usa los valores anteriores del formulario.

El ZIP administrable de 1.3.0 requiere las fotos de catálogo ya migradas a Medios, como el de 1.1.0.
