#!/usr/bin/env python3
"""Genera datos.js para Shipped desde mapas trail/1, Markdown y GitHub.

Uso:
    python3 scripts/generar.py --mapas ./mapas --perfil ./perfil.json \
        --md ROADMAP.md --github owner/repo --git . --dias 365 --salida datos.js

Fuentes (se pueden combinar):
- --mapas      carpeta con mapas en formato trail/1
- --md         archivo .md o carpeta con listas de tareas (- [ ] / - [x])
- --github     repo público owner/nombre; cuenta issues y, con --por-hito, los agrupa por hito
- --git        ruta de un repo local para el ritmo de commits

Solo usa la biblioteca estándar. Token opcional en GITHUB_TOKEN o GH_TOKEN
(sin token, la API limita a 60 peticiones por hora).
"""
import argparse
import datetime as dt
import json
import os
import re
import subprocess
import sys
from collections import Counter

CAMPOS = ("nombre", "rol", "ciudad", "frentes", "tesis", "foco")
IGNORAR_DIRS = {"respaldos", "backups", ".git", "node_modules", "entregas"}

# Etiquetas que mueven un issue fuera de «idea».
ETIQUETAS_BLOQUEADO = {"blocked", "bloqueado", "bloqueada", "en-espera", "on hold", "waiting"}
ETIQUETAS_EN_CURSO = {"in progress", "in-progress", "en curso", "en-curso", "wip", "doing"}

CASILLA = re.compile(r"^\s*[-*+]\s+\[([ xX])\]\s+(.+?)\s*$")
TITULO_MD = re.compile(r"^#\s+(.+?)\s*$")


def slug(texto):
    return re.sub(r"[^a-z0-9]+", "-", str(texto).lower()).strip("-") or "sin-nombre"


# ---------------------------------------------------------------- trail/1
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
        tablero = {
            "key": clave,
            "title": d.get("title") or clave,
            "nodes": len(nodos),
            "edges": len(d.get("edges") or []),
            "hecho": cuenta.get("hecho", 0),
            "enCurso": cuenta.get("en-curso", 0),
            "idea": cuenta.get("idea", 0),
            "bloqueado": cuenta.get("bloqueado", 0),
            "hechos": [n.get("title", "") for n in reversed(hecho_nodos)],
        }
        # Un curso lleva su lista de etapas: el resumen cuenta módulos y prácticas.
        if d.get("mode") == "course":
            tablero["mode"] = "course"
            tablero["nodos"] = [
                {"title": n.get("title", ""), "status": n.get("status") or "idea",
                 "kind": n.get("kind") or "", "verify": n.get("verify") or ""}
                for n in nodos
            ]
        tableros.append(tablero)
    tableros.sort(key=lambda t: -t["nodes"])
    return tableros


# ---------------------------------------------------------------- markdown
def tablero_desde_md(ruta):
    """Cada archivo .md con casillas se vuelve un tablero."""
    with open(ruta, encoding="utf-8") as f:
        lineas = f.read().splitlines()
    hechos, abiertas = [], 0
    titulo = None
    for linea in lineas:
        if titulo is None:
            m = TITULO_MD.match(linea)
            if m:
                titulo = m.group(1)
                continue
        m = CASILLA.match(linea)
        if not m:
            continue
        if m.group(1).strip().lower() == "x":
            hechos.append(m.group(2))
        else:
            abiertas += 1
    total = len(hechos) + abiertas
    if total == 0:
        return None
    base = os.path.splitext(os.path.basename(ruta))[0]
    return {
        "key": slug(base),
        "title": titulo or base,
        "nodes": total,
        "edges": 0,
        "hecho": len(hechos),
        "enCurso": 0,
        "idea": abiertas,
        "bloqueado": 0,
        "hechos": list(reversed(hechos)),
    }


def leer_md(rutas):
    tableros = []
    for ruta in rutas or []:
        if os.path.isdir(ruta):
            archivos = []
            for raiz, dirs, nombres in os.walk(ruta):
                dirs[:] = [d for d in dirs if d not in IGNORAR_DIRS and not d.startswith(".")]
                archivos += [os.path.join(raiz, n) for n in sorted(nombres) if n.lower().endswith(".md")]
        elif os.path.isfile(ruta):
            archivos = [ruta]
        else:
            print(f"aviso: no existe {ruta}", file=sys.stderr)
            continue
        for archivo in archivos:
            try:
                t = tablero_desde_md(archivo)
            except OSError as e:
                print(f"aviso: {archivo}: {e}", file=sys.stderr)
                continue
            if t:
                tableros.append(t)
            else:
                print(f"aviso: {archivo} sin casillas «- [ ]»", file=sys.stderr)
    return tableros


# ---------------------------------------------------------------- github
def pedir_json(url, token=None, timeout=30):
    import urllib.error
    import urllib.request

    cabeceras = {"Accept": "application/vnd.github+json", "User-Agent": "shipped"}
    if token:
        cabeceras["Authorization"] = f"Bearer {token}"
    req = urllib.request.Request(url, headers=cabeceras)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return json.load(r)
    except urllib.error.HTTPError as e:
        if e.code == 404:
            raise SystemExit(f"github: no existe {url.split('/repos/')[-1].split('/issues')[0]} o es privado")
        if e.code in (403, 429):
            raise SystemExit("github: límite de peticiones alcanzado. Define GITHUB_TOKEN y reintenta.")
        raise
    except urllib.error.URLError as e:
        raise SystemExit(f"github: sin conexión ({e.reason})")


