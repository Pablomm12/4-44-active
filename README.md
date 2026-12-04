# 4.44 Active

Tienda de ropa deportiva administrable con **WordPress + WooCommerce**. Repositorio de trabajo de **Pablo y Daniel**: fuentes del tema, guías, pruebas y paquetes de entrega.

[Guías](docs/README.md) · [Trabajar juntos](CONTRIBUTING.md) · [Publicar una versión](docs/DESPLIEGUE.md) · [Descargas](https://github.com/Pablomm12/4-44-active/releases) · [Pendientes](https://github.com/Pablomm12/4-44-active/issues)

## Por dónde empezar

| Soy… | Empiezo aquí |
| --- | --- |
| Daniel y voy a desarrollar | [Colaboración con Git](CONTRIBUTING.md) y [guía técnica](docs/GUIA-DESARROLLADORES.md) |
| La dueña y quiero editar la tienda | [Manual de mantenimiento](docs/GUIA-MANTENIMIENTO.md) |
| Voy a explicar cómo usarla | [Plan de capacitación](docs/PLAN-CAPACITACION.md) |
| Voy a instalar o actualizar el tema | [Despliegue y recuperación](docs/DESPLIEGUE.md) |
| Necesito reportar o resolver un problema | [Issues](https://github.com/Pablomm12/4-44-active/issues/new/choose) y [seguridad](SECURITY.md) |

## Estado de referencia

Versión **1.1.0**, validada el **4 de diciembre de 2026** en Tienda 3 de desarrollo. Tema instalado: **4.44 Active - Administrable**, carpeta `active444-editor`. Las 19 prendas y 112 variantes originales se conservan; las fotos se migraron a la biblioteca de WordPress.

WooCommerce es la fuente de productos, precios, existencias, categorías y fotos. **Mi tienda 4.44** controla portada y contacto. La dueña no edita código ni JSON.

La validación registrada incluye 9 pruebas PHP y 27 aserciones de API/carrito. Falta ensayar con la cuenta Gestor de tienda y la propietaria, completar pagos sandbox/webhooks, acordar envíos y comprobar restauración de respaldos. [Evidencia y límites](docs/VALIDACION-1.1.0.md).

## Trabajar en tu computador

Requisitos: **Git, Python 3.10+, Node 20+ y PHP 8.2+**. PHP se necesita para validar el tema, no para abrir la referencia visual. No hay paquetes npm o pip que instalar.

```sh
git clone https://github.com/Pablomm12/4-44-active.git
cd 4-44-active
python3 preview_server.py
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
| `index.html`, `preview*.css/js`, `commerce.css/js` | Fuentes de la portada y del comportamiento del navegador |
| `wordpress/` | PHP del tema, catálogo WooCommerce, panel editorial y migración |
| `tools/` | Compilación, validación, empaquetado y herramientas técnicas |
| `docs/` | Manuales, despliegue, capacitación, contratos y evidencia |
| `postman/collections/` | Pruebas de integración que el equipo ejecuta expresamente contra pruebas |
| `imagenes/`, `videos/`, `marca/` | Medios de la referencia visual y de la instalación inicial |
| `productos.json` y otros JSON de catálogo | Captura histórica para referencia/importación inicial; no inventario actual |
| `extraer_catalogo.py`, `organizar_*.py` | Herramientas históricas de extracción; no son parte de la operación diaria |
| `dist/` | Generado e ignorado por Git; se comparte mediante Releases o artifacts de Actions |

Los archivos originales recibidos de Daniel conservan sus rutas para no romper el build. [HANDOFF-DANIEL.md](HANDOFF-DANIEL.md), [BRIEF-REDISENO.md](BRIEF-REDISENO.md) y [LEEME.txt](LEEME.txt) son registros históricos; para el estado vigente usa esta página y `docs/README.md`.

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
