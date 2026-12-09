"""Offline project checks shared by developers and GitHub Actions (stdlib only)."""
from pathlib import Path
import argparse
import ast
import hashlib
import json
import re
import shutil
import subprocess
import sys
import zipfile

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--docker-php', action='store_true', help='Use php:8.2-cli through Docker instead of local PHP')
parser.add_argument('--artifacts-only', action='store_true', help='Check the output of build_wordpress.py without repeating source tests')
args = parser.parse_args()


def require(condition, message):
    if not condition:
        raise SystemExit('ERROR: ' + message)


def run(command):
    print('+ ' + ' '.join(command), flush=True)
    subprocess.run(command, cwd=ROOT, check=True)


def tracked_files():
    result = subprocess.run(['git', 'ls-files', '-z'], cwd=ROOT, capture_output=True)
    if result.returncode == 0 and result.stdout:
        return [ROOT / name.decode('utf-8') for name in result.stdout.split(b'\0') if name]
    # Source-only fallback for a downloadable handoff without .git metadata.
    candidates = list(ROOT.iterdir())
    for folder in ('web', 'datos', 'wordpress', 'tools', 'docs', 'postman', '.github'):
        candidates.extend((ROOT / folder).rglob('*'))
    return [p for p in candidates if p.is_file() and '__pycache__' not in p.parts
            and not p.name.startswith('SESION-')]


def php(command):
    if args.docker_php:
        require(shutil.which('docker'), 'Docker no está instalado.')
        run(['docker', 'run', '--rm', '-v', f'{ROOT}:/work:ro', '-w', '/work',
             'php:8.2-cli', 'php', *command])
    else:
        require(shutil.which('php'), 'Instala PHP 8.2+ o usa --docker-php.')
        run(['php', *command])


if not args.artifacts_only:
    files = tracked_files()
    for path in files:
        if path.suffix == '.py':
            ast.parse(path.read_text(encoding='utf-8-sig'), filename=str(path))
        elif path.suffix == '.json':
            json.loads(path.read_text(encoding='utf-8-sig'))
    print('Python y JSON: sintaxis válida.')

    products = json.loads((ROOT / 'web' / 'productos.json').read_text(encoding='utf-8'))
    ids = set()
    image_count = 0
    for product in products:
        require(product['id'] not in ids, 'ID de producto duplicado en la referencia histórica.')
        ids.add(product['id'])
        paths = [product['imagenPrincipal'], *product['galeriaImagenes']]
        paths.extend(image['archivo'] for image in product['imagenes'])
        paths.extend(path for variant in product['variantes'] for path in variant['imagenes'])
        for relative in paths:
            path = (ROOT / 'web' / relative).resolve()
            require(path.is_relative_to(ROOT / 'web' / 'imagenes') and path.is_file(), f'Foto ausente o inválida: {relative}')
            image_count += 1
    print(f'Referencia histórica: {len(products)} prendas; {image_count} referencias de foto válidas.')

    for path in files:
        if path.suffix != '.md':
            continue
        for link in re.findall(r'\]\(([^)]+)\)', path.read_text(encoding='utf-8')):
            if link.startswith(('https://', 'http://', '#', '/', 'mailto:')):
                continue
            target = (path.parent / link.split('#')[0]).resolve()
            require(target.exists(), f'Enlace local roto en {path.relative_to(ROOT)}: {link}')
    print('Enlaces Markdown locales: válidos.')

    # Detect concrete credential formats without printing any candidate value.
    patterns = [r'-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----',
                r'\bgh[pousr]_[A-Za-z0-9]{25,}', r'\bgithub_pat_[A-Za-z0-9_]{30,}',
                r'\b(?:AKIA|ASIA)[A-Z0-9]{16}\b', r'\b(?:ck|cs)_[a-f0-9]{40}\b']
    for path in files:
        if path.suffix not in ('.py', '.php', '.js', '.json', '.yaml', '.yml', '.md', '.html', '.txt'):
            continue
        text = path.read_text(encoding='utf-8-sig')
        require(not any(re.search(pattern, text) for pattern in patterns),
                f'Posible credencial en {path.relative_to(ROOT)}; revisar en privado.')
    print('Formatos de credenciales conocidos: sin coincidencias. Esta revisión no garantiza ausencia de secretos.')

    require(shutil.which('node'), 'Instala Node 20+ para validar JavaScript.')
    for path in sorted([*(ROOT / 'web' / 'js').rglob('*.js'), *(ROOT / 'wordpress' / 'editor').glob('*.js')]):
        run(['node', '--check', path.relative_to(ROOT).as_posix()])
    run(['node', 'tools/test_checkout.js'])
    run(['node', 'tools/test_municipios.js'])
    run(['node', 'tools/test_shipping.js'])
    run(['node', 'tools/test_cart.js'])
    for path in sorted((ROOT / 'wordpress').rglob('*.php')):
        php(['-l', path.relative_to(ROOT).as_posix()])
    php(['tools/test_catalog.php'])
    php(['tools/test_shipping.php'])
else:
    style = (ROOT / 'dist/active444/style.css').read_text(encoding='utf-8')
    version = re.search(r'^Version:\s*(.+)$', style, re.M).group(1).strip()
    for path in sorted((ROOT / 'dist/active444').rglob('*.php')):
        php(['-l', path.relative_to(ROOT).as_posix()])
    for filename, prefix, small in (
        (f'active444-{version}.zip', 'active444/', False),
        (f'active444-editor-{version}.zip', 'active444-editor/', True),
        (f'active444-pruebas-{version}-installer.zip', 'active444-pruebas/', True),
    ):
        path = ROOT / 'dist' / filename
        require(path.is_file(), f'Paquete ausente: {filename}')
        require(not small or path.stat().st_size < 2_000_000, f'Paquete supera 2 MB: {filename}')
        with zipfile.ZipFile(path) as archive:
            require(archive.testzip() is None, f'ZIP corrupto: {filename}')
            names = archive.namelist()
            require(all(name.startswith(prefix) and '..' not in Path(name).parts for name in names), 'Ruta inesperada en ZIP.')
            expected = ['index.php', 'parts/hero.php', 'parts/coleccion.php', 'parts/marca.php']
            expected += [p.relative_to(ROOT / 'wordpress').as_posix()
                         for p in (ROOT / 'wordpress/editor').iterdir() if p.is_file()]
            expected += [p.relative_to(ROOT / 'wordpress').as_posix()
                         for p in (ROOT / 'wordpress').rglob('*.php')]
            expected += ['assets/' + p.relative_to(ROOT / 'web').as_posix()
                         for p in (ROOT / 'web' / 'js').rglob('*.js')]
            for name in expected:
                require(prefix + name in names, f'Falta {name} en {filename}')
        path.with_suffix('.zip.sha256').write_text(hashlib.sha256(path.read_bytes()).hexdigest() + '  ' + filename + '\n')
    print('Plantillas y paquetes: válidos; SHA-256 generados.')
print('Comprobaciones completadas sin contactar WordPress.')
