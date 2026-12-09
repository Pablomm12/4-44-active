<?php
/**
 * Cargador del tema 4.44 Active. Cada responsabilidad vive en inc/.
 */
if (!defined('ABSPATH')) exit;

// Versión de los CSS y JS. Cambiar junto con VERSION en tools/build_wordpress.py.
define('ACTIVE444_VERSION', '1.3.11');

add_action('after_setup_theme', function () {
    add_theme_support('title-tag');
    add_theme_support('post-thumbnails');
    add_theme_support('woocommerce');
});

// Catálogo histórico incluido en el tema; se usa para importar y migrar.
function active444_source() {
    return json_decode(file_get_contents(get_template_directory() . '/assets/productos.json'), true) ?: array();
}

require_once __DIR__ . '/inc/catalog.php';
require_once __DIR__ . '/inc/owner.php';
require_once __DIR__ . '/inc/home-editor.php';
require_once __DIR__ . '/inc/media-migration.php';
require_once __DIR__ . '/inc/storefront.php';
require_once __DIR__ . '/inc/shipping.php';
require_once __DIR__ . '/inc/setup-page.php';
require_once __DIR__ . '/inc/importer.php';
require_once __DIR__ . '/inc/asset-uploader.php';
