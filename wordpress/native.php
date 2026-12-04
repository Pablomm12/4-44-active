<?php if (!defined('ABSPATH')) exit; ?>
<!doctype html><html <?php language_attributes(); ?>>
<head>
<meta charset="<?php bloginfo('charset'); ?>">
<meta name="viewport" content="width=device-width,initial-scale=1">
<?php wp_head(); ?>
</head>
<body <?php body_class(); ?>><?php wp_body_open(); ?>
<header class="header">
    <a class="brand" href="<?php echo esc_url(home_url('/')); ?>"><img width="52" height="52" src="<?php echo esc_url(active444_owner_media('logo','marca/logo-4-44-active-instagram.jpg')); ?>" alt=""><span>4.44 ACTIVE<small><?php active444_owner_text('tagline'); ?></small></span></a>
    <a href="<?php echo esc_url(home_url('/#coleccion')); ?>">Volver a la colección ↗</a>
</header>
<main class="native-content" style="max-width:1100px;margin:60px auto;padding:0 25px;min-height:65vh">
<?php
// Páginas propias de WooCommerce y de WordPress.
if (function_exists('is_woocommerce') && is_woocommerce()) {
    woocommerce_content();
} else {
    while (have_posts()) {
        the_post();
        the_title('<h1>','</h1>');
        the_content();
    }
}
?>
</main>
<?php
// Only the server-confirmed order state can release a completed payment attempt.
if (function_exists('is_order_received_page') && is_order_received_page()) {
    $id=absint(get_query_var('order-received'));
    $key=isset($_GET['key'])?wc_clean(wp_unslash($_GET['key'])):'';
    $order=$id?wc_get_order($id):null;
    if ($order && hash_equals($order->get_order_key(),$key) && in_array($order->get_status(),array('processing','completed','cancelled','failed','refunded'),true)) {
        // Misma clave que usa web/js/commerce/api.js. No libera el intento de otro pedido.
        echo '<script>try{var k="active444-payment-v1",p=JSON.parse(localStorage.getItem(k));'
            .'if(p&&(!p.orderId||p.orderId=='.(int)$id.'))localStorage.removeItem(k);}catch(e){}</script>';
    }
}
wp_footer(); ?></body></html>
