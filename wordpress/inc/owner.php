<?php
// Menú «Mi tienda 4.44»: textos, enlaces y medios que la dueña puede editar.
if (!defined('ABSPATH')) exit;

// clave => array(etiqueta, valor por defecto, tipo de campo)
function active444_owner_fields() {
    return array(
        'announcement'=>array('Franja superior','ROPA DEPORTIVA DE BUCARAMANGA','text'),
        'tagline'=>array('Frase debajo del nombre','ENCUENTRA TU RITMO','text'),
        'hero_title'=>array('Título de portada (Enter cambia de línea)',"Encuentra\ntu ritmo.",'textarea'),
        'hero_copy'=>array('Descripción de portada','Vestidos, faldas, tops y sets para tus partidos de tenis y pádel, el squash y el gimnasio.','textarea'),
        'hero_button'=>array('Botón de la colección','Explora la colección','text'),
        'collection_title'=>array('Título de la colección','La colección.','text'),
        'manifesto_title'=>array('Título de la marca','Grandeza, fuerza y feminidad.','text'),
        'manifesto_copy'=>array('Descripción de la marca','Desde Bucaramanga, vestimos tus días de cancha y de entrenamiento.','textarea'),
        'footer_copy'=>array('Frase del pie','Tu energía. Tu momento. Tu ritmo.','text'),
        'location'=>array('Ubicación','Bucaramanga, Colombia','text'),
        'instagram'=>array('Enlace de Instagram','https://www.instagram.com/4.44active/','url'),
        'facebook'=>array('Enlace de Facebook','https://www.facebook.com/4.44active','url'),
        'whatsapp'=>array('WhatsApp con país, solo números','573165730995','tel'),
        'logo'=>array('Logo',0,'image'), 'poster'=>array('Imagen de portada del video',0,'image'),
        'video'=>array('Video de portada (MP4)',0,'video'),
    );
}

// Lectura de valores desde las plantillas.
function active444_owner_value($key) {
    $settings = get_option('active444_owner', array());
    return $settings[$key] ?? active444_owner_fields()[$key][1];
}
function active444_owner_text($key) {
    $value = active444_owner_value($key);
    if ($key !== 'hero_title') {
        echo esc_html($value);
        return;
    }
    // El título respeta los saltos de línea. El texto original guardado sin salto recupera el suyo.
    if ($value === 'Encuentra tu ritmo.') $value = "Encuentra\ntu ritmo.";
    echo nl2br(esc_html($value));
}
function active444_owner_media($key, $fallback) {
    $id = (int)active444_owner_value($key);
    return ($id ? wp_get_attachment_url($id) : false) ?: get_template_directory_uri().'/assets/'.$fallback;
}

// Validación al guardar: un valor inválido conserva el anterior y avisa.
function active444_owner_sanitize($input) {
    $clean = array();
    foreach (active444_owner_fields() as $key=>$field) {
        $value = is_array($input) && isset($input[$key]) && is_scalar($input[$key]) ? $input[$key] : $field[1];
        if (in_array($field[2],array('image','video'),true)) {
            $id = absint($value); $mime = $id ? get_post_mime_type($id) : '';
            if ($id && ($field[2] === 'image' ? strpos((string)$mime,'image/') !== 0 : $mime !== 'video/mp4')) {
                add_settings_error('active444_owner',$key,'Selecciona un archivo válido para '.$field[0]);
                $id = (int)active444_owner_value($key);
            }
            $clean[$key] = $id;
        } elseif ($field[2] === 'url') {
            $url = esc_url_raw($value, array('https'));
            if ($value !== '' && !$url) {
                add_settings_error('active444_owner',$key,'Usa un enlace completo que empiece por https://');
                $url = active444_owner_value($key);
            }
            $clean[$key] = $url;
        } elseif ($field[2] === 'tel') {
            $phone = preg_replace('/\D/','',(string)$value);
            if (!preg_match('/^[1-9][0-9]{7,14}$/',$phone)) {
                add_settings_error('active444_owner',$key,'Revisa WhatsApp: incluye el indicativo de país y el número completo.');
                $phone = active444_owner_value($key);
            }
            $clean[$key] = $phone;
        } else $clean[$key] = $field[2] === 'textarea' ? sanitize_textarea_field($value) : sanitize_text_field($value);
    }
    return $clean;
}

// Registro del menú y de los ajustes.
add_filter('option_page_capability_active444_owner', function(){return 'manage_woocommerce';});
add_action('admin_init', function() {
    register_setting('active444_owner','active444_owner', array('sanitize_callback'=>'active444_owner_sanitize','type'=>'array'));
});
add_action('admin_menu', function() {
    add_menu_page('Mi tienda 4.44','Mi tienda 4.44','manage_woocommerce','active444-owner','active444_owner_page','dashicons-store',3);
});
add_action('admin_enqueue_scripts', function($hook) {
    if ($hook === 'toplevel_page_active444-owner') wp_enqueue_media();
});

