"""Extractor del catálogo público 4.44 ACTIVE. Python 3, sin dependencias externas.
Uso: python extraer_catalogo.py --dest carpeta_nueva
"""
import argparse, concurrent.futures, hashlib, json, re, time, unicodedata, urllib.request, urllib.parse
from pathlib import Path
from datetime import datetime, timezone, timedelta
BASE = 'https://catalogo.treinta.co/444active-dde8a2'

def get(url):
    for attempt in range(3):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': '4ActiveCatalogExport/1.0'})
            with urllib.request.urlopen(req, timeout=40) as r:
                data = r.read()
                return data, r.headers.get('Content-Type', '')
        except Exception:
            if attempt == 2: raise
            time.sleep(1 + attempt)

def flight(html):
    result = ''
    for value in re.findall(r'self\.__next_f\.push\((.*?)\)</script>', html):
        try: item = json.loads(value)
        except ValueError: continue
        if len(item) > 1 and isinstance(item[1], str): result += item[1]
    return result

def objects_after(text, key):
    for match in re.finditer(re.escape('"' + key + '":'), text):
        try: yield json.JSONDecoder().raw_decode(text[match.end():])[0]
        except ValueError: continue

def slug(value):
    text = unicodedata.normalize('NFKD', value).encode('ascii','ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', '-', text).strip('-')