def _estado_issue(issue):
    if issue.get("state") == "closed":
        return "hecho"
    etiquetas = {str(l.get("name", "")).strip().lower() for l in issue.get("labels") or [] if isinstance(l, dict)}
    if etiquetas & ETIQUETAS_BLOQUEADO:
        return "bloqueado"
    if etiquetas & ETIQUETAS_EN_CURSO:
        return "enCurso"
    return "idea"


def _tablero(repo, titulo, clave, issues):
    cuenta = Counter(_estado_issue(i) for i in issues)
    cerrados = [i for i in issues if i.get("state") == "closed"]
    cerrados.sort(key=lambda i: str(i.get("closed_at") or ""), reverse=True)
    return {
        "key": clave,
        "title": titulo,
        "nodes": len(issues),
        "edges": 0,
        "hecho": cuenta.get("hecho", 0),
        "enCurso": cuenta.get("enCurso", 0),
        "idea": cuenta.get("idea", 0),
        "bloqueado": cuenta.get("bloqueado", 0),
        "hechos": [str(i.get("title", "")) for i in cerrados[:200]],
    }


def leer_github(repo, token=None, obtener=pedir_json, por_hito=False, limite_paginas=20):
    issues = []
    for pagina in range(1, limite_paginas + 1):
        url = f"https://api.github.com/repos/{repo}/issues?state=all&per_page=100&page={pagina}"
        lote = obtener(url, token)
        if not isinstance(lote, list):
            break
        issues += [i for i in lote if "pull_request" not in i]  # los PR no son casillas
        if len(lote) < 100:
            break
    if not issues:
        print(f"aviso: {repo} no tiene issues", file=sys.stderr)
        return []

    if not por_hito:
        return [_tablero(repo, repo, slug(repo), issues)]

    hitos = {}
    for i in issues:
        nombre = (i.get("milestone") or {}).get("title") or "sin hito"
        hitos.setdefault(nombre, []).append(i)
    tableros = [_tablero(repo, f"{repo} · {nombre}", slug(repo) + "~" + slug(nombre), grupo)
                for nombre, grupo in hitos.items()]
    tableros.sort(key=lambda t: -t["nodes"])
    return tableros


# ---------------------------------------------------------------- git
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


# ---------------------------------------------------------------- main
def excluir(tableros, claves):
    """Quita tableros por clave (ej. el mapa de ejemplo de Trail)."""
    fuera = {str(c).strip() for c in claves or [] if str(c).strip()}
    if not fuera:
        return tableros
    return [t for t in tableros if t["key"] not in fuera]


def unir(fuentes):
    """Junta tableros de varias fuentes; ante clave repetida, gana la primera."""
    vistos, salida = set(), []
    for origen, tableros in fuentes:
        for t in tableros:
            if t["key"] in vistos:
                print(f"aviso: clave repetida «{t['key']}» en {origen}; se ignora", file=sys.stderr)
                continue
            vistos.add(t["key"])
            salida.append(t)
    salida.sort(key=lambda t: -t["nodes"])
    return salida


def main():
    p = argparse.ArgumentParser(description="Genera datos.js para Shipped")
    p.add_argument("--mapas", default="mapas")
    p.add_argument("--md", action="append", default=[], help="archivo .md o carpeta (repetible)")
    p.add_argument("--github", action="append", default=[], help="owner/repo (repetible)")
    p.add_argument("--por-hito", action="store_true", help="un tablero por hito en cada --github")
    p.add_argument("--excluir", action="append", default=[], help="clave de tablero a omitir (repetible)")
    p.add_argument("--perfil")
    p.add_argument("--git", action="append", default=[])
    p.add_argument("--dias", type=int, default=365)
    p.add_argument("--salida", default="datos.js")
    p.add_argument("--vivo", help="URL base de la API de Trail para que la app se actualice sola (ej. /trail/api)")
    p.add_argument("--year", type=int, default=dt.date.today().year)
    a = p.parse_args()

    perfil = {}
    if a.perfil and os.path.exists(a.perfil):
        with open(a.perfil, encoding="utf-8") as f:
            crudo = json.load(f)
        perfil = {k: crudo[k] for k in CAMPOS if k in crudo}

    token = os.environ.get("GITHUB_TOKEN") or os.environ.get("GH_TOKEN")
    tableros_github = []
    for repo in a.github:
        tableros_github += leer_github(repo, token=token, por_hito=a.por_hito)

    tableros = unir([
        ("mapas", leer_mapas(a.mapas)),
        ("markdown", leer_md(a.md)),
        ("github", tableros_github),
    ])
    tableros = excluir(tableros, a.excluir)
    # Los cursos no son proyectos: van en su propio bloque del resumen.
    cursos = [t for t in tableros if t.get("mode") == "course"]
    tableros = [t for t in tableros if t.get("mode") != "course"]

    datos = {
        "version": 1,
        "year": a.year,
        "perfil": perfil,
        "tableros": tableros,
        "cursos": cursos,
        "git": git_de(a.git, a.dias),
    }
    if a.vivo:
        datos["vivo"] = a.vivo
    if a.excluir:
        datos["excluir"] = list(a.excluir)
    with open(a.salida, "w", encoding="utf-8") as f:
        f.write("window.SHIPPED = ")
        json.dump(datos, f, ensure_ascii=False, indent=2)
        f.write(";\n")
    print(f"{a.salida}: {len(tableros)} tableros, {len(cursos)} cursos, "
          f"{sum(t['nodes'] for t in tableros)} casillas, "
          f"{datos['git']['commits']} commits en {datos['git']['repos']} repos")


if __name__ == "__main__":
    main()
