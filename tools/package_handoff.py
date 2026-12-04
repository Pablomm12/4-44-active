"""Package the source, documentation and complete theme; omit local secrets/state."""
from pathlib import Path
import zipfile
import hashlib
import subprocess

root=Path(__file__).resolve().parents[1]
target=root/'dist'/'entrega-daniel-444active.zip'
theme_style=(root/'dist'/'active444'/'style.css').read_text(encoding='utf-8')
theme_version=next(line.removeprefix('Version:').strip() for line in theme_style.splitlines() if line.startswith('Version:'))
theme_archive=root/'dist'/f'active444-{theme_version}.zip'
if not theme_archive.is_file():
    raise SystemExit('Genera el ZIP del tema con python tools/build_wordpress.py antes de empaquetar la entrega.')
# Include precisely the reviewed source tree, never ignored local backups or notes.
tracked=subprocess.run(['git','ls-files','-z'],cwd=root,capture_output=True)
if tracked.returncode != 0 or not tracked.stdout:
    raise SystemExit('Empaqueta desde el clon Git del proyecto para incluir solo archivos versionados.')
files=[root/name.decode('utf-8') for name in tracked.stdout.split(b'\0') if name]
files.append(theme_archive)
editor_archive=root/'dist'/f'active444-editor-{theme_version}.zip'
if editor_archive.is_file(): files.append(editor_archive)
with zipfile.ZipFile(target,'w',zipfile.ZIP_DEFLATED) as archive:
    for p in sorted(set(files)):
        archive.write(p,Path('tienda-4Active')/p.relative_to(root))
with zipfile.ZipFile(target) as archive:
    assert archive.testzip() is None
    names=archive.namelist()
    assert 'tienda-4Active/docs/historico/HANDOFF-DANIEL.md' in names
    assert 'tienda-4Active/docs/GUIA-MANTENIMIENTO.md' in names
    assert 'tienda-4Active/docs/evidencias/publication-verification.json' in names
    assert f'tienda-4Active/dist/{theme_archive.name}' in names
digest=hashlib.sha256(target.read_bytes()).hexdigest()
target.with_suffix('.zip.sha256').write_text(digest+'  '+target.name+'\n')
print(f'{target}\n{len(files)} files, {target.stat().st_size/1024/1024:.1f} MiB; ZIP integrity verified')