def main():
    ap=argparse.ArgumentParser();ap.add_argument('--dest', required=True);ap.add_argument('--cache', help=argparse.SUPPRESS)
    args=ap.parse_args();root=Path(args.dest);root.mkdir(parents=True,exist_ok=True)
    if (root/'productos.json').exists(): raise SystemExit('El destino ya contiene productos.json; utiliza otra carpeta para conservar el resultado previo.')
    raw=root/'fuente';raw.mkdir(exist_ok=True)
    cache=Path(args.cache) if args.cache else None
    html=(cache/'catalogo.html').read_text(encoding='utf-8') if cache else get(BASE)[0].decode('utf-8')
    (raw/'catalogo.html').write_text(html,encoding='utf-8')
    text=flight(html)
    initial=next(x for x in objects_after(text,'initialProducts') if isinstance(x,list))
    cats=next(x for x in objects_after(text,'categories') if isinstance(x,list))
    # Los nombres de categoría se obtienen de las fichas; no se infieren de las fotos.
    if cache:
        listing=json.loads(next(x[2:] for x in (cache/'products-action.txt').read_text(encoding='utf-8').splitlines() if x.startswith('1:')))
    else:
        # La acción es la consulta pública de productos utilizada por el propio catálogo.
        action=None
        for script in re.findall(r'<script src="([^"]+)"',html):
            js=get('https://catalogo.treinta.co'+script)[0].decode()
            match=re.search(r'createServerReference\)\("([a-f0-9]+)".{0,150}"getProductsAction"',js)
            if match: action=match.group(1);break
        if not action: raise RuntimeError('Cambió la implementación del catálogo: no se localizó la consulta paginada.')
        storeid=next(x for x in objects_after(text,'storeId') if isinstance(x,str))
        allproducts=[];page=1
        while True:
            payload=[{'storeId':storeid,'page':page,'limit':100}]
            req=urllib.request.Request(BASE,data=json.dumps(payload).encode(),headers={'Next-Action':action,'Content-Type':'text/plain;charset=UTF-8','Accept':'text/x-component','Origin':'https://catalogo.treinta.co'})
            response=urllib.request.urlopen(req,timeout=40).read().decode()
            listing=json.loads(next(x[2:] for x in response.splitlines() if x.startswith('1:')))
            allproducts.extend(listing['data'])
            if not listing['hasNextPage']: break
            page+=1
        listing={**listing,'data':allproducts}
    products=listing['data']
    assert len({p['id'] for p in products}) == len(products)
    (raw/'listado.json').write_text(json.dumps(listing,ensure_ascii=False,indent=2),encoding='utf-8')
    def detail(p):
        url=BASE+'/product/'+p['id']
        page=(cache/('detail-'+p['id']+'.html')).read_text(encoding='utf-8') if cache else get(url)[0].decode('utf-8')
        (raw/(p['id']+'.html')).write_text(page,encoding='utf-8')
        obj=next(x for x in objects_after(flight(page),'product') if isinstance(x,dict) and x.get('id')==p['id'])
        return p,obj,url
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool: details=list(pool.map(detail,products))
    export=[];jobs=[]
    for listed,p,url in details:
        category=p.get('category') or 'Sin categoría'
        folder=Path('imagenes')/slug(category)/slug(p['name'])
        (root/folder).mkdir(parents=True,exist_ok=True)
        urls=list(dict.fromkeys([p['imageUrl']]+p.get('imageUrls',[])+[u for v in p.get('variants',[]) for u in v.get('imageUrls',[])]))
        images=[]
        for i,u in enumerate(urls,1):
            extension=Path(u.split('?')[0]).suffix.lower() or '.jpg'
            rel=(folder/(str(i).zfill(2)+extension)).as_posix()
            images.append({'urlOriginal':u,'archivo':rel,'principal':i==1})
            jobs.append((u,rel))
        variants=[{'id':v['id'],'nombre':v['name'],'precio':float(v['price']),'stock':v.get('stock'),'atributos':v.get('attributes',[])} for v in p.get('variants',[])]
        export.append({'id':p['id'],'nombre':p['name'],'slug':slug(p['name']),'categoria':category,'categoriaOrigen':'ficha del producto en Treinta','descripcion':p.get('description') or '', 'precio':p['price'],'moneda':'COP','stockCatalogo':listed['stock'],'variantes':variants,'imagenes':images,'imagenPrincipal':images[0]['archivo'],'urlProducto':url})
    def download(job):
        url,rel=job;data,content_type=get(url)
        original_heic = data[4:8] == b'ftyp' and any(x in data[:48] for x in [b'heic',b'heix',b'hevc',b'mif1'])
        original_file = None
        if original_heic:
            original_file = 'originales-heic/' + Path(rel).parent.name + '-' + Path(rel).stem + '.heic'
            (root/'originales-heic').mkdir(exist_ok=True)
            (root/original_file).write_bytes(data)
            proxy = 'https://imgproxy.treinta.co/sig/size:1920:::/quality:90/plain/' + urllib.parse.quote(url,safe='')
            data,content_type=get(proxy)
        if not (data.startswith(b'\xff\xd8\xff') or data.startswith(b'\x89PNG\r\n\x1a\n') or (data[:4]==b'RIFF' and data[8:12]==b'WEBP')): raise ValueError('Contenido de imagen inválido: '+url)
        (root/rel).write_bytes(data)
        return {'archivo':rel,'url':url,'bytes':len(data),'sha256':hashlib.sha256(data).hexdigest(),'contentType':content_type,'originalHEIC':original_file,'conversion': 'Versión compatible servida por imgproxy de Treinta' if original_heic else None}
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool: manifest=list(pool.map(download,jobs))
    for c in cats:
        c['productos']=[p['id'] for p in export if p['categoria']==c['name']];c['cantidad']=len(c['productos'])
    now=datetime.now(timezone(timedelta(hours=-5), 'America/Bogota')).isoformat()
    for name,data in [('productos.json',export),('categorias.json',cats),('imagenes-manifiesto.json',manifest),('resumen.json',{'tienda':'4.44 ACTIVE','fuente':BASE,'extraidoEn':now,'productos':len(export),'imagenes':len(manifest),'categorias':len(cats),'clasificacion':'Categorías originales de las fichas, sin inferencias.'})]:
        (root/name).write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    lines=['4.44 ACTIVE — catálogo extraído','Fuente: '+BASE,'Fecha: '+now,'',f'{len(export)} productos; {len(manifest)} imágenes; {len(cats)} categorías.','', 'ARCHIVOS','productos.json: nombres, precios COP, descripción, variantes, categorías y rutas de imágenes.','categorias.json: categorías originales y productos asociados.','imagenes/: fotos originales organizadas por categoría y producto; 01 es la principal.','imagenes-manifiesto.json: URL de origen, tamaño y SHA-256 de cada descarga.','fuente/: copia del listado y de las fichas consultadas.','extraer_catalogo.py: extractor reproducible con Python 3, sin paquetes externos.','','PARA EL MOCKUP','Usar productos.json e imagenPrincipal como ruta relativa desde esta carpeta.','Las imágenes compatibles se descargan del original. Si el archivo es HEIC, se conserva en originales-heic/ y se usa una versión compatible del imgproxy de Treinta (máximo 1920 px, calidad 90) en imagenes/.','Los precios y existencias son una captura del momento de extracción.','stockCatalogo corresponde al listado; las variantes mantienen su propio stock.','Las categorías se tomaron de cada ficha del catálogo, sin clasificación inventada.','','PRODUCTOS POR CATEGORÍA']
    for c in cats:
        lines += ['',c['name']+' ('+str(c['cantidad'])+')']
        for p in export:
            if p['categoria']==c['name']:lines.append('  '+p['nombre']+' — COP '+format(p['precio'],',').replace(',','.')+' — '+p['imagenPrincipal'])
    (root/'LEEME.txt').write_text('\n'.join(lines)+'\n',encoding='utf-8')
    from organizar_imagenes import organizar
    organizar(root)
    from organizar_colores import organizar_colores
    organizar_colores(root)
    print(json.dumps({'productos':len(export),'imagenes':len(manifest),'categorias':{c['name']:c['cantidad'] for c in cats},'destino':str(root)},ensure_ascii=False))
if __name__=='__main__': main()
