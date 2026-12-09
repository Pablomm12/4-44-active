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

// WooCommerce conserva en sesión los avisos de artículos retirados tras devolverlos en la Store API.
// Consumir solo los avisos de retirada incluidos en una respuesta válida del carrito.
add_filter('rest_post_dispatch', function ($response, $server, $request) {
    if ($response->get_status() >= 300 || !preg_match('~^/wc/store/v1/cart(?:/|$)~', $request->get_route())) {
        return $response;
    }
    $errors = $response->get_data()['errors'] ?? array();
    if (!$errors) return $response;

    // La Store API transforma los guiones y otras entidades antes de devolver el aviso.
    $normalize = function ($message) {
        return html_entity_decode(wp_strip_all_tags(wptexturize($message)), ENT_QUOTES | ENT_HTML5, 'UTF-8');
    };
    $template = __('%s has been removed from your cart because it can no longer be purchased. Please contact us if you need assistance.', 'woocommerce');
    $pattern = '~^' . str_replace(array('%s', '%1\$s'), '.+', preg_quote($normalize($template), '~')) . '$~u';
    $delivered = array();
    foreach ($errors as $error) {
        $message = $normalize($error['message']);
        if ($error['code'] === 'woocommerce_rest_cart_item_error' && preg_match($pattern, $message)) {
            $delivered[] = $message;
        }
    }
    if (!$delivered) return $response;

    $notices = wc_get_notices();
    $pending = array_filter($notices['error'] ?? array(), function ($notice) use ($delivered, $normalize) {
        return !in_array($normalize($notice['notice']), $delivered, true);
    });
    if (count($pending) !== count($notices['error'] ?? array())) {
        $notices['error'] = array_values($pending);
        wc_set_notices($notices);
    }
    return $response;
}, 10, 3);

add_action('wp_enqueue_scripts', function () {
    $base = get_template_directory_uri() . '/assets/';
    foreach (array('preview', 'preview-ui', 'commerce') as $name) {
        wp_enqueue_style('active444-' . $name, $base . 'css/' . $name . '.css', array(), ACTIVE444_VERSION);
    }
    if (!active444_is_storefront()) return;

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
        'commerce/municipios',
        'commerce/ciudad',
        'commerce/shipping',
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
