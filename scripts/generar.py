#!/usr/bin/env python3
"""Genera datos.js para Shipped desde mapas trail/1 y repos git.

Uso:
    python3 scripts/generar.py --mapas ./mapas --perfil ./perfil.json \
        --git ./mi-proyecto --git ../otro --dias 365 --salida datos.js

- --mapas   carpeta con archivos .json de formato trail/1 (se ignoran los demás)
- --perfil  JSON con nombre, rol, ciudad, frentes, tesis, foco (opcional)
- --git     ruta de un repo a escanear; se puede repetir
- --dias    ventana hacia atrás para los commits (por defecto 365)
"""
import argparse
import datetime as dt
import json
import os
import subprocess
import sys
from collections import Counter

CAMPOS = ("nombre", "rol", "ciudad", "frentes", "tesis", "foco")


IGNORAR_DIRS = {"respaldos", "backups", ".git", "node_modules", "entregas"}


def leer_mapas(carpeta):
    """Devuelve un tablero por clave; si hay copias, gana la más reciente."""
    candidatos = {}
    if not carpeta or not os.path.isdir(carpeta):
        return []
    for raiz, dirs, archivos in os.walk(carpeta):
        dirs[:] = [d for d in dirs if d not in IGNORAR_DIRS and not d.startswith(".")]
        for nombre in sorted(archivos):
            if not nombre.endswith(".json"):
                continue
            ruta = os.path.join(raiz, nombre)
            try:
                with open(ruta, encoding="utf-8") as f:
                    d = json.load(f)
            except (json.JSONDecodeError, OSError) as e:
                print(f"aviso: {ruta}: {e}", file=sys.stderr)
                continue
            if not isinstance(d, dict) or d.get("format") != "trail/1":
                continue
            clave = d.get("key") or nombre[:-5]
            mtime = os.path.getmtime(ruta)
            anterior = candidatos.get(clave)
            if anterior and anterior[0] >= mtime:
                continue
            candidatos[clave] = (mtime, d)

    tableros = []
    for clave, (_, d) in candidatos.items():
        nodos = d.get("nodes") or []
        cuenta = Counter((n.get("status") or "idea") for n in nodos)
        hecho_nodos = sorted(
            (n for n in nodos if n.get("status") == "hecho"),
            key=lambda n: str(n.get("closedAt") or n.get("updatedAt") or ""),
        )
        tableros.append({
            "key": clave,
            "title": d.get("title") or clave,
            "nodes": len(nodos),
            "edges": len(d.get("edges") or []),
            "hecho": cuenta.get("hecho", 0),
            "enCurso": cuenta.get("en-curso", 0),
            "idea": cuenta.get("idea", 0),
            "bloqueado": cuenta.get("bloqueado", 0),
            "hechos": [n.get("title", "") for n in reversed(hecho_nodos)],
        })
    tableros.sort(key=lambda t: -t["nodes"])
    return tableros


def git_de(repos, dias):
    """Cuenta commits por repo dentro de la ventana y deduce día/hora más activos."""
    desde = (dt.datetime.now() - dt.timedelta(days=dias)).strftime("%Y-%m-%d")
    por_repo, dias_c, horas_c = [], Counter(), Counter()
    total = 0
    for repo in repos or []:
        try:
            salida = subprocess.run(
                ["git", "-C", repo, "log", f"--since={desde}", "--pretty=%ad", "--date=format:%Y-%m-%d %H"],
                capture_output=True, text=True, check=True,
            ).stdout
        except (subprocess.CalledProcessError, FileNotFoundError) as e:
            print(f"aviso: git en {repo}: {e}", file=sys.stderr)
            continue
        lineas = [l.strip() for l in salida.splitlines() if l.strip()]
        total += len(lineas)
        if lineas:
            por_repo.append({"name": os.path.basename(os.path.abspath(repo)), "commits": len(lineas)})
            for l in lineas:
                fecha, _, hora = l.partition(" ")
                dias_c[fecha] += 1
                horas_c[hora] += 1
    por_repo.sort(key=lambda r: -r["commits"])
    return {
        "repos": len(por_repo),
        "commits": total,
        "top": por_repo[:5],
        "dias": len(dias_c),
        "diaTop": dias_c.most_common(1)[0][0] if dias_c else None,
        "horaTop": horas_c.most_common(1)[0][0] if horas_c else None,
    }


def main():
    p = argparse.ArgumentParser(description="Genera datos.js para Shipped")
    p.add_argument("--mapas", default="mapas")
    p.add_argument("--perfil")
    p.add_argument("--git", action="append", default=[])
    p.add_argument("--dias", type=int, default=365)
    p.add_argument("--salida", default="datos.js")
    p.add_argument("--year", type=int, default=dt.date.today().year)
    a = p.parse_args()

    perfil = {}
    if a.perfil and os.path.exists(a.perfil):
        with open(a.perfil, encoding="utf-8") as f:
            crudo = json.load(f)
        perfil = {k: crudo[k] for k in CAMPOS if k in crudo}

    datos = {
        "version": 1,
        "year": a.year,
        "perfil": perfil,
        "tableros": leer_mapas(a.mapas),
        "git": git_de(a.git, a.dias),
    }
    with open(a.salida, "w", encoding="utf-8") as f:
        f.write("window.SHIPPED = ")
        json.dump(datos, f, ensure_ascii=False, indent=2)
        f.write(";\n")
    print(f"{a.salida}: {len(datos['tableros'])} tableros, "
          f"{sum(t['nodes'] for t in datos['tableros'])} casillas, "
          f"{datos['git']['commits']} commits en {datos['git']['repos']} repos")


if __name__ == "__main__":
    main()
