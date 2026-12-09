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
        'shipping_copy'=>array('Información de envíos','Indica tu destino en el checkout para consultar los envíos disponibles y su costo antes de pagar. Si necesitas ayuda con la cobertura o el tiempo de entrega, escríbenos por WhatsApp.','textarea'),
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
    if ($key === 'shipping_copy') {
        echo nl2br(esc_html($value));
        return;
    }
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
    $editable = active444_owner_form_fields();
    foreach (active444_owner_fields() as $key=>$field) {
        if (!isset($editable[$key])) {
            // Preserve the pre-migration values for a rollback to the former theme.
            $clean[$key] = active444_owner_value($key);
            continue;
        }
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

function active444_owner_form_fields() {
    $fields = active444_owner_fields();
    if (active444_home_page()) {
        foreach (active444_home_schema() as $section) {
            foreach ($section['fields'] as $key) unset($fields[$key]);
        }
    }
    return $fields;
}

function active444_analytics_url($report) {
    return add_query_arg(array('page' => 'wc-admin', 'path' => '/analytics/' . $report), admin_url('admin.php'));
}

// Registro del menú y de los ajustes.
add_filter('option_page_capability_active444_owner', function(){return 'manage_woocommerce';});
add_action('admin_init', function() {
    register_setting('active444_owner','active444_owner', array('sanitize_callback'=>'active444_owner_sanitize','type'=>'array'));
});
add_action('admin_menu', function() {
    add_menu_page('Mi tienda 4.44','Mi tienda 4.44','manage_woocommerce','active444-owner','active444_owner_page','dashicons-store',3);
    add_submenu_page('active444-owner', 'Guía de edición', 'Guía de edición', 'manage_woocommerce',
        'active444-guide', 'active444_owner_guide');
    add_submenu_page('active444-owner', 'Ventas y análisis', 'Ventas y análisis', 'view_woocommerce_reports',
        'active444-analytics', 'active444_analytics_page');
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
    $home = active444_home_page();
    echo '<p><a class="button" href="'.esc_url(admin_url('admin.php?page=active444-guide')).'">Guía de edición</a> ';
    if (current_user_can('view_woocommerce_reports')) {
        echo '<a class="button" href="'.esc_url(admin_url('admin.php?page=active444-analytics')).'">Ventas y análisis</a> ';
    }
    if ($home && current_user_can('edit_post', $home->ID)) {
        echo '<a class="button button-primary" href="'.esc_url(get_edit_post_link($home->ID, 'raw')).'">Editar portada</a>';
    }
    echo '<a class="button" href="#active444-shipping_copy">Editar envíos</a></p>';
    if (!$home && current_user_can('manage_options') && current_user_can('publish_pages')) {
        echo '<form method="post" action="'.esc_url(admin_url('admin-post.php')).'">';
        echo '<input type="hidden" name="action" value="active444_prepare_home">';
        wp_nonce_field('active444_prepare_home');
        submit_button('Preparar editor de portada', 'secondary', 'submit', false);
        echo '<p>Crea la página Inicio con los textos y medios actuales de la tienda.</p></form>';
    }
    echo '<details><summary><strong>Ayuda rápida: publicar una prenda</strong></summary><ol><li>Crea o duplica un producto parecido. Revisa nombre, descripción, categoría y fotos.</li><li>En Datos del producto → Inventario activa «Mostrar en 4.44 Active».</li><li>Revisa cada talla y color: precio, cantidad total disponible y foto. Usa combinaciones exactas.</li><li>Guarda las variaciones y pulsa Publicar o Actualizar.</li><li>Abre la tienda y comprueba la foto, el precio y una compra en el carrito. No necesitas pagar.</li></ol><p>Para retirar una prenda, cambia su estado a Borrador. Para una talla agotada escribe cantidad 0. No borres productos con pedidos.</p></details>';

    settings_errors('active444_owner');
    echo $home ? '<h2>Logo, contacto y envíos</h2>' : '<h2>Editar portada, contacto y envíos</h2>';
    echo '<p>Los cambios de este formulario aparecen en la tienda al guardar.</p><form method="post" action="'.esc_url(admin_url('options.php')).'">';
    settings_fields('active444_owner');
    echo '<table class="form-table" role="presentation">';
    foreach (active444_owner_form_fields() as $key=>$field) {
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
    echo '</table>';
    if (!$home) echo '<p>Video: usa MP4 optimizado. Si supera el límite de Medios, pide al equipo que lo suba.</p>';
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


function active444_owner_guide() {
    if (!current_user_can('manage_woocommerce')) return;
    $home = active444_home_page();
    ?>
    <div class="wrap" style="max-width:850px">
        <h1>Guía de edición</h1>
        <?php if ($home && current_user_can('edit_post', $home->ID)): ?>
            <h2>Cambiar la portada</h2>
            <ol>
                <li>Abre <a href="<?php echo esc_url(get_edit_post_link($home->ID, 'raw')); ?>">Editar portada</a> y escribe directamente en el texto que quieres cambiar.</li>
                <li>Usa <strong>Cambiar video</strong>, <strong>Cambiar imagen de portada</strong> o <strong>Elegir prendas destacadas</strong> en su sección.</li>
                <li>Abre <strong>Ver → Vista previa en una pestaña nueva</strong>. Cuando esté bien, vuelve al editor y pulsa <strong>Guardar</strong>.</li>
                <li>Para recuperar un cambio, abre el icono de Ajustes junto a Guardar, elige <strong>Página → Revisiones</strong> y restaura la versión anterior.</li>
            </ol>
            <p>Si aparece un guardado automático más reciente, revísalo antes de restaurarlo. Para volver del Editor de código, abre el menú ⋮ de la esquina superior y selecciona <strong>Editor visual</strong>.</p>
        <?php endif; ?>
        <h2>Actualizar una prenda</h2>
        <p>En <a href="<?php echo esc_url(admin_url('edit.php?post_type=product')); ?>">Productos</a>, abre la prenda y cambia su foto, precio o existencias. Para prendas con tallas o colores, revisa la combinación exacta en <strong>Variaciones</strong>. Guarda y comprueba en la tienda.</p>
        <h2>Revisar cómo va el negocio</h2>
        <p>En <a href="<?php echo esc_url(admin_url('admin.php?page=active444-analytics')); ?>">Ventas y análisis</a>, elige un informe, ajusta las fechas y usa <strong>Descargar</strong> si necesitas una hoja de cálculo.</p>
    </div>
    <?php
}

function active444_analytics_page() {
    if (!current_user_can('view_woocommerce_reports')) return;
    $reports = array(
        'overview' => array('Resumen de ventas', 'Revisa ventas netas, pedidos y unidades vendidas. Cambia el rango de fechas para comparar períodos.'),
        'revenue' => array('Ingresos por fecha', 'Compara ventas por día o mes. Revisa descuentos y devoluciones que afectaron el resultado.'),
        'products' => array('Prendas más vendidas', 'Ordena por unidades vendidas para saber qué se mueve más. Busca una prenda para revisar su detalle.'),
        'variations' => array('Ventas por talla y color', 'Identifica qué combinaciones conviene reponer. Usa el filtro de producto para acotar la tabla.'),
        'stock' => array('Existencias actuales', 'Consulta qué prendas o combinaciones tienen pocas unidades o están agotadas.'),
        'orders' => array('Pedidos del período', 'Revisa la lista que compone el informe. Abre un pedido para aclarar su estado.'),
    );
    ?>
    <div class="wrap" style="max-width:850px">
        <h1>Ventas y análisis</h1>
        <p>Elige qué quieres revisar. Cada enlace abre el informe con los datos de WooCommerce.</p>
        <?php foreach ($reports as $key => list($label, $description)): ?>
            <h2><a href="<?php echo esc_url(active444_analytics_url($key)); ?>"><?php echo esc_html($label); ?></a></h2>
            <p><?php echo esc_html($description); ?></p>
        <?php endforeach; ?>
        <h2>Descargar un informe</h2>
        <p>Elige el período y aplica filtros. Pulsa <strong>Descargar</strong> sobre la tabla para obtener un CSV que puedes abrir en Excel o Google Sheets. Si el informe es largo, WooCommerce prepara el archivo y envía el enlace al correo de tu cuenta.</p>
        <h2>Si faltan pedidos en el informe</h2>
        <p>Comprueba las fechas, los filtros y los estados incluidos. Si el pedido ya existe en WooCommerce y aún no aparece, el equipo puede revisar la sincronización en <strong>Análisis → Ajustes → Importar datos históricos</strong>. Para traer ventas de otra plataforma, primero hay que migrar sus pedidos a WooCommerce.</p>
    </div>
    <?php
}
