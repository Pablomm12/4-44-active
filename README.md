# 4.44 Active

Tienda de ropa deportiva administrable con **WordPress + WooCommerce**. Repositorio de trabajo de **Pablo y Daniel**: fuentes del tema, guías, pruebas y paquetes de entrega.

[Guías](docs/README.md) · [Trabajar juntos](CONTRIBUTING.md) · [Publicar una versión](docs/DESPLIEGUE.md) · [Descargas](https://github.com/Pablomm12/4-44-active/releases) · [Pendientes](https://github.com/Pablomm12/4-44-active/issues)

## Por dónde empezar

| Soy… | Empiezo aquí |
| --- | --- |
| Daniel y voy a desarrollar | [Handoff de entrega](docs/HANDOFF-DUENA.md), [colaboración con Git](CONTRIBUTING.md) y [guía técnica](docs/GUIA-DESARROLLADORES.md) |
| La dueña y quiero editar la tienda | [Manual de mantenimiento](docs/GUIA-MANTENIMIENTO.md) |
| Voy a explicar cómo usarla | [Plan de capacitación](docs/PLAN-CAPACITACION.md) |
| Voy a instalar o actualizar el tema | [Despliegue y recuperación](docs/DESPLIEGUE.md) |
| Necesito reportar o resolver un problema | [Issues](https://github.com/Pablomm12/4-44-active/issues/new/choose) y [seguridad](SECURITY.md) |

## Estado de referencia

Versión **1.3.3**, instalada el **9 de diciembre de 2026** en Tienda 3. Tema **4.44 Active - Administrable**, carpeta `active444-editor`.

WooCommerce administra productos, precios, existencias, categorías y fotos. Desde **Mi tienda 4.44**, la dueña abre el editor visual de portada, edita logo, contacto y envío informativo y accede a ventas y análisis. Opera desde el WordPress alojado con su cuenta Gestor de tienda.

El despliegue se comprobó con la respuesta pública y los estilos de 1.3.3. El ensayo con la cuenta de la dueña y la grabación quedan en el [handoff](docs/HANDOFF-DUENA.md). Las pruebas locales de edición y CSV se registraron en la [validación 1.3.0](docs/VALIDACION-1.3.0.md).

## Trabajar en tu computador

Requisitos: **Git, Python 3.10+, Node 20+ y PHP 8.2+**. PHP se necesita para validar el tema, no para abrir la referencia visual. No hay paquetes npm o pip que instalar.

```sh
git clone https://github.com/Pablomm12/4-44-active.git
cd 4-44-active
python3 tools/preview_server.py
```

En Windows puedes usar `python` en lugar de `python3`. Abre **http://localhost:4444**. Detén el servidor con `Ctrl+C`.

La vista local sirve para revisar el diseño. **Su carrito y checkout se conectan al WordPress de Tienda 3**; no es una tienda aislada. Para probar cambios en PHP, permisos o el panel editorial necesitas WordPress de pruebas. No completar pagos reales desde la vista local.

```sh
python3 tools/check_project.py
python3 tools/build_wordpress.py
```

Si tienes Docker en lugar de PHP local, usa `python3 tools/check_project.py --docker-php`.

El primer comando comprueba fuentes, enlaces, datos e imágenes locales, sintaxis JS/PHP y las pruebas del adaptador. El segundo genera los ZIP en `dist/`. GitHub Actions ejecuta las mismas verificaciones y construye paquetes en cada pull request; no contacta la tienda.

## Qué contiene el repositorio

| Ruta | Uso |
| --- | --- |
| `web/` | Portada y comportamiento del navegador: HTML, CSS, JavaScript, medios y `productos.json` (referencia/importación inicial, no inventario actual) |
| `wordpress/` | PHP del tema, catálogo WooCommerce, panel editorial y migración |
| `tools/` | Vista previa, compilación, validación y empaquetado; `tools/catalogo/` es la extracción histórica |
| `datos/` | [Trazabilidad de la extracción inicial](datos/README.md) |
| `docs/` | Manuales, despliegue y contratos; `evidencias/` e `historico/` |
| `postman/collections/` | Pruebas de integración que el equipo ejecuta expresamente contra pruebas |
| `dist/` | Generado e ignorado por Git; se comparte mediante Releases o artifacts de Actions |

[HANDOFF-DANIEL.md](docs/historico/HANDOFF-DANIEL.md) y [BRIEF-REDISENO.md](docs/historico/BRIEF-REDISENO.md) son registros históricos; para el estado vigente usa esta página y `docs/README.md`.

## Cómo compartimos cambios

```mermaid
flowchart LR
  A[Issue: tarea o problema] --> B[Rama corta]
  B --> C[Pull request]
  C --> D[Validación automática y revisión]
  D --> E[Merge a main]
  E --> F[Versión y ZIP en Releases]
  F --> G[Prueba e instalación manual en WordPress]
```

**Compartir código:** rama y pull request. **Compartir un instalador:** enlace a una Release. **Compartir una guía:** enlace a su archivo en `docs/`. Evitar carpetas paralelas como «final2» o ZIP enviados por chat como fuente del trabajo.

GitHub contiene el código; **no respalda la base de datos, pedidos, ajustes ni uploads de la tienda**. No hay despliegue automático al hacer push.

## Uso del contenido

Este repositorio es público para colaboración del equipo. No se ha concedido una licencia de reutilización del código o de los activos de marca. Consulta [NOTICE.md](NOTICE.md) y los [avisos de terceros](wordpress/THIRD-PARTY-NOTICES.txt).
