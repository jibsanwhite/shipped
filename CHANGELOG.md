# Cambios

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
