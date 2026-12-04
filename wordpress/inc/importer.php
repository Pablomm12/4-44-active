<?php
// Importación del catálogo histórico a WooCommerce, un producto por petición.
if (!defined('ABSPATH')) exit;

function active444_import_parent($source) {
    $product = new WC_Product_Variable();
    $product->set_name($source['nombre']);
    $product->set_slug('444-' . $source['slug']);
    $product->set_sku('444-' . $source['id']);
    $product->set_status('publish');
    $product->set_description($source['descripcion']);
    $product->set_virtual(false);
    $product->update_meta_data('_active444_source', $source['id']);
    // Se quita al terminar las variantes; si la importación se corta, el reintento la completa.
    $product->update_meta_data('_active444_import_pending', 'yes');

    $attributes = array();
    foreach ($source['opcionesVariantes'] as $name => $values) {
        $attribute = new WC_Product_Attribute();
        $attribute->set_name($name);
        $attribute->set_options($values);
        $attribute->set_visible(true);
        $attribute->set_variation(true);
        $attributes[] = $attribute;
    }
    $product->set_attributes($attributes);

    $term = term_exists($source['categoria'], 'product_cat');
    if (!$term) $term = wp_insert_term($source['categoria'], 'product_cat');
    if (!is_wp_error($term)) $product->set_category_ids(array((int) $term['term_id']));
    $product->save();
    return $product;
}

function active444_import_image($product, $source) {
    require_once ABSPATH . 'wp-admin/includes/image.php';
    $path = get_template_directory() . '/assets/' . $source['imagenPrincipal'];
    $upload = wp_upload_bits('444-' . $source['slug'] . '.jpeg', null, file_get_contents($path));
    if ($upload['error']) return;

    $attachment = wp_insert_attachment(
        array('post_mime_type' => 'image/jpeg', 'post_title' => $source['nombre'], 'post_status' => 'inherit'),
        $upload['file'],
        $product->get_id()
    );
    if (is_wp_error($attachment)) return;

    wp_update_attachment_metadata($attachment, wp_generate_attachment_metadata($attachment, $upload['file']));
    $product->set_image_id($attachment);
    $product->save();
}

// Las variantes que ya existen se conservan tal como están. El stock histórico solo se usa
// en la primera importación; una variante borrada y recreada después queda en 0.
function active444_import_variations($product, $source) {
    $first_import = $product->get_meta('_active444_import_pending') === 'yes';
    foreach ($source['variantes'] as $original) {
        if (wc_get_product_id_by_sku('444-' . $original['id'])) continue;
        $variation = new WC_Product_Variation();
        $variation->set_parent_id($product->get_id());
        $variation->set_sku('444-' . $original['id']);
        $variation->set_status('publish');
        $variation->set_regular_price((string) $original['precio']);
        $variation->set_manage_stock(true);
        $variation->set_stock_quantity($first_import ? max(0, (int) $original['stock']) : 0);
        $variation->set_backorders('no');

        $attributes = array();
        foreach ($original['seleccion'] as $key => $value) $attributes[sanitize_title($key)] = $value;
        $variation->set_attributes($attributes);
        $variation->save();
    }
    if ($first_import) {
        $product->delete_meta_data('_active444_import_pending');
        $product->save_meta_data();
    }
}

add_action('wp_ajax_active444_import', function () {
    if (!current_user_can('manage_options')) wp_send_json_error(array('message' => 'Sin permiso'), 403);
    check_ajax_referer('active444-import', 'nonce');
    if (!class_exists('WC_Product_Variable')) wp_send_json_error(array('message' => 'WooCommerce no disponible'), 503);

    $items = active444_source();
    $index = isset($_POST['index']) ? absint($_POST['index']) : 999;
    if (!isset($items[$index])) wp_send_json_error(array('message' => 'Producto inválido'), 400);
    $source = $items[$index];

    try {
        $existing = wc_get_product_id_by_sku('444-' . $source['id']);
        $product = $existing ? wc_get_product($existing) : active444_import_parent($source);
        if (!$product->get_image_id()) active444_import_image($product, $source);
        active444_import_variations($product, $source);
        WC_Product_Variable::sync($product->get_id());
        wc_delete_product_transients($product->get_id());
        wp_send_json_success(array(
            'id' => $product->get_id(),
            'name' => $source['nombre'],
            'variants' => count($source['variantes']),
        ));
    } catch (Throwable $error) {
        wp_send_json_error(array('message' => $error->getMessage()), 500);
    }
});
