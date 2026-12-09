"""Build the reviewable WordPress theme from the local storefront sources."""
from pathlib import Path
import shutil
import zipfile
import hashlib
import json

# Versión del tema. Cambiar junto con ACTIVE444_VERSION en wordpress/functions.php.
VERSION = '1.3.11'

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'web'
DIST = ROOT / 'dist'
DEST = DIST / 'active444'
ASSETS = DEST / 'assets'
PARTS = DIST / 'asset-parts'

CHUNK_SIZE = 500000
UPLOAD_LIMIT = 2_000_000  # límite de subida observado en el hosting
IGNORED = ('.DS_Store', 'Thumbs.db', '.env', '*.log', 'logo-origen.json')

STYLE_HEADER = (
    '/*\n'
    'Theme Name: 4.44 Active\n'
    f'Version: {VERSION}\n'
    'Description: Catálogo deportivo con carrito WooCommerce y CrezcaPay.\n'
    'Author: 4.44 Active\n'
    'Text Domain: active444\n'
    '*/\n'
)

# Texto de web/index.html -> campo editorial editable en WordPress.
EDITORIAL_SLOTS = {
    'ROPA DEPORTIVA DE BUCARAMANGA': 'announcement',
    'ENCUENTRA TU RITMO': 'tagline',
    'Encuentra<br>tu ritmo.': 'hero_title',
    'Vestidos, faldas, tops y sets para tus partidos de tenis y pádel, el squash y el gimnasio.': 'hero_copy',
    'Explora la colección ': 'hero_button',
    'La colección.': 'collection_title',
    'Grandeza, fuerza y feminidad.': 'manifesto_title',
    'Desde Bucaramanga, vestimos tus días de cancha y de entrenamiento.': 'manifesto_copy',
    'Tu energía. Tu momento. Tu ritmo.': 'footer_copy',
    'Bucaramanga, Colombia': 'location',
    'Indica tu destino en el checkout para consultar los envíos disponibles y su costo antes de pagar. Si necesitas ayuda con la cobertura o el tiempo de entrega, escríbenos por WhatsApp.': 'shipping_copy',
}
SOCIAL_LINKS = (
    ('https://www.instagram.com/4.44active/', 'instagram'),
    ('https://www.facebook.com/4.44active', 'facebook'),
)
EDITABLE_MEDIA = (
    ('logo', 'marca/logo-4-44-active-instagram.jpg'),
    ('video', 'videos/hero/ai_generated_hero.mp4'),
    ('poster', 'videos/hero/poster.jpg'),
)
THEME_URI = '<?php echo esc_url(get_template_directory_uri()); ?>/assets/'


def copy_sources():
    # Clean only generated paths so deleted source files cannot leak into a release.
    if DEST.exists():
        shutil.rmtree(DEST)
    ASSETS.mkdir(parents=True)
    shutil.copy2(SRC / 'productos.json', ASSETS / 'productos.json')
    for name in ('css', 'js', 'imagenes', 'videos', 'marca'):
        shutil.copytree(SRC / name, ASSETS / name, dirs_exist_ok=True,
                        ignore=shutil.ignore_patterns(*IGNORED))
    for name in ('functions.php', 'native.php', 'THIRD-PARTY-NOTICES.txt'):
        shutil.copy2(ROOT / 'wordpress' / name, DEST / name)
    for directory in ('inc', 'editor'):
        shutil.copytree(ROOT / 'wordpress' / directory, DEST / directory, ignore=shutil.ignore_patterns(*IGNORED))
    # Saltos LF también en Windows: write_theme_zip los necesita para renombrar el tema.
    (DEST / 'style.css').write_text(STYLE_HEADER, encoding='utf-8', newline='\n')


