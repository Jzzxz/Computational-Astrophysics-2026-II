-- parámetros ()
SELECT metodo,COUNT(*) n,COUNT(P) con_P,MIN(P) min_d,AVG(P) media_d,MAX(P) max_d,
 COUNT(CASE WHEN r_pub=1 THEN R END) con_R,SUM(ajuste) aptos,
 100.0*AVG(ajuste) pct_aptos FROM catalogo GROUP BY metodo ORDER BY n DESC;

-- parámetros (0.8, 1.2)
SELECT nombre,M,R,estrella FROM catalogo WHERE ajuste=1 AND M BETWEEN ? AND ? ORDER BY M;

-- parámetros (0.8, 1.2)
EXPLAIN QUERY PLAN SELECT nombre,M,R,estrella FROM catalogo WHERE ajuste=1 AND M BETWEEN ? AND ? ORDER BY M;

-- parámetros ()
WITH RECURSIVE y(t) AS (SELECT MIN(anio) FROM planeta UNION ALL
 SELECT t+1 FROM y WHERE t<(SELECT MAX(anio) FROM planeta)),
 f AS (SELECT metodo_id,anio,COUNT(*) n FROM planeta GROUP BY metodo_id,anio)
 SELECT t,m.metodo,COALESCE(n,0) nuevos,
 SUM(COALESCE(n,0)) OVER(PARTITION BY m.id ORDER BY t ROWS UNBOUNDED PRECEDING) acumulado
 FROM y CROSS JOIN metodo m LEFT JOIN f ON f.metodo_id=m.id AND f.anio=t ORDER BY t,m.id;

-- parámetros ()
SELECT nombre,estrella,anio,metodo,P,a,M,R,T,zona,tipo,Ms,n_est,em,er,m_pub,r_pub,ajuste,origen_m FROM catalogo ORDER BY nombre;

-- parámetros ()
SELECT zona,COUNT(*) n,AVG(T) media_K FROM catalogo GROUP BY zona;