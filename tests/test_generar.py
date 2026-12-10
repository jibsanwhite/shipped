"""Pruebas del generador (solo biblioteca estándar).

    python3 -m unittest discover -s tests -p "test_*.py"
"""
import importlib.util
import json
import os
import sys
import tempfile
import unittest

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RUTA = os.path.join(RAIZ, "scripts", "generar.py")

spec = importlib.util.spec_from_file_location("generar", RUTA)
generar = importlib.util.module_from_spec(spec)
sys.modules["generar"] = generar
spec.loader.exec_module(generar)


# --------------------------------------------------------------- markdown
class PruebasMarkdown(unittest.TestCase):
    def escribir(self, texto, nombre="ROADMAP.md"):
        directorio = tempfile.mkdtemp()
        ruta = os.path.join(directorio, nombre)
        with open(ruta, "w", encoding="utf-8") as f:
            f.write(texto)
        return ruta

    def test_cuenta_casillas_y_usa_el_titulo(self):
        ruta = self.escribir(
            "# Mi roadmap\n\n"
            "## Ahora\n"
            "- [x] Publicar la primera versión\n"
            "- [X] Arreglar el login\n"
            "- [ ] Escribir pruebas\n"
            "  - [ ] Revisar estilos\n"
            "* [ ] Cobrar suscripciones\n"
        )
        t = generar.tablero_desde_md(ruta)
        self.assertEqual(t["title"], "Mi roadmap")
        self.assertEqual(t["key"], "roadmap")
        self.assertEqual(t["nodes"], 5)
        self.assertEqual(t["hecho"], 2)
        self.assertEqual(t["idea"], 3)
        self.assertEqual(t["enCurso"], 0)
        # el más reciente primero
        self.assertEqual(t["hechos"], ["Arreglar el login", "Publicar la primera versión"])

    def test_sin_casillas_devuelve_none(self):
        ruta = self.escribir("# Sin tareas\n\nTexto suelto.\n")
        self.assertIsNone(generar.tablero_desde_md(ruta))

    def test_carpeta_recorre_solo_md_con_casillas(self):
        directorio = tempfile.mkdtemp()
        with open(os.path.join(directorio, "a.md"), "w", encoding="utf-8") as f:
            f.write("- [ ] una\n")
        with open(os.path.join(directorio, "b.md"), "w", encoding="utf-8") as f:
            f.write("# nada\n")
        os.makedirs(os.path.join(directorio, "sub"))
        with open(os.path.join(directorio, "sub", "c.md"), "w", encoding="utf-8") as f:
            f.write("- [x] hecha\n")
        tableros = generar.leer_md([directorio])
        self.assertEqual(sorted(t["key"] for t in tableros), ["a", "c"])


# ----------------------------------------------------------------- github
def issue(numero, estado="open", titulo=None, etiquetas=None, hito=None, cerrado=None):
    return {
        "number": numero,
        "title": titulo or f"issue {numero}",
        "state": estado,
        "labels": [{"name": e} for e in (etiquetas or [])],
        "milestone": {"title": hito} if hito else None,
        "closed_at": cerrado,
    }