def build_templates():
    """Turn the static preview page into the theme's index.php."""
    html = (SRC / 'index.html').read_text(encoding='utf-8')

    # WordPress encola CSS y JS desde inc/storefront.php; se quitan las etiquetas de la vista previa.
    start = html.index('  <link rel="stylesheet"')
    end = html.index('</head>', start)
    html = html[:start] + '  <?php wp_head(); ?>\n' + html[end:]

    for prefix in ('marca/', 'imagenes/', 'videos/'):
        for attribute in ('src', 'poster'):
            html = html.replace(f'{attribute}="{prefix}', f'{attribute}="{THEME_URI}{prefix}')
    for original, replacement in (
        ('<html lang="es">', '<html <?php language_attributes(); ?>>'),
        ('<title>4.44 Active — Encuentra tu ritmo</title>', ''),
        ('<body>', '<body <?php body_class(); ?>><?php wp_body_open(); ?>'),
        ('</body>', '<?php wp_footer(); ?></body>'),
        ('VISTA PREVIA · 4.44 ACTIVE', 'SPORT, WITH FEELING.'),
        ('Vista previa de diseño.', ''),
    ):
        html = html.replace(original, replacement)

    schema = json.loads((ROOT / 'wordpress/editor/schema.json').read_text(encoding='utf-8'))
    page_fields = {field for section in schema.values() for field in section['fields']}
    for original, key in EDITORIAL_SLOTS.items():
        assert original in html, f'Editorial slot missing: {key}'
        render = (f"active444_home_text($attrs, '{key}')" if key in page_fields
                  else f"active444_owner_text('{key}')")
        if key == 'announcement':
            render = "active444_home_text($blocks['hero']['attrs'], 'announcement')"
        html = html.replace(original, f"<?php {render}; ?>")
    for original, key in SOCIAL_LINKS:
        html = html.replace(f'href="{original}"',
                            f"href=\"<?php echo esc_url(active444_owner_value('{key}')); ?>\"")
    html = html.replace(
        'href="https://api.whatsapp.com/send?phone=573165730995"',
        "href=\"<?php echo esc_url('https://api.whatsapp.com/send?phone='.active444_owner_value('whatsapp')); ?>\"")
    for key, path in EDITABLE_MEDIA:
        render = (f"active444_home_media($attrs['{key}'], '{key}')" if key in page_fields
                  else f"active444_owner_media('{key}', '{path}')")
        html = html.replace(THEME_URI + path, f"<?php echo esc_url({render}); ?>")

    # The existing storefront markup is the source of all three rendered blocks.
    markers = {
        'hero': '<section class="hero"',
        'coleccion': '<section id="coleccion"',
        'marca': '<section class="manifesto"',
    }
    starts = {section: html.index(marker) for section, marker in markers.items()}
    ends = [*list(starts.values())[1:], html.index('<section id="envios"')]
    parts = DEST / 'parts'
    parts.mkdir()
    for (section, start), end in zip(starts.items(), ends):
        markup = html[start:end].rstrip()
        if section == 'coleccion':
            markup = markup.replace('id="coleccion"',
                'id="coleccion" data-featured="<?php echo esc_attr(wp_json_encode(active444_featured_ids($attrs))); ?>"')
        if section == 'marca':
            markup = markup.replace('<a href="#footer-contact-title">', '<?php echo wp_kses_post($content); ?><a href="#footer-contact-title">')
        (parts / f'{section}.php').write_text("<?php if (!defined('ABSPATH')) exit; ?>\n" + markup + '\n', encoding='utf-8')
    html = html[:starts['hero']] + "<?php foreach ($blocks as $block) echo render_block($block); ?>\n  " + html[ends[-1]:]
    link = '<a href="#filosofia">Nuestro ritmo</a>'
    assert link in html
    html = html.replace(link, "<?php if (empty($blocks['marca']['attrs']['hidden'])): ?>" + link + "<?php endif; ?>")

    guard = ("<?php if (!defined('ABSPATH')) exit; if (!active444_is_storefront()) "
             "{require __DIR__.'/native.php'; return;} $blocks = active444_home_blocks(); ?>\n")
    (DEST / 'index.php').write_text(guard + html, encoding='utf-8')
    (DEST / 'woocommerce.php').write_text("<?php require __DIR__.'/native.php';\n", encoding='utf-8')


def split_media():
    """Cut photos and video into checked parts for inc/asset-uploader.php."""
    if PARTS.exists():
        shutil.rmtree(PARTS)
    PARTS.mkdir()
    manifest = {}
    media = list((ASSETS / 'imagenes').rglob('*')) + list((ASSETS / 'videos').rglob('*'))
    for path in sorted(media):
        if not path.is_file():
            continue
        data = path.read_bytes()
        digest = hashlib.sha256(data).hexdigest()
        for offset in range(0, len(data), CHUNK_SIZE):
            name = f'part-{len(manifest):04d}.bin'
            chunk = data[offset:offset + CHUNK_SIZE]
            (PARTS / name).write_bytes(chunk)
            manifest[name] = {
                'path': path.relative_to(ASSETS).as_posix(),
                'offset': offset,
                'size': len(chunk),
                'sha256': hashlib.sha256(chunk).hexdigest(),
                'last': offset + len(chunk) == len(data),
                'fileSha256': digest,
            }
    (DEST / 'asset-manifest.json').write_text(json.dumps(manifest), encoding='utf-8')
    return len(manifest)


def write_theme_zip(filename, folder, exclude=(), theme_name=None):
    """Zip the built theme under `folder`, optionally renaming it in style.css."""
    archive = DIST / filename
    with zipfile.ZipFile(archive, 'w', zipfile.ZIP_DEFLATED) as z:
        for path in sorted(DEST.rglob('*')):
            if not path.is_file():
                continue
            relative = path.relative_to(DEST).as_posix()
            if exclude and relative.startswith(exclude):
                continue
            if relative == 'style.css' and theme_name:
                data = path.read_bytes().replace(b'Theme Name: 4.44 Active\n',
                                                 f'Theme Name: {theme_name}\n'.encode())
                z.writestr(f'{folder}/{relative}', data)
            else:
                z.write(path, f'{folder}/{relative}')
    return archive


def main():
    copy_sources()
    build_templates()
    part_count = split_media()
    without_media = ('assets/imagenes/', 'assets/videos/')

    full = write_theme_zip(f'active444-{VERSION}.zip', 'active444')
    print(f'{full} ({full.stat().st_size / 1024 / 1024:.1f} MiB)')

    thin = write_theme_zip('active444-installer.zip', 'active444', exclude=without_media)
    print(f'Installer: {thin.stat().st_size} bytes; media parts: {part_count}')

    # Install beside the existing theme on hosts with a 2 MB upload limit.
    # Media is transferred afterward through the existing checked-parts uploader.
    parallel = write_theme_zip(f'active444-pruebas-{VERSION}-installer.zip', 'active444-pruebas',
                               exclude=without_media,
                               theme_name=f'4.44 Active - Pruebas {VERSION}')
    assert parallel.stat().st_size < UPLOAD_LIMIT
    print(f'Separate test installer: {parallel.name} ({parallel.stat().st_size} bytes)')

    # Use after the original product media has been migrated to WordPress uploads.
    # Keeping this in another folder preserves both preceding installed themes.
    editor = write_theme_zip(f'active444-editor-{VERSION}.zip', 'active444-editor',
                             exclude=('assets/imagenes/',),
                             theme_name='4.44 Active - Administrable')
    assert editor.stat().st_size < UPLOAD_LIMIT
    print(f'Post-migration theme: {editor.name} ({editor.stat().st_size} bytes)')


if __name__ == '__main__':
    main()
