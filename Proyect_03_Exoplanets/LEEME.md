# Atlas de exoplanetas

Proyecto 3 · Astrofísica Computacional · OAN · Universidad Nacional de Colombia

**¿Basta una ley de potencia para predecir el radio de un exoplaneta en sistemas estelares que quedaron fuera del ajuste?**

Abre `Atlas_Exoplanetas.html` después de descomprimir el ZIP. El Atlas se ejecuta en el navegador sin conexión. En **Modo exposición** usa los botones o las flechas izquierda y derecha. Escape cierra ese modo.

## Qué contiene el paquete

| Archivo o carpeta | Contenido |
|---|---|
| `Atlas_Exoplanetas.html` | Atlas autónomo con diez figuras, comparación por intervalos, navegación de exposición, laboratorio de radio y densidad y explorador del catálogo |
| `Exoplanetas/notebook.ipynb` | Adquisición, SQLite, exploración, estimación y validación reproducibles |
| `Exoplanetas/astro_project.db` | Base con claves, índices y vista de catálogo |
| `Exoplanetas/datos/` | CSV congelado, ADQL, SQL, esquema, metadatos y huella |
| `Exoplanetas/tablas/` | Validación por anfitrión y año, residuos, análisis de sensibilidad y errores por intervalos de masa |
| `Exoplanetas/figuras/` | Diez figuras originales en PDF y PNG |
| `Exoplanetas/dashboard.pdf` | Panel estático con ocho gráficos |
| `Exoplanetas/report.pdf` | Informe de trabajo con fuente LaTeX en la misma carpeta |
| `Exoplanetas/material/` | Scripts de validación, archivo base del explorador y material editable del informe |
| `Documentacion/` | Nota técnica de validación y fuente LaTeX |
| `Atlas_web/` | Fuentes de la web y utilidades de exportación |
| `MANIFIESTO.sha256` | Identificador de integridad de los archivos del paquete |

## Protocolo y alcance

La copia del 5 de diciembre de 2026 incluye descubrimientos hasta 2025. PSCompPars reúne magnitudes de distintas publicaciones y mantiene referencias por campo. El modelo se ajusta sobre 1.479 planetas de 1.208 anfitriones que pasan los cortes. Los cinco grupos se separan por anfitrión. En cada partición se buscan los nudos exclusivamente en el entrenamiento.

El laboratorio muestra una curva de densidad igual a la terrestre. En la comparación predictiva, la referencia de densidad constante fija la pendiente en 1/3 y ajusta el intercepto en cada entrenamiento. La comparación por bandas de masa agrupa predicciones de los modelos globales. El ensayo temporal es retrospectivo y los resultados describen esta extracción y estas selecciones.

## Reproducir con los datos incluidos

Desde la carpeta raíz, con Python 3.9 o posterior para los scripts auxiliares.

```bash
python3 Exoplanetas/material/validacion_ampliada.py
python3 Exoplanetas/material/evidencia_fisica.py
python3 Atlas_web/exportar.py
python3 Atlas_web/crear_html_autonomo.py
```

Para ejecutar el cuaderno completo, usa Python 3.12 y el archivo de dependencias en `Exoplanetas/`. El cuaderno usa la copia congelada con `LIVE=False`. El procedimiento de instalación y los límites del informe de trabajo se detallan en `Exoplanetas/README.md`.

Fuente principal [NASA Exoplanet Archive, PSCompPars](https://doi.org/10.26133/NEA13).
