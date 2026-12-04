# 4.44 Active — instrucciones del repositorio

Lee `README.md`, `CONTRIBUTING.md`, `docs/README.md` y el contrato correspondiente antes de cambiar el proyecto.

- Editar fuentes en `web/` y `wordpress/`; `dist/` es generado, nunca fuente de verdad.
- Mantener el diseño sencillo y la autonomía de la dueña. Productos en WooCommerce; contenido editorial en Mi tienda 4.44. No volver a exigir doble edición JSON + WordPress.
- `web/productos.json` es una referencia/importación histórica. No usarlo como inventario actual ni sobrescribir precios/stock de productos existentes al migrar medios.
- No cambiar la pasarela, sus credenciales o la política de envío sin una tarea expresa.
- La vista previa se abre con `python3 tools/preview_server.py`.
- Ejecutar `python3 tools/check_project.py` y, para cambios del tema, `python3 tools/build_wordpress.py`. El check usa PHP y Node; no contacta la tienda.
- El preview y Postman pueden operar contra WooCommerce real. Solo ejecutar esas pruebas en el entorno autorizado; nunca iniciar pagos como validación rutinaria.
- No hacer despliegues por el hecho de modificar código o preparar un PR. Documentar versión, respaldo, resultado y limitaciones cuando se autorice un despliegue.
- Conservar documentación en español. Actualizar manual y guiones cuando cambie una ruta o flujo de edición.
- No publicar secretos, backups ni datos de clientes. Mantener avisos de terceros.
- Crear ramas cortas y PR revisables; no forzar push a main.
