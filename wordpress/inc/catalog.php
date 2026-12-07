<?php
// Adaptador de WooCommerce al formato de catálogo que consume el frontend.
// Contrato: docs/CATALOG-CONTRACT.md. Prueba: tools/test_catalog.php.
if (!defined('ABSPATH')) exit;

// La casilla «Mostrar en 4.44 Active» manda; sin ella, cuentan los productos importados.
function active444_is_catalog_product($product) {
    $setting = $product->get_meta('_active444_catalog');
    return $setting === 'yes' || ($setting !== 'no' && $product->get_meta('_active444_source'));
}

// Una prenda 4.44 agotada bloquea todas sus variaciones, incluso con inventario propio.
function active444_variation_is_purchasable($purchasable, $variation) {
    if (!$purchasable) return false;
    $parent = wc_get_product($variation->get_parent_id());
    return !$parent || $parent->is_in_stock() || !active444_is_catalog_product($parent);
}
add_filter('woocommerce_variation_is_purchasable', 'active444_variation_is_purchasable', 10, 2);

function active444_catalog() {
    if (!function_exists('wc_get_products')) return array();
    $legacy = array_column(active444_source(), null, 'id');
    $items = array();
    $products = wc_get_products(array('status'=>'publish', 'type'=>array('simple','variable'), 'limit'=>-1));

    foreach ($products as $product) {
        // Excluir protegidos con contraseña, ocultos del catálogo y ajenos a 4.44.
        if (get_post_field('post_password', $product->get_id()) !== ''
            || !active444_is_catalog_product($product)
            || $product->get_catalog_visibility() === 'hidden'
            || $product->get_catalog_visibility() === 'search') continue;
        if (get_option('woocommerce_hide_out_of_stock_items') === 'yes' && !$product->is_in_stock()) continue;

        // Fotos: Medios de WordPress, con las del tema como respaldo si no se han migrado.
        $old = $legacy[$product->get_meta('_active444_source')] ?? array();
        $fallback = !$product->get_meta('_active444_media_migrated');
        $urls = array();
        foreach (array_merge(array($product->get_image_id()), $product->get_gallery_image_ids()) as $image_id) {
            $url = $image_id ? wp_get_attachment_image_url($image_id, 'full') : false;
            if ($url) $urls[] = $url;
        }
        if ($fallback) foreach (($old['galeriaImagenes'] ?? array()) as $path) $urls[] = get_template_directory_uri().'/assets/'.$path;
        $urls = array_values(array_unique($urls));
        if (!$urls) $urls[] = wc_placeholder_img_src('woocommerce_single');

        // Opciones elegibles (talla, color) con sus nombres visibles.
        $options = array(); $attribute_map = array();
        if ($product->is_type('variable')) foreach ($product->get_attributes() as $attribute) {
            if (!$attribute->get_variation()) continue;
            $key = sanitize_title($attribute->get_name());
            $label = wc_attribute_label($attribute->get_name());
            $values = array();
            foreach ($attribute->get_options() as $value) {
                $term = $attribute->is_taxonomy() ? get_term($value, $attribute->get_name()) : null;
                if ($term && is_wp_error($term)) continue;
                $values[$term ? $term->slug : (string)$value] = $term ? $term->name : (string)$value;
            }
            $attribute_map[$key] = array('label'=>$label,'values'=>$values);
            $options[$label] = array_values($values);
        }

        // Variantes. Un producto simple cuenta como su única variante.
        $variants = array(); $discount = 0;
        $children = $product->is_type('variable') ? array_map('wc_get_product', $product->get_children()) : array($product);
        foreach ($children as $child) {
            if (!$child || $child->get_status() !== 'publish' || $child->get_price() === '') continue;
            if (get_option('woocommerce_hide_out_of_stock_items') === 'yes' && !$child->is_in_stock()) continue;

            // Una variación «cualquier valor» se expande a cada combinación concreta.
            $selections = array(array());
            $attributes = $child->is_type('variation') ? $child->get_attributes() : array();
            foreach ($attribute_map as $key=>$definition) {
                $value = $attributes[$key] ?? '';
                $values = $value === '' ? array_values($definition['values']) : array($definition['values'][$value] ?? $value);
                $expanded = array();
                foreach ($selections as $selection) foreach ($values as $label) $expanded[] = array_merge($selection, array($definition['label']=>$label));
                $selections = $expanded;
            }

            $photo = $child->get_image_id('edit') ? wp_get_attachment_image_url($child->get_image_id('edit'), 'full') : false;
            if (!$photo && $fallback) foreach (($old['variantes'] ?? array()) as $original) {
                if ($child->get_sku() === '444-'.$original['id'] && !empty($original['imagenes'][0])) $photo = get_template_directory_uri().'/assets/'.$original['imagenes'][0];
            }
            if ($photo) $urls[] = $photo;

            // 99 representa existencias sin límite definido.
            $stock = !$child->is_purchasable() || !$child->is_in_stock() ? 0 : ($child->backorders_allowed() ? 99 : ($child->get_stock_quantity() ?? 99));
            foreach ($selections as $selection) $variants[] = array(
                'id'=>(string)$child->get_id(),
                'wooId'=>$child->get_id(),
                'seleccion'=>$selection,
                'precio'=>(float)wc_get_price_to_display($child),
                'stock'=>max(0,(int)$stock),
                'imagenes'=>array($photo ?: $urls[0]));

            $regular = (float)$child->get_regular_price();
            if ($regular > 0 && $child->is_on_sale()) $discount = max($discount, 100 * ($regular-(float)$child->get_price())/$regular);
        }

        $categories = wp_get_post_terms($product->get_id(), 'product_cat', array('fields'=>'names'));
        if (is_wp_error($categories)) $categories = array();
        $urls = array_values(array_unique($urls));
        $date = $product->get_date_created();
        $items[] = array(
            'id'=>(string)$product->get_id(),
            'wooId'=>$product->get_id(),
            'nombre'=>$product->get_name(),
            'slug'=>$product->get_slug(),
            'categoria'=>$categories[0] ?? 'Colección',
            'categorias'=>$categories,
            'precio'=>(float)wc_get_price_to_display($product),
            'descripcion'=>wp_strip_all_tags($product->get_short_description() ?: $product->get_description()),
            'imagenPrincipal'=>$urls[0],
            'galeriaImagenes'=>$urls,
            'imagenes'=>array_map(function($url){return array('archivo'=>$url);},$urls),
            'colores'=>array_map(function($name){return array('nombre'=>$name);},$options['Color'] ?? $options['color'] ?? array()),
            'opcionesVariantes'=>$options,
            'variantes'=>$variants,
            'fechaCreacion'=>$date ? $date->getTimestamp() : 0,
            'orden'=>$product->get_menu_order(),
            'destacado'=>$product->get_featured(),
            'descuento'=>$discount);
    }
    return $items;
}

// Casilla en Datos del producto → Inventario.
add_action('woocommerce_product_options_inventory_product_data', function() {
    global $product_object;
    woocommerce_wp_checkbox(array(
        'id'=>'_active444_catalog',
        'label'=>'Mostrar en 4.44 Active',
        'value'=>$product_object && active444_is_catalog_product($product_object) ? 'yes' : 'no',
        'description'=>'Publica esta prenda en la colección. Completa fotos, precios y existencias antes de publicar.'));
});
add_action('woocommerce_admin_process_product_object', function($product) {
    $product->update_meta_data('_active444_catalog', isset($_POST['_active444_catalog']) ? 'yes' : 'no');
});
