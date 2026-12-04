<?php
/** wp eval-file tools/migrate_media.php */
if (!defined('WP_CLI') || !WP_CLI) exit('Use WP-CLI.');
if (!function_exists('active444_source')) WP_CLI::error('Activa el tema 4.44 primero.');
if (!function_exists('active444_migrate_product_media')) WP_CLI::error('El tema activo debe incluir el módulo de migración de 1.1.0.');
foreach(active444_source() as $source) {
    try {active444_migrate_product_media($source); WP_CLI::log('Medios listos: '.$source['nombre']);}
    catch(Throwable $error) {WP_CLI::error($error->getMessage());}
}
WP_CLI::success('Migración terminada. No se cambiaron precios, stock ni SKU.');
