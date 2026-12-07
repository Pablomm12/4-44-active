<?php
if (!defined('ABSPATH')) exit;

function active444_home_schema() {
    static $schema;
    if ($schema === null) {
        $schema = json_decode(file_get_contents(__DIR__ . '/../editor/schema.json'), true);
    }
    return $schema;
}

function active444_home_attributes($section) {
    $attributes = array();
    $fields = active444_owner_fields();
    foreach (active444_home_schema()[$section]['fields'] as $key) {
        $type = in_array($fields[$key][2], array('video', 'image'), true) ? 'integer' : 'string';
        $attributes[$key] = array('type' => $type, 'default' => $fields[$key][1]);
    }
    if ($section === 'coleccion') {
        $attributes['featuredIds'] = array('type' => 'array', 'items' => array('type' => 'integer'), 'default' => array());
    }
    if ($section === 'marca') {
        $attributes['hidden'] = array('type' => 'boolean', 'default' => false);
    }
    $attributes['lock'] = array('type' => 'object', 'default' => array('move' => true, 'remove' => true));
    return $attributes;
}

function active444_home_seed_blocks() {
    $blocks = array();
    foreach (active444_home_schema() as $section => $schema) {
        $attrs = array();
        foreach ($schema['fields'] as $key) {
            $value = active444_owner_value($key);
            if ($key === 'hero_title' && $value === 'Encuentra tu ritmo.') $value = "Encuentra\ntu ritmo.";
            $attrs[$key] = in_array($key, array('video', 'poster'), true) ? absint($value) : (string) $value;
        }
        $attrs['lock'] = array('move' => true, 'remove' => true);
        $blocks[$section] = array(
            'blockName' => 'active444/' . $section,
            'attrs' => $attrs,
            'innerBlocks' => array(),
            'innerHTML' => '',
            'innerContent' => array(),
        );
    }
    return $blocks;
}

function active444_home_page() {
    $id = absint(get_option('active444_home_page_id'));
    $page = $id ? get_post($id) : null;
    if (!$page || $page->post_type !== 'page' || $page->post_status !== 'publish' || $page->post_password !== '') return null;
    return $page;
}

function active444_is_home_preview() {
    $page = active444_home_page();
    return $page && is_preview() && is_page($page->ID) && current_user_can('edit_post', $page->ID);
}

function active444_is_storefront() {
    return is_front_page() || is_home() || active444_is_home_preview();
}

add_action('template_redirect', function () {
    $page = active444_home_page();
    if ($page && is_page($page->ID) && !is_front_page() && !active444_is_home_preview()) {
        wp_safe_redirect(home_url('/'));
        exit;
    }
});

function active444_home_blocks() {
    static $blocks;
    if ($blocks !== null) return $blocks;
    $blocks = active444_home_seed_blocks();
    $page = active444_home_page();
    if (!$page) return $blocks;
    // WordPress filters the queried post with the authenticated user's autosave.
    if (active444_is_home_preview()) $page = get_post();
    foreach (parse_blocks($page->post_content) as $block) {
        $section = substr($block['blockName'] ?? '', strlen('active444/'));
        if (!isset($blocks[$section]) || $block['blockName'] !== 'active444/' . $section) continue;
        // Render each storefront section once, even when legacy or invalid content is present.
        if (isset($blocks[$section]['saved'])) continue;
        $block['saved'] = true;
        if ($section !== 'marca') {
            $block['innerBlocks'] = array();
            $block['innerContent'] = array();
        } else {
            // Allow only the brand's paragraph/image additions to render on the storefront.
            $children = array_values(array_filter($block['innerBlocks'], function ($child) {
                return in_array($child['blockName'], array('core/paragraph', 'core/image'), true);
            }));
            $block['innerBlocks'] = $children;
            $block['innerContent'] = array_fill(0, count($children), null);
        }
        $blocks[$section] = $block;
    }
    return $blocks;
}

function active444_home_media($id, $key) {
    $id = absint($id);
    $mime = $id && get_post_type($id) === 'attachment' ? (string) get_post_mime_type($id) : '';
    $allowed = $key === 'video' ? $mime === 'video/mp4' : strpos($mime, 'image/') === 0;
    $fallback = $key === 'video' ? 'videos/hero/ai_generated_hero.mp4' : 'videos/hero/poster.jpg';
    return ($allowed ? wp_get_attachment_url($id) : false) ?: get_template_directory_uri() . '/assets/' . $fallback;
}

function active444_home_text($attrs, $key) {
    $value = $attrs[$key] ?? active444_owner_fields()[$key][1];
    $value = is_string($value) ? $value : '';
    echo $key === 'hero_title' ? nl2br(esc_html($value)) : esc_html($value);
}

