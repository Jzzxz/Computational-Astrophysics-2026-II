"""Exporta la copia reproducible del notebook y SQLite para la web estática."""
import csv
import hashlib
import json
import math
import re
import sqlite3
import statistics
import sys
from pathlib import Path

base = Path(__file__).resolve().parent
source = Path(sys.argv[1]) if len(sys.argv) > 1 else base.parent / 'Exoplanetas'
dist = base / 'dist'
tables = source / 'tablas'


def table(name):
    with (tables / f'{name}.csv').open(encoding='utf-8', newline='') as file:
        return list(csv.DictReader(file))


def quantile(values, fraction):
    ordered = sorted(values)
    index = fraction * (len(ordered) - 1)
    a, b = math.floor(index), math.ceil(index)
    return ordered[a] + (index - a) * (ordered[b] - ordered[a])


def numeric(rows, text=()):
    return [{k: (v if k in text else float(v) if v else None) for k, v in row.items()}
            for row in rows]


def log_radius(mass, model):
    x = math.log10(mass)
    return (model['b'] + model['s1'] * x +
            (model['s2'] - model['s1']) * max(0, x - math.log10(model['Mb'])))


with sqlite3.connect(f'{(source / "astro_project.db").resolve().as_uri()}?mode=ro', uri=True) as db:
    db.row_factory = sqlite3.Row
    assert db.execute('PRAGMA integrity_check').fetchone()[0] == 'ok'
    assert not db.execute('PRAGMA foreign_key_check').fetchall()
    fields = 'nombre estrella metodo anio P a M R T tipo Ms em er ajuste r_pub origen_m'.split()
    catalog = [list(row) for row in db.execute(f'SELECT {", ".join(fields)} FROM catalogo ORDER BY nombre')]
    counts = dict(db.execute("SELECT name, 0 FROM sqlite_master WHERE type='table'"))
    counts = {name: db.execute(f'SELECT COUNT(*) FROM "{name}"').fetchone()[0] for name in counts}
    query = 'SELECT nombre,M,R,estrella FROM catalogo WHERE ajuste=1 AND M BETWEEN ? AND ? ORDER BY M'
    sql_results = [dict(row) for row in db.execute(query, (.8, 1.2))]
    plan = [row['detail'] for row in db.execute('EXPLAIN QUERY PLAN ' + query, (.8, 1.2))]
    dictionary = [dict(row) for row in db.execute('SELECT * FROM diccionario ORDER BY campo')]

original = (source / 'explorador.html').read_text(encoding='utf-8')
models = json.JSONDecoder().raw_decode(re.search(r'const data\s*=\s*', original) and original[re.search(r'const data\s*=\s*', original).end():])[0]['models']
predictions = numeric(table('predicciones'), ('nombre', 'estrella'))
predictions = [{k: row[k] for k in ('nombre', 'M', 'grupo', 'simple', 'tramos')} for row in predictions]
provenance = json.loads((source / 'datos/procedencia.json').read_text())
assert hashlib.sha256((source / 'datos/raw_data.csv').read_bytes()).hexdigest() == provenance['sha256']
assert len(catalog) == 6032 and sum(row[13] for row in catalog) == 1479
assert len([row for row in catalog if row[14] and row[4] and row[7]]) == 4542
assert len([row for row in catalog if row[14] and row[9] and row[7]]) == 1171
assert len(predictions) == 1479 and len({row['nombre'] for row in predictions}) == 1479
assert all(len({row['grupo'] for row in predictions if row['nombre'] in names}) == 1
           for names in ({row[0] for row in catalog if row[1] == star and row[13]}
                         for star in {row[1] for row in catalog if row[13]}))
bootstrap = numeric(table('bootstrap'))
assert len(bootstrap) == 500
minx, maxx = [func(math.log10(row['M']) for row in predictions) for func in (min, max)]
band = []
for i in range(250):
    mass = 10**(minx + i * (maxx - minx) / 249)
    values = [log_radius(mass, model) for model in bootstrap]
    band.append([mass, 10**quantile(values, .025), 10**quantile(values, .975)])

bins = []
cuts = [quantile([row['M'] for row in predictions], i / 10) for i in range(11)]
for i, (start, end) in enumerate(zip(cuts, cuts[1:])):
    group = [row for row in predictions if (row['M'] >= start if i == 0 else row['M'] > start) and row['M'] <= end]
    if not group:
        continue
    bins.append([len(group), statistics.median(row['M'] for row in group)] + [
        [quantile([row[key] for row in group], q) for q in (.16, .5, .84)]
        for key in ('simple', 'tramos')
    ])
assert sum(row[0] for row in bins) == 1479
corr = numeric(table('pearson_log'), ('',))
orb = numeric(table('kepler'), ('nombre',))
kepler = [quantile([abs(row['desvio_pct']) for row in orb], q) for q in (.5, .9)]
payload = {
    'fields': fields, 'catalog': catalog, 'models': models, 'bootstrap': bootstrap, 'band': band,
    'predictions': predictions, 'bins': bins, 'orb': orb, 'kepler': kepler,
    'selection': numeric(table('seleccion'), ('paso',)),
    'methods': numeric(table('metodos'), ('metodo',)),
    'validation': numeric(table('validacion'), ('grupo',)),
    'intervals': numeric(table('intervalos'), ('parametro',)),
    'temperatures': numeric(table('temperatura'), ('zona',)),
    'spectra': numeric(table('espectros'), ('tipo',)),
    'corr': [list(row.values())[1:] for row in corr],
    'query': query, 'sqlResults': sql_results, 'plan': plan, 'counts': counts, 'dictionary': dictionary,
    'schema': (source / 'datos/esquema.sql').read_text().strip(),
    'adql': (source / 'datos/consulta.adql').read_text().strip(),
    'provenance': provenance,
}
output = json.dumps(payload, separators=(',', ':'), ensure_ascii=False, allow_nan=False)
(dist / 'datos.js').write_text('window.ATLAS = ' + output + ';\n', encoding='utf-8')
extra = json.loads((source / 'tablas/validacion_ampliada.json').read_text())
(dist / 'validacion.js').write_text('window.PRUEBAS = ' + json.dumps(extra) + ';\n', encoding='utf-8')
print(f'{len(catalog)} registros, {len(predictions)} predicciones retenidas y {len(bootstrap)} réplicas.')

physical = json.loads((source / 'tablas/evidencia_fisica.json').read_text())
(dist / 'evidencia.js').write_text('window.EVIDENCIA_FISICA = ' + json.dumps(physical, ensure_ascii=False) + ';\n', encoding='utf-8')
