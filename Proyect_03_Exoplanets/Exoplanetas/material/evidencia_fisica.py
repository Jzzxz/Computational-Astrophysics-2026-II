"""Referencia de densidad constante y descomposición del error fuera de muestra."""
import csv
import json
from math import log10, sqrt
from pathlib import Path
from statistics import mean, median

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "tablas"


def calcular(registros):
    """Ajusta la referencia física en cada partición sin ver sus radios de prueba."""
    y0 = lambda r: log10(r["R"]) - log10(r["M"]) / 3
    groups = sorted({r["grupo"] for r in registros})
    assert groups == [1, 2, 3, 4, 5]
    resid = []
    for fold in groups:
        train = [r for r in registros if r["grupo"] != fold]
        test = [r for r in registros if r["grupo"] == fold]
        assert not {r["estrella"] for r in train} & {r["estrella"] for r in test}
        intercept = mean(map(y0, train))
        resid.extend({**r, "fijo": y0(r) - intercept} for r in test)

    def resumen(sample, etiqueta):
        stats = {"n": len(sample), "estrellas": len({r["estrella"] for r in sample}),
                 "etiqueta": etiqueta}
        for key in ("fijo", "simple", "tramos"):
            errors = [r[key] for r in sample]
            stats[f"rmse_{key}"] = sqrt(mean(e**2 for e in errors))
            stats[f"mae_{key}"] = mean(map(abs, errors))
            stats[f"mediana_{key}"] = median(errors)
        stats["reduccion"] = 100 * (1 - stats["rmse_tramos"] / stats["rmse_simple"])
        return stats

    fold_results = [resumen([r for r in resid if r["grupo"] == g], f"Grupo {g}") for g in groups]
    bands = [(0, 10, "<10"), (10, 100, "10–<100"), (100, 1000, "100–<1.000"),
             (1000, float("inf"), "≥1.000")]
    bins = [resumen([r for r in resid if lo <= r["M"] < hi], label) for lo, hi, label in bands]
    assert sum(r["n"] for r in bins) == len(resid)
    global_result = resumen(resid, "Global")
    assert abs(global_result["rmse_simple"] - .18796175092309955) < 1e-10
    assert abs(global_result["rmse_tramos"] - .158808852022333) < 1e-10
    return {"global": global_result, "folds": fold_results, "masa": bins}


def guardar(result, path=OUT):
    path = Path(path)
    (path / "evidencia_fisica.json").write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    for name, entries in [("comparacion_por_grupo", result["folds"] + [result["global"]]),
                          ("errores_por_masa", result["masa"])]:
        with (path / f"{name}.csv").open("w", encoding="utf-8", newline="") as stream:
            writer = csv.DictWriter(stream, fieldnames=list(entries[0]))
            writer.writeheader()
            writer.writerows(entries)


if __name__ == "__main__":
    with (OUT / "predicciones.csv").open(encoding="utf-8", newline="") as stream:
        records = [{**r, "grupo": int(r["grupo"]),
                    **{k: float(r[k]) for k in ("M", "R", "simple", "tramos")}}
                   for r in csv.DictReader(stream)]
    result = calcular(records)
    guardar(result)
    print(json.dumps(result, ensure_ascii=False, indent=2))