function active444_featured_ids($attrs) {
    $ids = $attrs['featuredIds'] ?? array();
    return is_array($ids) ? array_values(array_unique(array_map('absint', $ids))) : array();
}

function active444_render_home_section($section, $attrs, $content) {
    if (!active444_is_storefront() || ($section === 'marca' && !empty($attrs['hidden']))) return '';
    ob_start();
    require __DIR__ . '/../parts/' . $section . '.php';
    return ob_get_clean();
}

add_action('init', function () {
    foreach (active444_home_schema() as $section => $schema) {
        register_block_type('active444/' . $section, array(
            'api_version' => 3,
            'title' => $schema['title'],
            'attributes' => active444_home_attributes($section),
            'supports' => array('html' => false, 'multiple' => false, 'inserter' => false),
            'render_callback' => function ($attrs, $content) use ($section) {
                return active444_render_home_section($section, $attrs, $content);
            },
        ));
    }
});

function active444_home_setup() {
    $page = active444_home_page();
    if ($page) return $page->ID;
    // Reuse only a page created by this migration, never an existing page titled Inicio.
    $existing = get_posts(array(
        'post_type' => 'page', 'post_status' => 'publish', 'numberposts' => 1,
        'meta_key' => '_active444_home_page', 'meta_value' => '1', 'fields' => 'ids',
        'has_password' => false, 'suppress_filters' => false,
    ));
    $id = $existing ? $existing[0] : wp_insert_post(array(
        'post_type' => 'page',
        'post_title' => 'Inicio · 4.44 Active',
        'post_name' => 'inicio-444-active',
        'post_status' => 'publish',
        'post_content' => wp_slash(serialize_blocks(array_values(active444_home_seed_blocks()))),
        'meta_input' => array('_active444_home_page' => '1'),
    ), true);
    if (!is_wp_error($id) && $id) {
        if (!$existing) wp_save_post_revision($id);
        update_option('active444_home_page_id', $id);
    }
    return $id;
}

add_action('admin_post_active444_prepare_home', function () {
    if (!current_user_can('manage_options') || !current_user_can('publish_pages')) wp_die('Sin permiso.', '', array('response' => 403));
    check_admin_referer('active444_prepare_home');
    $id = active444_home_setup();
    if (is_wp_error($id) || !$id) wp_die('No se pudo preparar la página Inicio. La tienda conserva sus textos anteriores.');
    wp_safe_redirect(get_edit_post_link($id, 'raw'));
    exit;
});

add_filter('map_meta_cap', function ($caps, $cap, $user_id, $args) {
    if ($cap === 'delete_post' && (int) ($args[0] ?? 0) === (int) get_option('active444_home_page_id')
        && !user_can($user_id, 'manage_options')) return array('do_not_allow');
    return $caps;
}, 10, 4);

add_filter('block_editor_settings_all', function ($settings, $context) {
    $page = active444_home_page();
    if ($page && ($context->post->ID ?? 0) === $page->ID) {
        $settings['templateLock'] = 'all';
        $settings['canLockBlocks'] = false;
        $settings['codeEditingEnabled'] = false;
    }
    return $settings;
}, 10, 2);

function active444_editing_home() {
    $page = active444_home_page();
    $post = get_post();
    return $page && $post && $page->ID === $post->ID && current_user_can('edit_post', $page->ID);
}

add_action('enqueue_block_assets', function () {
    if (is_admin() && active444_editing_home()) {
        wp_enqueue_style('active444-home-editor', get_template_directory_uri() . '/editor/blocks.css',
            array(), ACTIVE444_VERSION);
    }
});

add_action('enqueue_block_editor_assets', function () {
    if (!active444_editing_home()) return;

    $base = get_template_directory_uri() . '/editor/';
    wp_enqueue_script('active444-home-editor', $base . 'blocks.js',
        array('wp-blocks', 'wp-element', 'wp-block-editor', 'wp-components', 'wp-data', 'wp-core-data'), ACTIVE444_VERSION, true);
    $schema = active444_home_schema();
    foreach ($schema as $section => &$block) {
        $block['attributes'] = active444_home_attributes($section);
    }
    unset($block);
    $products = function_exists('wc_get_products') ? array_values(array_map(function ($product) {
        return array('id' => $product['wooId'], 'name' => $product['nombre'], 'image' => $product['imagenPrincipal']);
    }, active444_catalog())) : array();
    $settings = array(
        'schema' => $schema,
        'fields' => active444_owner_fields(),
        'products' => $products,
        'poster' => active444_home_media(0, 'poster'),
    );
    wp_add_inline_script('active444-home-editor', 'window.ACTIVE444_HOME_EDITOR='
        . wp_json_encode($settings, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT) . ';', 'before');
});
