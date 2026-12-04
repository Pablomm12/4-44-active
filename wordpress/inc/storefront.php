<?php
// Datos y archivos que la tienda entrega al navegador.
if (!defined('ABSPATH')) exit;

add_action('wp_ajax_active444_catalog', 'active444_public_catalog');
add_action('wp_ajax_nopriv_active444_catalog', 'active444_public_catalog');
function active444_public_catalog() {
    nocache_headers();
    if (!function_exists('WC')) wp_send_json_error('WooCommerce no disponible', 503);
    wp_send_json(active444_catalog());
}

function active444_config() {
    // Sin WooCommerce la portada debe seguir cargando, con la colección marcada como no disponible.
    $available = function_exists('WC');
    return array(
        'apiBase' => rest_url('wc/store/v1/'),
        'home' => home_url('/'),
        'available' => $available,
        'states' => $available ? WC()->countries->get_states('CO') : array(),
    );
}

add_action('wp_ajax_active444_config', 'active444_public_config');
add_action('wp_ajax_nopriv_active444_config', 'active444_public_config');
function active444_public_config() {
    nocache_headers();
    wp_send_json(active444_config());
}

add_action('wp_enqueue_scripts', function () {
    $base = get_template_directory_uri() . '/assets/';
    foreach (array('preview', 'preview-ui', 'commerce') as $name) {
        wp_enqueue_style('active444-' . $name, $base . 'css/' . $name . '.css', array(), ACTIVE444_VERSION);
    }
    if (!is_front_page() && !is_home()) return;

    // El orden importa: cada script depende del anterior. Debe coincidir con web/index.html.
    $scripts = array(
        'core/utils',
        'store/hero',
        'store/catalog-data',
        'store/product-detail',
        'store/catalog',
        'store/navigation',
        'commerce/api',
        'commerce/cart',
        'commerce/checkout',
    );
    $previous = array();
    foreach ($scripts as $script) {
        $handle = 'active444-' . str_replace('/', '-', $script);
        wp_enqueue_script($handle, $base . 'js/' . $script . '.js', $previous, ACTIVE444_VERSION, true);
        $previous = array($handle);
    }

    $flags = JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT;
    wp_add_inline_script(
        'active444-core-utils',
        'window.ACTIVE444=' . wp_json_encode(active444_config(), $flags) . ';'
            . 'window.ACTIVE444_PRODUCTS=' . wp_json_encode(active444_catalog(), $flags) . ';',
        'before'
    );
});
