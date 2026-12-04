<?php
// Recibe las fotos y el video por partes, para hostings con límite de subida pequeño.
if (!defined('ABSPATH')) exit;

add_action('wp_ajax_active444_asset', function () {
    if (!current_user_can('manage_options')) wp_send_json_error(array('message' => 'Sin permiso'), 403);
    check_ajax_referer('active444-import', 'nonce');

    // Solo se aceptan las partes declaradas en el manifiesto que genera el build.
    $manifest = json_decode(file_get_contents(get_template_directory() . '/asset-manifest.json'), true);
    $part = isset($_POST['part']) ? sanitize_file_name(wp_unslash($_POST['part'])) : '';
    if (!isset($manifest[$part]) || empty($_FILES['file']['tmp_name']) || !is_uploaded_file($_FILES['file']['tmp_name'])) {
        wp_send_json_error(array('message' => 'Parte inválida'), 400);
    }
    $entry = $manifest[$part];
    $path = $entry['path'];
    if (strpos($path, '..') !== false || !preg_match('/\.(jpeg|jpg|png|mp4)$/i', $path)) {
        wp_send_json_error(array('message' => 'Ruta inválida'), 400);
    }

    $bytes = file_get_contents($_FILES['file']['tmp_name']);
    if (strlen($bytes) !== $entry['size'] || !hash_equals($entry['sha256'], hash('sha256', $bytes))) {
        wp_send_json_error(array('message' => 'Integridad incorrecta'), 400);
    }

    $root = get_template_directory() . '/assets/';
    $target = $root . $path;
    wp_mkdir_p(dirname($target));
    if (strpos(realpath(dirname($target)), realpath($root) . DIRECTORY_SEPARATOR) !== 0) {
        wp_send_json_error(array('message' => 'Destino inválido'), 400);
    }

    $handle = fopen($target, 'c+b');
    if (!$handle) wp_send_json_error(array('message' => 'No se puede escribir el medio'), 500);
    flock($handle, LOCK_EX);
    fseek($handle, $entry['offset']);
    $written = fwrite($handle, $bytes);
    fflush($handle);
    // La última parte fija el tamaño: elimina restos de un archivo anterior más largo.
    if ($entry['last']) ftruncate($handle, $entry['offset'] + $entry['size']);
    flock($handle, LOCK_UN);
    fclose($handle);

    if ($written !== $entry['size']) wp_send_json_error(array('message' => 'Escritura incompleta'), 500);
    if ($entry['last'] && !hash_equals($entry['fileSha256'], hash_file('sha256', $target))) {
        wp_send_json_error(array('message' => 'Archivo final incompleto'), 500);
    }
    wp_send_json_success(array('part' => $part));
});
