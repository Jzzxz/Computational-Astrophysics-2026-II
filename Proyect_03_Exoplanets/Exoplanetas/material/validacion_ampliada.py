"""Validación retrospectiva por anfitrión y remuestreo pareado.

Se puede ejecutar por separado desde la copia congelada del proyecto.
Usa solo la biblioteca estándar.
"""
from collections import defaultdict
from csv import DictReader, DictWriter
from math import log10, sqrt
from pathlib import Path
from random import Random
from statistics import mean
import json
import sqlite3

def linear_quantile(sorted_values, probability):
    index = (len(sorted_values) - 1) * probability
    low = int(index)
    high = min(low + 1, len(sorted_values) - 1)
    return sorted_values[low] + (index - low) * (sorted_values[high] - sorted_values[low])


def predictors(train):
    """Centra las dos bases y resuelve OLS por las ecuaciones normales 2×2."""
    x = [log10(row["M"]) for row in train]
    y = [log10(row["R"]) for row in train]
    mx, my = mean(x), mean(y)
    xc = [z - mx for z in x]
    yc = [z - my for z in y]
    xx = sum(z*z for z in xc)
    xy = sum(a*b for a, b in zip(xc, yc))
    slope = xy/xx
    simple = (my - slope*mx, slope)
    order = sorted(x)
    lo, hi = [linear_quantile(order, p) for p in (.1, .9)]
    best = None
    for i in range(81):
        k = lo + i*(hi-lo)/80
        h = [max(0, z-k) for z in x]
        mh = mean(h)
        hc = [z-mh for z in h]
        xh = sum(a*b for a, b in zip(xc, hc))
        yh = sum(a*b for a, b in zip(yc, hc))
        hh = sum(z*z for z in hc)
        det = xx*hh-xh*xh
        if det <= 0:
            continue
        s1 = (xy*hh-yh*xh)/det
        ds = (yh*xx-xy*xh)/det
        loss = sum((a-s1*b-ds*c)**2 for a, b, c in zip(yc, xc, hc))
        if best is None or loss < best[0]:
            best = (loss, my-s1*mx-ds*mh, s1, ds, k)
    return simple, best[1:]


def score(test, simple, piece):
    b, s = simple
    b2, s1, ds, k = piece
    u, v = [], []
    for row in test:
        x, y = log10(row["M"]), log10(row["R"])
        u.append(y-b-s*x)
        v.append(y-b2-s1*x-ds*max(0, x-k))
    return [sqrt(mean(a*a for a in r)) for r in (u, v)]


def validar(catalog, predictions):
    """Separa sistemas conocidos de nuevos según el primer hallazgo en el censo."""
    first = {}
    for row in catalog:
        star, year = row["estrella"], row["anio"]
        first[star] = min(first.get(star, year), year)
    sample = [row for row in catalog if row["ajuste"]]
    by_name = {row["nombre"]: row for row in sample}
    assert set(by_name) == {p["nombre"] for p in predictions}
    assert len(by_name) == len(predictions)
    temporal = []
    for cutoff in (2021, 2022, 2023, 2024):
        train = [r for r in sample if r["anio"] < cutoff]
        test = [r for r in sample if first[r["estrella"]] >= cutoff]
        train_hosts = {r["estrella"] for r in train}
        test_hosts = {r["estrella"] for r in test}
        assert train_hosts.isdisjoint(test_hosts)
        assert all(r["anio"] >= cutoff for r in test)
        single, segmented = predictors(train)
        a, b = score(test, single, segmented)
        temporal.append(dict(cutoff=cutoff, train=len(train), train_hosts=len(train_hosts),
                             test=len(test), test_hosts=len(test_hosts),
                             excluded=len(sample)-len(train)-len(test),
                             one=a, two=b, gain=100*(1-b/a), knot=10**segmented[3]))

    grouped = defaultdict(lambda: [0, 0., 0.])
    for p in predictions:
        group = grouped[by_name[p["nombre"]]["estrella"]]
        group[0] += 1
        group[1] += p["simple"]**2
        group[2] += p["tramos"]**2
    stats = list(grouped.values())
    rng = Random(271829)
    gains = []
    for _ in range(2500):
        draw = rng.choices(stats, k=len(stats))
        gains.append(100*(1-sqrt(sum(x[2] for x in draw)/sum(x[1] for x in draw))))
    gains.sort()
    bootstrap = dict(replicas=len(gains), hosts=len(stats),
                     low=linear_quantile(gains, .025), high=linear_quantile(gains, .975))
    result = dict(temporal=temporal, bootstrap=bootstrap)
    return result


def guardar(result, path):
    """Escribe la tabla de cortes y el resultado completo."""
    path = Path(path)
    path.mkdir(parents=True, exist_ok=True)
    rows = result["temporal"]
    with (path / "validacion_temporal.csv").open("w", newline="", encoding="utf-8") as out:
        writer = DictWriter(out, fieldnames=list(rows[0]))
        writer.writeheader()
        writer.writerows(rows)
    (path / "validacion_ampliada.json").write_text(
        json.dumps(result, indent=2) + "\n", encoding="utf-8"
    )


def main():
    base = Path(__file__).resolve().parents[1]
    with sqlite3.connect((base / "astro_project.db").as_uri() + "?mode=ro", uri=True) as db:
        db.row_factory = sqlite3.Row
        catalog = list(db.execute("SELECT nombre,estrella,anio,ajuste,M,R FROM catalogo"))
    with (base / "tablas/predicciones.csv").open(encoding="utf-8", newline="") as source:
        predictions = [
            {**p, "simple": float(p["simple"]), "tramos": float(p["tramos"])}
            for p in DictReader(source)
        ]
    result = validar(catalog, predictions)
    guardar(result, base / "tablas")
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
