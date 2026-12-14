"""Reproduce la copia congelada desde cero en un kernel nuevo y una carpeta temporal."""
from pathlib import Path
import json, shutil, sqlite3, tempfile
import nbformat
from nbclient import NotebookClient

def main():
    """La prueba no modifica el cuaderno ni la base de trabajo."""
    base=Path(__file__).resolve().parent
    nb=nbformat.read(base/'notebook.ipynb',as_version=4)
    nbformat.validate(nb)
    with tempfile.TemporaryDirectory() as tmp:
        root=Path(tmp)
        for rel in ('datos/raw_data.csv','material/explorador_base.html','material/validacion_ampliada.py','material/evidencia_fisica.py'):
            (root/rel).parent.mkdir(exist_ok=True)
            shutil.copy2(base/rel,root/rel)
        for cell in nb.cells:
            if cell.cell_type=='code':
                cell.outputs=[]
                cell.execution_count=None
        NotebookClient(nb,timeout=600,kernel_name='python3',allow_errors=False,
                       resources={'metadata':{'path':str(root)}}).execute()
        nbformat.validate(nb)
        db=sqlite3.connect(root/'astro_project.db')
        try:
            assert db.execute('PRAGMA integrity_check').fetchone()==('ok',)
            assert not db.execute('PRAGMA foreign_key_check').fetchall()
            assert db.execute('SELECT COUNT(*),SUM(ajuste) FROM catalogo').fetchone()==(6032,1479)
        finally:
            db.close()
        assert len(list((root/'figuras').glob('*.pdf')))==10
        assert (root/'dashboard.pdf').is_file() and (root/'explorador.html').is_file()
        extra = json.loads((root/'tablas/validacion_ampliada.json').read_text())
        cutoff = next(row for row in extra['temporal'] if row['cutoff']==2023)
        assert cutoff['test']==332 and cutoff['test_hosts']==303
        assert abs(cutoff['gain']-29.0924)<1e-3
        physics = json.loads((root/'tablas/evidencia_fisica.json').read_text())
        assert abs(physics['global']['rmse_fijo'] - .1918669)<1e-6
        assert sum(x['n'] for x in physics['masa'])==1479
        print('Ejecución completa en un kernel nuevo. Base, figuras y controles verificados.')
if __name__=='__main__':
    main()
