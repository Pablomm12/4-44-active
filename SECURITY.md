# Seguridad y datos privados

El repositorio, sus Issues, PR y archivos de Releases son públicos.

No subir contraseñas, tokens, credenciales de pasarela, `wp-config.php`, `.env`, exportaciones de base de datos, backups de WordPress ni información de clientes. Los archivos ignorados por Git siguen existiendo en tu computador; no adjuntarlos por error a un PR o Release.

Para una incidencia con datos sensibles o una vulnerabilidad, usar el reporte privado de seguridad de GitHub si está disponible en la pestaña Security, o el canal privado acordado con Pablo y Daniel. No abrir una Issue pública con el detalle de explotación o con datos de pedidos.

Si se publica un secreto, revocarlo o rotarlo primero con el responsable; borrarlo del último commit no lo elimina del historial. Avisar por el canal privado y coordinar la limpieza.

Los checks automáticos se ejecutan sin credenciales ni conexiones a la tienda. Las colecciones Postman y el preview sí pueden contactar Tienda 3 al ejecutarse manualmente. `tools/verify_gateway.py --create-test-order` pide confirmación, crea un pedido real pendiente y guarda la evidencia en un archivo nuevo: es una herramienta técnica optativa, no una prueba de CI ni una rutina de estilos.
