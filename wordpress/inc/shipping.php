<?php
if (!defined('ABSPATH')) exit;

// The owner coordinates delivery separately. Do not create shipping rates or
// change other products: only skip shipping calculation for a 4.44-only cart.
add_filter('woocommerce_cart_needs_shipping', function ($needs) {
    if (!WC()->cart || WC()->cart->is_empty()) return $needs;
    foreach (WC()->cart->get_cart() as $item) {
        if (!active444_is_catalog_product(wc_get_product($item['product_id']))) return $needs;
    }
    return false;
}, 20);
