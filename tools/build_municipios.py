"""Genera web/js/commerce/municipios.js con los municipios de Colombia por departamento.

Fuente: DIVIPOLA del DANE, publicada en datos.gov.co (conjunto gdxc-w37w).
Uso (ejecución manual, con red): python tools/build_municipios.py
El resultado se versiona; check_project.py no contacta la red.
"""
import json
import urllib.request
from pathlib import Path

URL = ('https://www.datos.gov.co/resource/gdxc-w37w.json'
       '?$limit=2000&$select=cod_dpto,dpto,cod_mpio,nom_mpio,tipo_municipio')
OUT = Path(__file__).resolve().parents[1] / 'web/js/commerce/municipios.js'

# Código DANE del departamento -> código de estado de WooCommerce.
STATES = {
    '05': 'CO-ANT', '08': 'CO-ATL', '11': 'CO-DC', '13': 'CO-BOL', '15': 'CO-BOY',
    '17': 'CO-CAL', '18': 'CO-CAQ', '19': 'CO-CAU', '20': 'CO-CES', '23': 'CO-COR',
    '25': 'CO-CUN', '27': 'CO-CHO', '41': 'CO-HUI', '44': 'CO-LAG', '47': 'CO-MAG',
    '50': 'CO-MET', '52': 'CO-NAR', '54': 'CO-NSA', '63': 'CO-QUI', '66': 'CO-RIS',
    '68': 'CO-SAN', '70': 'CO-SUC', '73': 'CO-TOL', '76': 'CO-VAC', '81': 'CO-ARA',
    '85': 'CO-CAS', '86': 'CO-PUT', '88': 'CO-SAP', '91': 'CO-AMA', '94': 'CO-GUA',
    '95': 'CO-GUV', '97': 'CO-VAU', '99': 'CO-VID',
}
SMALL = {'de', 'del', 'la', 'las', 'los', 'el', 'y', 'e'}


def title(name):
    words = name.lower().split(' ')
    text = ' '.join(w if i and w in SMALL else w[:1].upper() + w[1:] for i, w in enumerate(words))
    return text.replace('D.c.', 'D.C.')


def main():
    with urllib.request.urlopen(URL, timeout=60) as response:
        rows = json.load(response)
    by_state = {}
    for row in rows:
        if row['tipo_municipio'] not in ('Municipio', 'Isla'):
            continue
        by_state.setdefault(STATES[row['cod_dpto']], []).append(title(row['nom_mpio'].strip()))
    data = {code: sorted(set(names), key=lambda n: n.lower()) for code, names in sorted(by_state.items())}
    body = json.dumps(data, ensure_ascii=False, separators=(',', ':'))
    OUT.write_text(
        '// Municipios de Colombia por departamento (códigos de estado de WooCommerce).\n'
        '// Fuente: DIVIPOLA, DANE (datos.gov.co, conjunto gdxc-w37w). Generado por tools/build_municipios.py.\n'
        f'A444.municipios = {body};\n',
        encoding='utf-8',
    )
    print(f'{sum(len(v) for v in data.values())} municipios en {len(data)} departamentos')


if __name__ == '__main__':
    main()
