
CREATE TABLE metadata(key TEXT PRIMARY KEY,value TEXT NOT NULL);
CREATE TABLE diccionario(campo TEXT PRIMARY KEY,descripcion TEXT NOT NULL);
CREATE TABLE anfitrion(id INTEGER PRIMARY KEY, estrella TEXT UNIQUE NOT NULL);
CREATE TABLE metodo(id INTEGER PRIMARY KEY, metodo TEXT UNIQUE NOT NULL);
CREATE TABLE planeta(nombre TEXT PRIMARY KEY, estrella_id INTEGER NOT NULL REFERENCES anfitrion,
 metodo_id INTEGER NOT NULL REFERENCES metodo, anio INTEGER NOT NULL CHECK(anio<=2025));
CREATE TABLE solucion(nombre TEXT PRIMARY KEY REFERENCES planeta(nombre),
 P REAL CHECK(P>0), a REAL CHECK(a>0), M REAL CHECK(M>0), R REAL CHECK(R>0), T REAL CHECK(T>0),
 espectro TEXT,tipo TEXT, Ms REAL, n_est INTEGER, transita INTEGER, origen_m TEXT,
 ref_m TEXT,ref_r TEXT,em REAL,er REAL,m_pub INTEGER,r_pub INTEGER,ajuste INTEGER CHECK(ajuste IN (0,1)));
CREATE INDEX por_metodo_anio ON planeta(metodo_id,anio);
CREATE INDEX por_estrella ON planeta(estrella_id);
CREATE INDEX por_masa ON solucion(ajuste,M);
CREATE VIEW catalogo AS SELECT p.anio,h.estrella,m.metodo,s.*,
 CASE WHEN T IS NULL THEN NULL WHEN T<273 THEN 'Fría' WHEN T<373 THEN 'Templada' ELSE 'Caliente' END AS zona
 FROM planeta p JOIN anfitrion h ON h.id=p.estrella_id JOIN metodo m ON m.id=p.metodo_id
 JOIN solucion s ON s.nombre=p.nombre;