class PruebasGithub(unittest.TestCase):
    def stub(self, issues):
        """Imita la API: 100 por página, una página menos si el lote viene corto."""
        def obtener(url, token=None):
            pagina = int(url.rsplit("page=", 1)[-1]) if "page=" in url else 1
            return issues[(pagina - 1) * 100: pagina * 100]
        return obtener

    def test_cuenta_estados_por_etiquetas(self):
        issues = [
            issue(1, "closed", "cerrada vieja", cerrado="2026-01-02T00:00:00Z"),
            issue(2, "closed", "cerrada nueva", cerrado="2026-06-02T00:00:00Z"),
            issue(3, "open", "en marcha", etiquetas=["in progress"]),
            issue(4, "open", "frenada", etiquetas=["blocked"]),
            issue(5, "open", "idea suelta"),
            issue(6, "open", "sin etiqueta"),
        ]
        tableros = generar.leer_github("ana/app", obtener=self.stub(issues))
        self.assertEqual(len(tableros), 1)
        t = tableros[0]
        self.assertEqual(t["key"], "ana-app")
        self.assertEqual(t["nodes"], 6)
        self.assertEqual(t["hecho"], 2)
        self.assertEqual(t["enCurso"], 1)
        self.assertEqual(t["bloqueado"], 1)
        self.assertEqual(t["idea"], 2)
        self.assertEqual(t["hechos"], ["cerrada nueva", "cerrada vieja"])

    def test_ignora_pull_requests(self):
        issues = [
            issue(1, "open", "issue real"),
            dict(issue(2, "closed", "un PR"), pull_request={"url": "x"}),
        ]
        t = generar.leer_github("ana/app", obtener=self.stub(issues))[0]
        self.assertEqual(t["nodes"], 1)
        self.assertEqual(t["hechos"], [])

    def test_pagina_hasta_que_el_lote_viene_corto(self):
        issues = [issue(i) for i in range(1, 251)]
        t = generar.leer_github("ana/app", obtener=self.stub(issues))[0]
        self.assertEqual(t["nodes"], 250)

    def test_por_hito_agrupa_y_marca_sin_hito(self):
        issues = [
            issue(1, "closed", "v1 hecha", hito="v1.0", cerrado="2026-02-01T00:00:00Z"),
            issue(2, "open", "v1 pendiente", hito="v1.0"),
            issue(3, "open", "v2 pendiente", hito="v2.0"),
            issue(4, "open", "sin planificar"),
        ]
        tableros = generar.leer_github("ana/app", obtener=self.stub(issues), por_hito=True)
        claves = {t["key"]: t for t in tableros}
        self.assertEqual(set(claves), {"ana-app~v1-0", "ana-app~v2-0", "ana-app~sin-hito"})
        self.assertEqual(claves["ana-app~v1-0"]["nodes"], 2)
        self.assertEqual(claves["ana-app~v1-0"]["hecho"], 1)
        self.assertEqual(claves["ana-app~v1-0"]["title"], "ana/app · v1.0")

    def test_sin_issues_devuelve_lista_vacia(self):
        self.assertEqual(generar.leer_github("ana/vacio", obtener=self.stub([])), [])


# ------------------------------------------------------------------- unir
class PruebasUnir(unittest.TestCase):
    def test_gana_la_primera_fuente_con_la_misma_clave(self):
        a = [{"key": "x", "title": "de trail", "nodes": 9}]
        b = [{"key": "x", "title": "de github", "nodes": 3}, {"key": "y", "title": "otra", "nodes": 5}]
        out = generar.unir([("mapas", a), ("github", b)])
        self.assertEqual([t["title"] for t in out], ["de trail", "otra"])

    def test_ordena_por_tamano(self):
        out = generar.unir([("m", [
            {"key": "a", "title": "a", "nodes": 1},
            {"key": "b", "title": "b", "nodes": 10},
        ])])
        self.assertEqual([t["key"] for t in out], ["b", "a"])


class PruebasExcluir(unittest.TestCase):
    def test_quita_claves_y_deja_el_resto(self):
        tableros = [{"key": "ejemplo", "nodes": 3}, {"key": "real", "nodes": 20}]
        self.assertEqual([t["key"] for t in generar.excluir(tableros, ["ejemplo"])], ["real"])

    def test_sin_claves_no_toca_nada(self):
        tableros = [{"key": "a", "nodes": 1}]
        self.assertEqual(generar.excluir(tableros, []), tableros)
        self.assertEqual(generar.excluir(tableros, None), tableros)


class PruebasSlug(unittest.TestCase):
    def test_slug(self):
        self.assertEqual(generar.slug("ana/app"), "ana-app")
        self.assertEqual(generar.slug("v1.0 — beta"), "v1-0-beta")
        self.assertEqual(generar.slug("¿?"), "sin-nombre")


if __name__ == "__main__":
    unittest.main()
