<?php
if (!defined('ABSPATH')) exit;

add_action('after_setup_theme', function () {
    add_theme_support('title-tag');
    add_theme_support('post-thumbnails');
    add_theme_support('woocommerce');
});

function active444_source() {
    return json_decode(file_get_contents(get_template_directory() . '/assets/productos.json'), true) ?: array();
}

require_once __DIR__.'/catalog.php';
require_once __DIR__.'/owner.php';
require_once __DIR__.'/media-migration.php';

add_action('wp_ajax_active444_catalog', 'active444_public_catalog');
add_action('wp_ajax_nopriv_active444_catalog', 'active444_public_catalog');
function active444_public_catalog() {
    nocache_headers();
    if (!function_exists('WC')) wp_send_json_error('WooCommerce no disponible', 503);
    wp_send_json(active444_catalog());
}

function active444_config() {
    return array('apiBase'=>rest_url('wc/store/v1/'),'home'=>home_url('/'),'states'=>WC()->countries->get_states('CO'));
}
add_action('wp_ajax_active444_config', function(){nocache_headers();wp_send_json(active444_config());});
add_action('wp_ajax_nopriv_active444_config', function(){nocache_headers();wp_send_json(active444_config());});

add_action('wp_enqueue_scripts', function () {
    $base = get_template_directory_uri() . '/assets/';
    foreach (array('preview', 'preview-ui', 'commerce') as $name) {
        wp_enqueue_style('active444-' . $name, $base . $name . '.css', array(), '1.1.0');
    }
    if (is_front_page() || is_home()) {
        wp_enqueue_script('active444-preview', $base . 'preview.js', array(), '1.1.0', true);
        wp_enqueue_script('active444-commerce', $base . 'commerce.js', array('active444-preview'), '1.1.0', true);
        $config = active444_config();
        wp_add_inline_script('active444-preview', 'window.ACTIVE444=' . wp_json_encode($config, JSON_HEX_TAG|JSON_HEX_AMP|JSON_HEX_APOS|JSON_HEX_QUOT) . ';window.ACTIVE444_PRODUCTS=' . wp_json_encode(active444_catalog(), JSON_HEX_TAG|JSON_HEX_AMP|JSON_HEX_APOS|JSON_HEX_QUOT) . ';', 'before');
    }
});

// The owner coordinates delivery separately. Do not create shipping rates or
// change other products: only skip shipping calculation for a 4.44-only cart.
add_filter('woocommerce_cart_needs_shipping', function ($needs) {
    if (!WC()->cart || WC()->cart->is_empty()) return $needs;
    foreach (WC()->cart->get_cart() as $item) {
        if (!active444_is_catalog_product(wc_get_product($item['product_id']))) return $needs;
    }
    return false;
}, 20);

add_action('after_switch_theme', function ($name, $old) {
    if (!get_option('active444_previous_theme')) {
        update_option('active444_previous_theme', array('stylesheet' => $old->get_stylesheet(), 'show_on_front' => get_option('show_on_front'), 'page_on_front' => get_option('page_on_front'), 'blogname' => get_option('blogname')));
    }
}, 10, 2);

add_action('admin_menu', function () {
    add_theme_page('Preparar 4.44 Active', 'Preparar 4.44 Active', 'manage_options', 'active444-setup', 'active444_setup_page');
});

function active444_setup_page() {
    if (!current_user_can('manage_options')) return;
    $total = count(active444_source());
    echo '<div class="wrap"><h1>4.44 Active — catálogo</h1><p>Importa los 19 productos y sus variantes originales. Los productos ya importados se conservan, sin reiniciar existencias. No se modifican las credenciales ni la configuración de CrezcaPay.</p><button id="active444-import" class="button button-primary">Importar catálogo de 4.44 Active</button><pre id="active444-log"></pre></div>';
    echo '<div class="wrap"><h2>Archivos de catálogo</h2><p>Selecciona las partes verificadas del paquete de medios.</p><input id="active444-assets" type="file" accept=".bin" multiple><pre id="active444-assets-log"></pre></div>';
    ?>
    <script>
    document.querySelector('#active444-import').onclick = async function () {
        this.disabled=true;
        const log=document.querySelector('#active444-log');
        for(let i=0;i<<?php echo (int) $total; ?>;i++) {
            const form=new FormData();form.set('action','active444_import');form.set('nonce',<?php echo wp_json_encode(wp_create_nonce('active444-import')); ?>);form.set('index',i);
            try {const response=await fetch(ajaxurl,{method:'POST',body:form});const data=await response.json();if(!response.ok||!data.success)throw Error(data.data?.message||'Error de importación');log.textContent+=(i+1)+'. '+data.data.name+' — '+data.data.variants+' variantes\n';}
            catch(error){log.textContent+='ERROR: '+error.message;this.disabled=false;return;}
        }
        log.textContent+='Catálogo listo. Abre la tienda para revisar.';
        this.disabled=false;
    };
    document.querySelector('#active444-assets').onchange = async function () {
        const log=document.querySelector('#active444-assets-log');this.disabled=true;
        for(const file of [...this.files].sort((a,b)=>a.name.localeCompare(b.name))) {
            const form=new FormData();form.set('action','active444_asset');form.set('nonce',<?php echo wp_json_encode(wp_create_nonce('active444-import')); ?>);form.set('part',file.name);form.set('file',file);
            try {const response=await fetch(ajaxurl,{method:'POST',body:form});const result=await response.json();if(!response.ok||!result.success)throw Error(result.data?.message||'Error subiendo archivo');log.textContent+=file.name+' OK\n';}
            catch(error){log.textContent+='ERROR '+file.name+': '+error.message;this.disabled=false;return;}
        }
        log.textContent+='ARCHIVOS LISTOS';this.disabled=false;
    };
    </script>
    <?php
}

