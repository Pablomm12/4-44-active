"""Añade filtros y atributos usando exclusivamente los datos del catálogo."""
import json,re,unicodedata
from pathlib import Path

def slug(text):
    return re.sub(r'[^a-z0-9]+','-',unicodedata.normalize('NFKD',text).encode('ascii','ignore').decode().lower()).strip('-')

def organizar_colores(root):
    root=Path(root);file=root/'productos.json'
    products=json.loads(file.read_text(encoding='utf-8'))
    backup=root/'fuente'/'respaldo-antes-de-colores';backup.mkdir(exist_ok=True)
    if not (backup/'productos.json').exists():(backup/'productos.json').write_bytes(file.read_bytes())
    colors={};pending=[]
    for p in products:
        product_colors={}
        p['opcionesVariantes']={}
        for v in p['variantes']:
            attrs={a['name']:a['value'] for a in v.get('atributos',[])}
            v['seleccion']=attrs
            v['color']=attrs.get('Color')
            v['colorId']=slug(v['color']) if v['color'] else None
            v['talla']=attrs.get('Talla')
            v['deporte']=attrs.get('Deporte')
            for k,val in attrs.items():
                p['opcionesVariantes'].setdefault(k,[])
                if val not in p['opcionesVariantes'][k]:p['opcionesVariantes'][k].append(val)
            if v['color']:
                cid=v['colorId'];label=v['color']
                entry=colors.setdefault(cid,{'id':cid,'nombre':label,'nombreOriginal':label,'origen':'atributo Color del catálogo','combinado':'/' in label,'requiereConfirmacion':label.casefold()=='verte','productos':[],'variantes':[]})
                if p['id'] not in entry['productos']:entry['productos'].append(p['id'])
                entry['variantes'].append({'productoId':p['id'],'varianteId':v['id'],'talla':v['talla'],'deporte':v['deporte'],'imagenes':v.get('imagenes',[])})
                product_colors[cid]={'id':cid,'nombre':label}
        p['colores']=list(product_colors.values())
        p['estadoColor']='confirmar_nombre_original' if any(x['nombre'].casefold()=='verte' for x in p['colores']) else ('disponible_en_catalogo' if p['colores'] else 'sin_color_identificado_en_catalogo')
        if not p['colores']:pending.append({'productoId':p['id'],'nombre':p['nombre'],'motivo':'El catálogo solo identifica tallas; no se infiere el color a partir de las fotos.'})
    output=sorted(colors.values(),key=lambda x:x['nombre'].casefold())
    for c in output:c['cantidadProductos']=len(c['productos']);c['cantidadVariantes']=len(c['variantes'])
    for name,data in [('productos.json',products),('colores.json',{'origen':'Atributos Color originales de las variantes de Treinta','colores':output,'productosSinColorIdentificado':pending})]:
        (root/name).write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    readme=root/'LEEME.txt';s=readme.read_text(encoding='utf-8')
    if 'COLORES Y FILTROS' not in s:
        s+='\nCOLORES Y FILTROS\ncolores.json contiene las opciones para filtrar por color y sus productos y variantes asociados.\nproductos.json añade colores y opcionesVariantes por producto; seleccion, color, colorId, talla y deporte por variante.\nLas categorías originales se conservan. Cada combinación mantiene su stock, precio y fotos existentes.\nLos colores compuestos se conservan como opciones únicas (por ejemplo Blanco/azul).\nNo se inventan códigos hexadecimales ni colores para las prendas sin atributo Color.\nEl nombre Verte se conserva como está publicado y se marca para confirmar.\n'
        readme.write_text(s,encoding='utf-8')
    print(json.dumps({'colores':len(output),'productosConColor':sum(bool(p['colores']) for p in products),'productosSinColor':[p['nombre'] for p in pending]},ensure_ascii=False))

if __name__=='__main__':
    import argparse
    ap=argparse.ArgumentParser();ap.add_argument('--dest',default=str(Path(__file__).parent))
    organizar_colores(ap.parse_args().dest)
