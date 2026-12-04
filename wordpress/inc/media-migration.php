<?php
// Apariencia → Migrar fotos 4.44: pasa las fotos del tema a Medios de WordPress.
if (!defined('ABSPATH')) exit;

// Sube una foto una sola vez; si ya existe, devuelve su identificador.
function active444_migrate_attachment($relative, $parent) {
    $existing = get_posts(array('post_type'=>'attachment','post_status'=>'inherit','numberposts'=>1,
        'meta_key'=>'_active444_original_path','meta_value'=>$relative,'fields'=>'ids'));
    if ($existing) return (int)$existing[0];

    $root = realpath(get_template_directory().'/assets/imagenes');
    $path = realpath(get_template_directory().'/assets/'.$relative);
    if (!$root || !$path || strpos($path,$root.DIRECTORY_SEPARATOR)!==0) throw new Exception('Medio ausente o ruta inválida: '.$relative);

    $upload = wp_upload_bits(basename($path),null,file_get_contents($path));
    if ($upload['error']) throw new Exception($upload['error']);
    $type = wp_check_filetype($upload['file']);
    $id = wp_insert_attachment(array('post_mime_type'=>$type['type'],'post_title'=>pathinfo($path,PATHINFO_FILENAME),'post_status'=>'inherit'),$upload['file'],$parent,true);
    if (is_wp_error($id)) throw new Exception($id->get_error_message());
    wp_update_attachment_metadata($id,wp_generate_attachment_metadata($id,$upload['file']));
    update_post_meta($id,'_active444_original_path',$relative);
    return $id;
}

// Solo completa fotos vacías: no cambia precios, cantidades ni SKU.
function active444_migrate_product_media($source) {
    require_once ABSPATH.'wp-admin/includes/image.php';
    $id = wc_get_product_id_by_sku('444-'.$source['id']);
    $product = $id ? wc_get_product($id) : null;
    if (!$product) throw new Exception('No existe el producto importado: '.$source['nombre']);
    if ($product->get_meta('_active444_media_migrated')) return $product->get_id();

    $gallery = array();
    foreach (array_unique(array_merge($source['galeriaImagenes'], array_column($source['imagenes'], 'archivo'))) as $path) $gallery[] = active444_migrate_attachment($path,$id);
    if (!$product->get_image_id()) $product->set_image_id(active444_migrate_attachment($source['imagenPrincipal'],$id));
    if (!$product->get_gallery_image_ids()) $product->set_gallery_image_ids($gallery);

    foreach ($source['variantes'] as $original) {
        $vid = wc_get_product_id_by_sku('444-'.$original['id']);
        $variant = $vid ? wc_get_product($vid) : null;
        if ($variant && !$variant->get_image_id('edit') && !empty($original['imagenes'][0])) {
            $variant->set_image_id(active444_migrate_attachment($original['imagenes'][0],$id)); $variant->save();
        }
    }

    $product->update_meta_data('_active444_media_migrated','yes'); $product->save();
    return $product->get_id();
}

add_action('admin_menu', function() {
    add_theme_page('Migrar fotos 4.44', 'Migrar fotos 4.44', 'manage_options', 'active444-migrate-media', 'active444_migration_page');
});

function active444_migration_page() {
    if (!current_user_can('manage_options')) return;
    echo '<div class="wrap"><h1>Migrar fotos originales a Medios</h1><p>Herramienta del equipo técnico. Ejecutar después de completar los archivos del tema y respaldar la tienda. Completa las galerías y las fotos de variaciones que estén vacías. No cambia precios, cantidades ni SKU. Se puede repetir tras una interrupción.</p><button class="button button-primary" id="active444-migrate">Migrar fotos a WordPress</button><pre id="active444-migration-log" role="status"></pre></div>';
    ?>
    <script>
    // Procesa una prenda por petición.
    document.querySelector('#active444-migrate').onclick=async function(){
        this.disabled=true;
        const log=document.querySelector('#active444-migration-log');
        for(let i=0;i<<?php echo (int)count(active444_source()); ?>;i++){
            const form=new FormData();
            form.set('action','active444_migrate_media');
            form.set('nonce',<?php echo wp_json_encode(wp_create_nonce('active444-migrate-media')); ?>);
            form.set('index',i);
            try{
                const response=await fetch(ajaxurl,{method:'POST',body:form});
                const result=await response.json();
                if(!response.ok||!result.success)throw Error(result.data?.message||'No se pudo migrar');
                log.textContent+=(i+1)+'. '+result.data.name+' OK\n';
            }
            catch(error){
                log.textContent+='ERROR: '+error.message;
                this.disabled=false;
                return;
            }
        }
        log.textContent+='MIGRACIÓN COMPLETA';
        this.disabled=false;
    };
    </script>
    <?php
}

add_action('wp_ajax_active444_migrate_media',function(){
    if (!current_user_can('manage_options')) wp_send_json_error(array('message'=>'Sin permiso'),403);
    check_ajax_referer('active444-migrate-media','nonce');
    $items=active444_source();
    $index=isset($_POST['index']) && is_scalar($_POST['index']) ? filter_var(wp_unslash($_POST['index']),FILTER_VALIDATE_INT) : false;
    if ($index===false || $index<0 || !isset($items[$index])) wp_send_json_error(array('message'=>'Producto inválido'),400);
    try{
        $id=active444_migrate_product_media($items[$index]);
        wp_send_json_success(array('id'=>$id,'name'=>$items[$index]['nombre']));
    }
    catch(Throwable $error){
        wp_send_json_error(array('message'=>'No se completó la migración. Revisa que los archivos del tema estén completos y que Medios tenga permiso de escritura.'),500);
    }
});
