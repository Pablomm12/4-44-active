"""Build the reviewable WordPress theme from the local storefront sources."""
from pathlib import Path
import shutil
import zipfile
import hashlib
import json

ROOT=Path(__file__).resolve().parents[1]
SRC=ROOT/'web'
DEST=ROOT/'dist'/'active444'
# Clean only generated paths so deleted source files cannot leak into a release.
if DEST.exists(): shutil.rmtree(DEST)
DEST.mkdir(parents=True,exist_ok=True)
assets=DEST/'assets'
assets.mkdir(exist_ok=True)
for name in ('preview.css','preview-ui.css','commerce.css','preview.js','commerce.js','productos.json'):
    shutil.copy2(SRC/name,assets/name)
for name in ('imagenes','videos','marca'):
    shutil.copytree(SRC/name,assets/name,dirs_exist_ok=True,ignore=shutil.ignore_patterns('.DS_Store','Thumbs.db','.env','*.log','logo-origen.json'))
for name in ('functions.php','native.php','catalog.php','owner.php','media-migration.php','THIRD-PARTY-NOTICES.txt'):
    shutil.copy2(ROOT/'wordpress'/name,DEST/name)
(DEST/'style.css').write_text('/*\nTheme Name: 4.44 Active\nVersion: 1.1.0\nDescription: Catálogo deportivo con carrito WooCommerce y CrezcaPay.\nAuthor: 4.44 Active\nText Domain: active444\n*/\n',encoding='utf-8')
html=(SRC/'index.html').read_text(encoding='utf-8')
start=html.index('  <link rel="stylesheet"')
end=html.index('\n',start)
html=html[:start]+'  <?php wp_head(); ?>'+html[end:]
for prefix in ('marca/','imagenes/','videos/'):
    html=html.replace('src="'+prefix,'src="<?php echo esc_url(get_template_directory_uri()); ?>/assets/'+prefix)
    html=html.replace('poster="'+prefix,'poster="<?php echo esc_url(get_template_directory_uri()); ?>/assets/'+prefix)
html=html.replace('<html lang="es">','<html <?php language_attributes(); ?>>')
html=html.replace('<title>4.44 Active — Encuentra tu ritmo</title>','')
html=html.replace('<body>','<body <?php body_class(); ?>><?php wp_body_open(); ?>')
html=html.replace('</body>','<?php wp_footer(); ?></body>')
html=html.replace('VISTA PREVIA · 4.44 ACTIVE','SPORT, WITH FEELING.')
html=html.replace('Vista previa de diseño.','')
# Bind only named editorial slots; the static preview remains a design reference.
slots = {
    'ROPA DEPORTIVA DE BUCARAMANGA': 'announcement', 'ENCUENTRA TU RITMO': 'tagline',
    'Encuentra<br>tu ritmo.': 'hero_title',
    'Vestidos, faldas, tops y sets para tus partidos de tenis y pádel, el squash y el gimnasio.': 'hero_copy',
    'Explora la colección ': 'hero_button', 'La colección.': 'collection_title',
    'Grandeza, fuerza y feminidad.': 'manifesto_title',
    'Desde Bucaramanga, vestimos tus días de cancha y de entrenamiento.': 'manifesto_copy',
    'Tu energía. Tu momento. Tu ritmo.': 'footer_copy', 'Bucaramanga, Colombia': 'location',
}
for original, key in slots.items():
    assert original in html, f'Editorial slot missing: {key}'
    html=html.replace(original, "<?php active444_owner_text('"+key+"'); ?>")
for original,key in (('https://www.instagram.com/4.44active/','instagram'), ('https://www.facebook.com/4.44active','facebook')):
    html=html.replace('href="'+original+'"', 'href="<?php echo esc_url(active444_owner_value(\''+key+'\')); ?>"')
html=html.replace('href="https://api.whatsapp.com/send?phone=573165730995"', 'href="<?php echo esc_url(\'https://api.whatsapp.com/send?phone=\'.active444_owner_value(\'whatsapp\')); ?>"')
for key,path in (('logo','marca/logo-4-44-active-instagram.jpg'),('video','videos/hero/ai_generated_hero.mp4'),('poster','videos/hero/poster.jpg')):
    html=html.replace('<?php echo esc_url(get_template_directory_uri()); ?>/assets/'+path, "<?php echo esc_url(active444_owner_media('"+key+"','"+path+"')); ?>")
