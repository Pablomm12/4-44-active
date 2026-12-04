# Datos de la extracción

Captura del [catálogo original](https://catalogo.treinta.co/444active-dde8a2) del 3 de diciembre de 2026: 19 prendas, 127 imágenes y 6 categorías, con precios en COP. Es historia: los precios y existencias vigentes están en WooCommerce.

| Archivo | Contenido |
| --- | --- |
| `categorias.json` | Categorías originales y sus productos. |
| `colores.json` | Colores tomados de los atributos de las variantes. «Verte» se conserva como estaba publicado y falta confirmarlo. |
| `imagenes-manifiesto.json` | URL de origen, tamaño y SHA-256 de cada imagen. |
| `fuente/`, `originales-heic/` | Fichas consultadas y fotos originales. Solo locales; Git las ignora. |

La referencia que usa el build es `../web/productos.json`, con fotos en `../web/imagenes/`. El extractor está en `../tools/catalogo/`.