add_action('wp_ajax_active444_import', function () {
    if (!current_user_can('manage_options')) wp_send_json_error(array('message'=>'Sin permiso'),403);
    check_ajax_referer('active444-import','nonce');
    if (!class_exists('WC_Product_Variable')) wp_send_json_error(array('message'=>'WooCommerce no disponible'),503);
    $items = active444_source();
    $index = isset($_POST['index']) ? absint($_POST['index']) : 999;
    if (!isset($items[$index])) wp_send_json_error(array('message'=>'Producto inválido'),400);
    $source=$items[$index];
    try {
        $existing=wc_get_product_id_by_sku('444-'.$source['id']);
        $product=$existing ? wc_get_product($existing) : new WC_Product_Variable();
        if (!$existing) {
            $product->set_name($source['nombre']);
            $product->set_slug('444-'.$source['slug']);
            $product->set_sku('444-'.$source['id']);
            $product->set_status('publish');
            $product->set_description($source['descripcion']);
            $product->set_virtual(false);
            $product->update_meta_data('_active444_source',$source['id']);
            $attrs=array();
            foreach ($source['opcionesVariantes'] as $name=>$values) {
                $attribute=new WC_Product_Attribute();$attribute->set_name($name);$attribute->set_options($values);$attribute->set_visible(true);$attribute->set_variation(true);$attrs[]=$attribute;
            }
            $product->set_attributes($attrs);
            $term=term_exists($source['categoria'],'product_cat');
            if (!$term) $term=wp_insert_term($source['categoria'],'product_cat');
            if (!is_wp_error($term)) $product->set_category_ids(array((int)$term['term_id']));
            $product->save();
        }
        if (!$product->get_image_id()) {
            require_once ABSPATH.'wp-admin/includes/image.php';
            $path=get_template_directory().'/assets/'.$source['imagenPrincipal'];
            $upload=wp_upload_bits('444-'.$source['slug'].'.jpeg',null,file_get_contents($path));
            if (!$upload['error']) {
                $attachment=wp_insert_attachment(array('post_mime_type'=>'image/jpeg','post_title'=>$source['nombre'],'post_status'=>'inherit'),$upload['file'],$product->get_id());
                if (!is_wp_error($attachment)) {
                    wp_update_attachment_metadata($attachment,wp_generate_attachment_metadata($attachment,$upload['file']));
                    $product->set_image_id($attachment);$product->save();
                }
            }
        }
        foreach ($source['variantes'] as $original) {
            if (wc_get_product_id_by_sku('444-'.$original['id'])) continue;
            $variation=new WC_Product_Variation();$variation->set_parent_id($product->get_id());$variation->set_sku('444-'.$original['id']);$variation->set_status('publish');
            $variation->set_regular_price((string)$original['precio']);$variation->set_manage_stock(true);$variation->set_stock_quantity(max(0,(int)$original['stock']));$variation->set_backorders('no');
            $attributes=array();foreach($original['seleccion'] as $key=>$value)$attributes[sanitize_title($key)]=$value;
            $variation->set_attributes($attributes);$variation->save();
        }
        WC_Product_Variable::sync($product->get_id());wc_delete_product_transients($product->get_id());
        wp_send_json_success(array('id'=>$product->get_id(),'name'=>$source['nombre'],'variants'=>count($source['variantes'])));
    } catch(Throwable $e) {wp_send_json_error(array('message'=>$e->getMessage()),500);}
});

add_action('wp_ajax_active444_asset', function(){
    if (!current_user_can('manage_options')) wp_send_json_error(array('message'=>'Sin permiso'),403);
    check_ajax_referer('active444-import','nonce');
    $manifest=json_decode(file_get_contents(get_template_directory().'/asset-manifest.json'),true);
    $part=isset($_POST['part'])?sanitize_file_name(wp_unslash($_POST['part'])):'';
    if (!isset($manifest[$part]) || empty($_FILES['file']['tmp_name']) || !is_uploaded_file($_FILES['file']['tmp_name'])) wp_send_json_error(array('message'=>'Parte inválida'),400);
    $entry=$manifest[$part];$path=$entry['path'];
    if (strpos($path,'..')!==false || !preg_match('/\.(jpeg|jpg|png|mp4)$/i',$path)) wp_send_json_error(array('message'=>'Ruta inválida'),400);
    $bytes=file_get_contents($_FILES['file']['tmp_name']);
    if (strlen($bytes)!==$entry['size'] || !hash_equals($entry['sha256'],hash('sha256',$bytes))) wp_send_json_error(array('message'=>'Integridad incorrecta'),400);
    $root=get_template_directory().'/assets/';$target=$root.$path;
    wp_mkdir_p(dirname($target));
    if (strpos(realpath(dirname($target)),realpath($root).DIRECTORY_SEPARATOR)!==0) wp_send_json_error(array('message'=>'Destino inválido'),400);
    $handle=fopen($target,'c+b');
    if (!$handle) wp_send_json_error(array('message'=>'No se puede escribir el medio'),500);
    flock($handle,LOCK_EX);fseek($handle,$entry['offset']);$written=fwrite($handle,$bytes);fflush($handle);flock($handle,LOCK_UN);fclose($handle);
    if ($written!==$entry['size']) wp_send_json_error(array('message'=>'Escritura incompleta'),500);
    if ($entry['last'] && !hash_equals($entry['fileSha256'],hash_file('sha256',$target))) wp_send_json_error(array('message'=>'Archivo final incompleto'),500);
    wp_send_json_success(array('part'=>$part));
});