// Pantalla: accesos rápidos, ayuda y formulario.
function active444_owner_page() {
    if (!current_user_can('manage_woocommerce')) return;

    echo '<div class="wrap" style="max-width:900px"><h1>Mi tienda 4.44</h1><p>Elige tu tarea. No necesitas editar código.</p><p>';
    foreach (array(
        'edit.php?post_type=product'=>'Ver mis productos',
        'post-new.php?post_type=product'=>'Crear una prenda',
        'admin.php?page=wc-orders'=>'Ver pedidos'
    ) as $path=>$label) echo '<a class="button" href="'.esc_url(admin_url($path)).'">'.esc_html($label).'</a> ';
    echo '<a class="button" target="_blank" rel="noopener" href="'.esc_url(home_url('/')).'">Ver mi tienda ↗</a></p>';
    echo '<details><summary><strong>Ayuda rápida: publicar una prenda</strong></summary><ol><li>Crea o duplica un producto parecido. Revisa nombre, descripción, categoría y fotos.</li><li>En Datos del producto activa «Mostrar en 4.44 Active».</li><li>Revisa cada talla y color: precio, cantidad total disponible y foto. Usa combinaciones exactas.</li><li>Guarda las variaciones y pulsa Publicar o Actualizar.</li><li>Abre la tienda y comprueba la foto, el precio y una compra en el carrito. No necesitas pagar.</li></ol><p>Para retirar una prenda, cambia su estado a Borrador. Para una talla agotada escribe cantidad 0. No borres productos con pedidos.</p></details>';

    settings_errors('active444_owner');
    echo '<h2>Editar portada y contacto</h2><p>Estos campos conservan la distribución del sitio. Guardar publica los cambios. Antes de editar, copia el texto anterior para poder recuperarlo.</p><form method="post" action="options.php">';
    settings_fields('active444_owner');
    echo '<table class="form-table" role="presentation">';
    foreach (active444_owner_fields() as $key=>$field) {
        $value = active444_owner_value($key); $id = 'active444-'.$key;
        echo '<tr><th scope="row"><label for="'.esc_attr($id).'">'.esc_html($field[0]).'</label></th><td>';
        $attrs = ' id="'.esc_attr($id).'" name="active444_owner['.esc_attr($key).']"';
        if (in_array($field[2],array('image','video'),true)) {
            echo '<input type="hidden"'.$attrs.' value="'.esc_attr($value).'">'
                .'<span id="'.esc_attr($id).'-name">'.esc_html($value ? get_the_title($value) : 'Original de la marca').'</span> '
                .'<button type="button" class="button pick-media" data-target="'.esc_attr($id).'" data-type="'.esc_attr($field[2]).'">Elegir archivo</button> '
                .'<button type="button" class="button reset-media" data-target="'.esc_attr($id).'">Usar original</button>';
        } elseif ($field[2] === 'textarea') echo '<textarea class="large-text" rows="3"'.$attrs.'>'.esc_textarea($value).'</textarea>';
        else echo '<input class="regular-text" type="'.esc_attr($field[2]).'"'.$attrs.' value="'.esc_attr($value).'">';
        echo '</td></tr>';
    }
    echo '</table><p>Video: usa MP4 optimizado. Si supera el límite indicado en Medios, pide al equipo que lo suba. Elegir un archivo no lo publica hasta guardar.</p>';
    submit_button('Guardar cambios de mi tienda');
    echo '</form><p>Los pagos, las actualizaciones, los respaldos y los cambios de diseño los coordina el equipo técnico.</p></div>';
    ?>
    <script>
    // Selector de Medios de WordPress para logo, imagen y video.
    document.querySelectorAll('.pick-media').forEach(button=>button.onclick=()=>{
      const frame=wp.media({title:'Elegir archivo de mi tienda',library:{type:button.dataset.type},multiple:false,button:{text:'Usar este archivo'}});
      frame.on('select',()=>{
        const item=frame.state().get('selection').first().toJSON();
        document.getElementById(button.dataset.target).value=item.id;
        document.getElementById(button.dataset.target+'-name').textContent=item.title||item.filename;
      });
      frame.open();
    });
    document.querySelectorAll('.reset-media').forEach(button=>button.onclick=()=>{
      document.getElementById(button.dataset.target).value=0;
      document.getElementById(button.dataset.target+'-name').textContent='Original de la marca';
    });
    </script>
    <?php
}
