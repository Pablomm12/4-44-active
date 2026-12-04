<?php
// Apariencia → Preparar 4.44 Active: importar el catálogo y subir los medios.
if (!defined('ABSPATH')) exit;

// Recuerda el tema anterior para poder volver a él.
add_action('after_switch_theme', function ($name, $old) {
    if (!get_option('active444_previous_theme')) {
        update_option('active444_previous_theme', array(
            'stylesheet' => $old->get_stylesheet(),
            'show_on_front' => get_option('show_on_front'),
            'page_on_front' => get_option('page_on_front'),
            'blogname' => get_option('blogname'),
        ));
    }
}, 10, 2);

add_action('admin_menu', function () {
    add_theme_page('Preparar 4.44 Active', 'Preparar 4.44 Active', 'manage_options', 'active444-setup', 'active444_setup_page');
});

function active444_setup_page() {
    if (!current_user_can('manage_options')) return;
    $total = count(active444_source());
    $nonce = wp_create_nonce('active444-import');
    ?>
    <div class="wrap">
        <h1>4.44 Active — catálogo</h1>
        <p>Importa los 19 productos y sus variantes originales. Los productos ya importados se conservan, sin reiniciar existencias. Las variantes que se hayan borrado se recrean con cantidad 0. No se modifican las credenciales ni la configuración de CrezcaPay.</p>
        <button id="active444-import" class="button button-primary">Importar catálogo de 4.44 Active</button>
        <pre id="active444-log"></pre>
    </div>
    <div class="wrap">
        <h2>Archivos de catálogo</h2>
        <p>Selecciona las partes verificadas del paquete de medios.</p>
        <input id="active444-assets" type="file" accept=".bin" multiple>
        <pre id="active444-assets-log"></pre>
    </div>
    <script>
    (() => {
        const nonce = <?php echo wp_json_encode($nonce); ?>;

        async function send(fields, fallbackMessage) {
            const form = new FormData();
            for (const [name, value] of Object.entries(fields)) form.set(name, value);
            form.set('nonce', nonce);
            const response = await fetch(ajaxurl, { method: 'POST', body: form });
            const result = await response.json();
            if (!response.ok || !result.success) throw Error(result.data?.message || fallbackMessage);
            return result.data;
        }

        document.querySelector('#active444-import').onclick = async function () {
            this.disabled = true;
            const log = document.querySelector('#active444-log');
            for (let i = 0; i < <?php echo (int) $total; ?>; i++) {
                try {
                    const data = await send({ action: 'active444_import', index: i }, 'Error de importación');
                    log.textContent += (i + 1) + '. ' + data.name + ' — ' + data.variants + ' variantes\n';
                } catch (error) {
                    log.textContent += 'ERROR: ' + error.message;
                    this.disabled = false;
                    return;
                }
            }
            log.textContent += 'Catálogo listo. Abre la tienda para revisar.';
            this.disabled = false;
        };

        document.querySelector('#active444-assets').onchange = async function () {
            const log = document.querySelector('#active444-assets-log');
            this.disabled = true;
            for (const file of [...this.files].sort((a, b) => a.name.localeCompare(b.name))) {
                try {
                    await send({ action: 'active444_asset', part: file.name, file }, 'Error subiendo archivo');
                    log.textContent += file.name + ' OK\n';
                } catch (error) {
                    log.textContent += 'ERROR ' + file.name + ': ' + error.message;
                    this.disabled = false;
                    return;
                }
            }
            log.textContent += 'ARCHIVOS LISTOS';
            this.disabled = false;
        };
    })();
    </script>
    <?php
}