(DEST/'index.php').write_text("<?php if (!defined('ABSPATH')) exit; if (!is_front_page() && !is_home()) {require __DIR__.'/native.php'; return;} ?>\n"+html,encoding='utf-8')
(DEST/'woocommerce.php').write_text("<?php require __DIR__.'/native.php';\n",encoding='utf-8')
parts=ROOT/'dist'/'asset-parts'
if parts.exists(): shutil.rmtree(parts)
parts.mkdir(exist_ok=True)
manifest={}
for path in sorted(list((assets/'imagenes').rglob('*'))+list((assets/'videos').rglob('*'))):
    if not path.is_file(): continue
    data=path.read_bytes()
    digest=hashlib.sha256(data).hexdigest()
    for offset in range(0,len(data),500000):
        name=f'part-{len(manifest):04d}.bin'
        chunk=data[offset:offset+500000]
        (parts/name).write_bytes(chunk)
        manifest[name]={'path':path.relative_to(assets).as_posix(),'offset':offset,'size':len(chunk),'sha256':hashlib.sha256(chunk).hexdigest(),'last':offset+len(chunk)==len(data),'fileSha256':digest}
(DEST/'asset-manifest.json').write_text(json.dumps(manifest),encoding='utf-8')
archive=ROOT/'dist'/'active444-1.1.0.zip'
with zipfile.ZipFile(archive,'w',zipfile.ZIP_DEFLATED) as z:
    for path in sorted(DEST.rglob('*')):
        if path.is_file(): z.write(path,path.relative_to(DEST.parent))
print(f'{archive} ({archive.stat().st_size / 1024 / 1024:.1f} MiB)')
thin=ROOT/'dist'/'active444-installer.zip'
with zipfile.ZipFile(thin,'w',zipfile.ZIP_DEFLATED) as z:
    for path in sorted(DEST.rglob('*')):
        if not path.is_file(): continue
        relative=path.relative_to(DEST).as_posix()
        if relative.startswith(('assets/imagenes/','assets/videos/')): continue
        z.write(path,path.relative_to(DEST.parent))
print(f'Installer: {thin.stat().st_size} bytes; media parts: {len(manifest)}')

# Install beside the existing theme on hosts with a 2 MB upload limit.
# Media is transferred afterward through the existing checked-parts uploader.
parallel = ROOT/'dist'/'active444-pruebas-1.1.0-installer.zip'
with zipfile.ZipFile(parallel, 'w', zipfile.ZIP_DEFLATED) as z:
    for path in sorted(DEST.rglob('*')):
        if not path.is_file(): continue
        relative = path.relative_to(DEST).as_posix()
        if relative.startswith(('assets/imagenes/', 'assets/videos/')): continue
        data = path.read_bytes()
        if relative == 'style.css':
            data = data.replace(b'Theme Name: 4.44 Active\n', b'Theme Name: 4.44 Active - Pruebas 1.1.0\n')
        z.writestr('active444-pruebas/'+relative, data)
assert parallel.stat().st_size < 2_000_000
print(f'Separate test installer: {parallel.name} ({parallel.stat().st_size} bytes)')

# Use after the original product media has been migrated to WordPress uploads.
# Keeping this in another folder preserves both preceding installed themes.
editor = ROOT/'dist'/'active444-editor-1.1.0.zip'
with zipfile.ZipFile(editor, 'w', zipfile.ZIP_DEFLATED) as z:
    for path in sorted(DEST.rglob('*')):
        if not path.is_file(): continue
        relative = path.relative_to(DEST).as_posix()
        if relative.startswith('assets/imagenes/'): continue
        data = path.read_bytes()
        if relative == 'style.css':
            data = data.replace(b'Theme Name: 4.44 Active\n', b'Theme Name: 4.44 Active - Administrable\n')
        z.writestr('active444-editor/'+relative, data)
assert editor.stat().st_size < 2_000_000
print(f'Post-migration theme: {editor.name} ({editor.stat().st_size} bytes)')
