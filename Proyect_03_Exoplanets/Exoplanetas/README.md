# ¿Basta una ley de potencia para describir el radio de un exoplaneta?

Astrofísica Computacional · OAN · Universidad Nacional de Colombia · 2026-II · Proyecto 3, opción D.

**Estado.** El cálculo y las figuras corresponden a datos reales. El cuaderno y el informe son materiales de trabajo. La página 9 del enunciado exige interpretación y razonamiento propios, demostrables en defensa oral. Revisa el código, escribe tu discusión y conserva una declaración fiel de la ayuda utilizada. Falta la publicación en GitHub.

## Versión mejorada

Abre el Atlas interactivo en la carpeta superior para exponer. Se añadieron la validación retrospectiva por año de descubrimiento y el remuestreo pareado del error. La última sección del cuaderno reproduce ambos cálculos. Conserva `material/validacion_ampliada.py` junto al cuaderno. Los resultados se guardan en `tablas/validacion_temporal.csv` y `tablas/validacion_ampliada.json`. La nota técnica está en la carpeta `Documentacion`. La última sección del cuaderno compara una referencia física de pendiente 1/3 con una potencia y con dos tramos.

## Cómo abrirlo

1. Descomprime la carpeta completa. Abre `explorador.html` en Safari, Firefox o Chrome. Funciona sin conexión. Selecciona la muestra, mueve el deslizador y pulsa un planeta. La segunda pestaña permite recorrer las diez figuras con las flechas.
2. Consulta `dashboard.pdf` para ver ocho paneles juntos. En `figuras/` hay diez gráficos independientes en PDF y PNG.
3. Abre `notebook.ipynb` en VS Code o Jupyter. Las salidas están incluidas. No se necesita descargar datos para repetir la ejecución de referencia.
4. Consulta `report.pdf` y la nota de validación en la carpeta `Documentacion`.

## Reproducción en macOS o Linux

Desde la carpeta que contiene este archivo, con Python 3.12 instalado, ejecuta

```bash
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python -m ipykernel install --prefix "$VIRTUAL_ENV" --name python3 --display-name "Python 3 · Exoplanetas"
python verificar.py
python -m jupyter lab notebook.ipynb
```

En Windows crea el entorno con `py -3.12 -m venv .venv`, actívalo con `.venv\Scripts\Activate.ps1` y usa `--prefix "$env:VIRTUAL_ENV"` en PowerShell. En VS Code selecciona el intérprete de ese entorno y ejecuta todas las celdas desde un kernel reiniciado. La primera instalación necesita internet. No instales sqlite3 con pip. Usa SQLite 3.25 o superior.

**Qué se verificó durante la preparación.** Se descargó la consulta TAP de la NASA en CSV. Se ejecutaron en orden las celdas Python de la copia local en un proceso limpio con captura de texto y figuras, Python 3.12, NumPy 1.26.4, pandas 2.3.3 y Matplotlib 3.11.2. Se verificaron integridad, relaciones, conteos, predicciones y figuras. No se dispuso aquí de un kernel Jupyter ni del cliente Astroquery instalado. El archivo de dependencias propone una instalación compatible, con Matplotlib 3.10.7. La prueba adicional `verificar.py` lanza un kernel real con nbclient y reconstruye las salidas en una carpeta temporal sin reutilizar la base. Ejecútala en el entorno de entrega.

## Datos y actualización

La consulta en `datos/consulta.adql` selecciona PSCompPars hasta el año de descubrimiento 2025. La copia del 5 de diciembre de 2026 conserva las 6.090 filas originales. Es una vista retrospectiva. Las revisiones del archivo pueden cambiar incluso los años ya cerrados. La huella SHA-256 está en `datos/procedencia.json`. Conserva el CSV sin editar ni convertir saltos de línea.

Con `LIVE=False`, el cuaderno lee la copia, reconstruye la base y sobrescribe las figuras y tablas generadas. Con `LIVE=True`, consulta la NASA mediante Astroquery, escribe en `actualizacion/` y mantiene la copia de referencia. La extracción en vivo no se ejecutó durante la preparación. Si la usas, revisa cambios de esquema, conteos, etiquetas y resultados. Actualiza los párrafos numéricos, las fechas y el informe antes de mezclar versiones. Vuelve a False para verificar la copia incluida.

La base contiene las tablas anfitrion, metodo, planeta, solucion, diccionario y metadata, y la vista catalogo. Las columnas M y R del censo pueden incluir valores derivados. Para el ajuste usa `WHERE ajuste=1`. El CSV original conserva banderas y errores asimétricos. Las consultas con signos de interrogación en `datos/consultas.sql` se ejecutan desde Python con los parámetros indicados en el comentario anterior. Las tablas de resultados están en `tablas/`. En predicciones.csv, simple y tramos son residuos en dex. Recupera cada predicción con R / 10 elevado al residuo, es decir, `R / (10**residuo)`.

## Correspondencia con los seis criterios

| Criterio | Dónde revisarlo |
|---|---|
| Adquisición y base | Etapas 1 y 2, consulta, huella, cortes, diccionario, índices y pruebas de integridad |
| SQL y pandas | Etapa 3, uniones, parámetros, plan de consulta, CTE recursiva y sumas de ventana |
| Visualización | Etapa 4, panel A–H, controles I–J y explorador |
| Interpretación | Preguntas por figura, ecuaciones, referencias y resultados. Escribe tu lectura personal |
| Reproducibilidad | Copia local, semilla, funciones, dependencias, verificaciones y prueba en kernel nuevo |
| Comunicación | Informe de cinco páginas, pies de figura y bibliografía. Completa la discusión |

## Antes de entregar

- Añade tu nombre al cuaderno y al campo Autor de `material/discusion.tex`. Sustituye las preguntas de discusión del cuaderno por tu razonamiento. Redacta tres a cinco conclusiones y una prueba posterior. Comprueba las referencias que cites.
- En `material/discusion.tex` escribe tus párrafos en Seleccion, Modelo y Conclusiones, quitando el comando pend de cada uno. Actualiza Estado. Si usas porcentajes en LaTeX escribe `\%`. Compila desde esta carpeta con `latexmk -pdf report.tex` o sube el proyecto a Overleaf, selecciona report.tex como principal y usa pdfLaTeX. Verifica que el PDF siga teniendo entre tres y cinco páginas. El informe es opcional según la lista de entregables.
- Ejecuta el cuaderno de arriba abajo, guarda las salidas y revisa el ZIP final. Incluye como mínimo notebook.ipynb, astro_project.db, requirements.txt, datos/raw_data.csv y material/explorador_base.html. Conserva también el panel, las figuras, los datos de procedencia y el informe revisado si lo presentas.
- El enunciado pide subir el trabajo a GitHub antes del plazo anunciado. En tu repositorio del curso puedes usar una carpeta Project_03_Exoplanets. Comprueba en GitHub que la copia incluya los archivos de apoyo y que el cuaderno abra. No se publicó ni se envió nada durante la preparación.

Fuente principal [NASA Exoplanet Archive, PSCompPars](https://doi.org/10.26133/NEA13). El cuaderno contiene créditos, referencias y detalles del software.
