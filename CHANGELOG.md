# Cambios

## 1.3.0 — 2026-12-10

- **Modo en vivo**: con `"vivo": "/trail/api"` en `datos.js`, la app pide los tableros a la API de Trail al abrir y cada 25 s, repinta sin recargar y conserva la diapositiva. Si la API no responde, sigue con el último dato guardado y lo dice.
- `--vivo` en el generador para escribir ese campo.
- `calculo.js` gana `desdeTrail(mapa)`: misma conversión de un mapa `trail/1` que el generador, pero en el navegador. Con 4 pruebas nuevas (23 en total).
- `--excluir clave`: omite tableros por clave, también durante la sincronización en vivo.
- La app separa pintar de navegar (`contenido()` y `navegacion()`), requisito para repintar sin perder la diapositiva actual.

## 1.2.0 — 2026-12-09

- **Fuente GitHub** (`--github owner/repo`): cada issue es una casilla; cerrado = hecho, etiquetas de bloqueo y de trabajo en curso se mapean solas. Con `--por-hito`, un tablero por hito.
- **Fuente Markdown** (`--md archivo.md` o carpeta): las listas `- [ ]` / `- [x]` de un `ROADMAP.md` se vuelven un tablero.
- Las tres fuentes se combinan y se unen por clave, avisando de los duplicados.
- 11 pruebas nuevas en Python (`tests/test_generar.py`) con la API simulada: etiquetas, paginación, exclusión de pull requests, agrupación por hito y Markdown.
- La app oculta "el más tejido" cuando no hay dependencias declaradas, en lugar de mostrar 0.

## 1.1.0 — 2026-12-09

- **Cálculos aparte** (`calculo.js`): madurez, agregados, agregados derivados, veredictos y diagnóstico salen de `app.js`. La app solo pinta y navega; la lógica se prueba sin navegador.
- **19 pruebas** con `node --test`: cálculo puro, coherencia de `datos.ejemplo.js` y generador (estados, flechas, copias duplicadas, repos git reales).
- **CI** en GitHub Actions sobre Node 20 y 22: sintaxis y pruebas en cada push y pull request.
- **Validación de datos**: si `datos.js` viene incompleto, la app explica qué falta en lugar de mostrar `NaN`.
- **Escape de HTML**: los títulos que llegan de los datos ya no se interpretan como HTML.
- **`package.json`** con `check`, `test`, `generar` y `serve`, sin dependencias.
- Nuevos documentos: `CHANGELOG.md`, `CONTRIBUTING.md`, `SECURITY.md`, `docs/esquema.md`, plantillas de issue y de pull request.
- Accesibilidad: `:focus-visible`, respeto a `prefers-reduced-motion` y etiqueta de diapositiva actual.
- Portada completa en pantallas de menos de 560 px de alto (móvil en horizontal).

## 1.0.0 — 2026-12-09

- Primera publicación: once diapositivas desde mapas `trail/1` y repos git.
- Generador `scripts/generar.py` con deduplicación de mapas por clave.
- Datos de ejemplo y despliegue en GitHub Pages.
