"""Organiza nombres de imágenes y referencias sin modificar las fotos."""
import hashlib,json,re,unicodedata
from pathlib import Path
from extraer_catalogo import flight,objects_after

def slug(text):
    s=unicodedata.normalize('NFKD',text).encode('ascii','ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+','-',s).strip('-')

def organizar(root):
    root=Path(root)
    products=json.loads((root/'productos.json').read_text(encoding='utf-8'))
    manifest=json.loads((root/'imagenes-manifiesto.json').read_text(encoding='utf-8'))
    bypath={m['archivo']:m for m in manifest}
    changes={};moves=[];old_hashes={};examples=[]
    for p in products:
        raw=(root/'fuente'/(p['id']+'.html')).read_text(encoding='utf-8')
        detail=next(x for x in objects_after(flight(raw),'product') if isinstance(x,dict) and x.get('id')==p['id'])
        gallery=list(dict.fromkeys([detail['imageUrl']]+detail.get('imageUrls',[])))
        variants=detail.get('variants',[])
        for image in p['imagenes']:
            url=image['urlOriginal'];old=image['archivo']
            related=[v for v in variants if url in v.get('imageUrls',[])]
            names=list(dict.fromkeys(v['name'] for v in related))
            prefix=slug(p['categoria'])+'-'+p['slug']
            if url in gallery:
                n=gallery.index(url)+1
                label='galeria-'+str(n).zfill(2)+('-principal' if image['principal'] else '')
                image['tipo']='galeria'
            else:
                # Se preservan los nombres exactos de las variantes en el JSON.
                label='variante-'+slug('-'.join(names))[:130].rstrip('-')
                image['tipo']='variante'
            image['variantesAsociadas']=names
            image['idsVariantesAsociadas']=[v['id'] for v in related]
            new=(Path(old).parent/(prefix+'-'+label+Path(old).suffix)).as_posix()
            # Una URL puede servir a más de una variante. No se duplican las fotos.
            if new in changes.values() and changes.get(old)!=new:
                new=(Path(new).parent/(Path(new).stem+'-'+str(p['imagenes'].index(image)+1).zfill(2)+Path(new).suffix)).as_posix()
            assert (root/old).is_file(),old
            digest=hashlib.sha256((root/old).read_bytes()).hexdigest()
            assert digest==bypath[old]['sha256'],old
            old_hashes[new]=digest
            changes[old]=new
            if old!=new:
                assert not (root/new).exists(),new
                moves.append((old,new))
            image['archivo']=new
            m=bypath[old];m['archivo']=new;m['tipo']=image['tipo'];m['variantesAsociadas']=names
            if m.get('originalHEIC'):
                oh=m['originalHEIC'];nh='originales-heic/'+Path(new).stem+'.heic'
                if oh!=nh:
                    assert not (root/nh).exists(),nh
                    moves.append((oh,nh));changes[oh]=nh
                m['originalHEIC']=nh
        p['imagenPrincipal']=changes.get(p['imagenPrincipal'],p['imagenPrincipal'])
        p['galeriaImagenes']=[i['archivo'] for i in p['imagenes'] if i['tipo']=='galeria']
        for v in p['variantes']:
            v['imagenes']=[i['archivo'] for i in p['imagenes'] if v['id'] in i['idsVariantesAsociadas']]
        if p['slug']=='freddo':examples=[i['archivo'] for i in p['imagenes']]
    backup=root/'fuente'/'respaldo-antes-de-renombrar'
    backup.mkdir(exist_ok=True)
    for filename in ['productos.json','imagenes-manifiesto.json','LEEME.txt']:
        target=backup/filename
        if not target.exists():target.write_bytes((root/filename).read_bytes())
    for old,new in moves:(root/old).rename(root/new)
    for filename,data in [('productos.json',products),('imagenes-manifiesto.json',manifest),('nombres-imagenes.json',changes)]:
        (root/filename).write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    readme=(root/'LEEME.txt').read_text(encoding='utf-8')
    for old,new in sorted(changes.items(),key=lambda x:-len(x[0])):readme=readme.replace(old,new)
    readme=readme.replace('01 es la principal.','el nombre indica galería, foto principal o variante.')
    note='\nNOMBRES DE LAS FOTOS\nLos nombres incluyen categoría, producto y función: galeria-01-principal, galeria-02 o variante-color-talla.\nLos nombres de variantes proceden del catálogo; no se inventan colores ni ángulos para las fotos generales.\nproductos.json distingue tipo=galeria y tipo=variante; galeriaImagenes contiene solo las fotos visibles de la galería general.\nCada variante incluye sus rutas locales en imagenes. nombres-imagenes.json conserva la equivalencia entre nombres anteriores y nuevos.\n'
    if 'NOMBRES DE LAS FOTOS' not in readme:readme+=note
    (root/'LEEME.txt').write_text(readme,encoding='utf-8')
    for rel,digest in old_hashes.items():assert hashlib.sha256((root/rel).read_bytes()).hexdigest()==digest
    assert len(list((root/'imagenes').rglob('*.jpeg')))==len(manifest)
    print(json.dumps({'productos':len(products),'imagenes':len(manifest),'renombrados':len(moves),'freddo':examples},ensure_ascii=False,indent=2))

if __name__=='__main__':
    import argparse
    ap=argparse.ArgumentParser();ap.add_argument('--dest',default=str(Path(__file__).parent))
    organizar(ap.parse_args().dest)
