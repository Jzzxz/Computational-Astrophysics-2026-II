"""Integra los scripts, estilos y datos en un HTML que funciona sin conexión."""
from pathlib import Path
import argparse
import re

root = Path(__file__).resolve().parent
dist = root / "dist"
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--solo", action="store_true", help="Quita enlaces a archivos vecinos para distribuir el HTML por separado.")
parser.add_argument("--salida", type=Path, default=root.parent / "Atlas_Exoplanetas.html")
args = parser.parse_args()
html = (dist / "index.html").read_text(encoding="utf-8")
styles = (dist / "estilo.css").read_text(encoding="utf-8")
html = html.replace('<link rel="stylesheet" href="estilo.css">', '<style>\n' + styles + '\n</style>')
layout = 'data-offline="solo"' if args.solo else 'data-layout="raiz"'
html = html.replace('data-layout="fuentes"', layout)
scripts = []
for name in ('datos.js', 'validacion.js', 'graficas.js', 'atlas.js', 'evidencia.js', 'laboratorio.js'):
    tag = f'<script src="{name}" defer></script>'
    assert tag in html
    html = html.replace(tag, '')
    content = (dist / name).read_text(encoding="utf-8")
    safe = re.sub(r'</script', lambda _: r'<\/script', content, flags=re.IGNORECASE)
    scripts.append('<script>\n' + safe + '\n</script>')
assert '</body>' in html
html = html.replace('</body>', '\n'.join(scripts) + '\n</body>')
args.salida.write_text(html, encoding="utf-8")
