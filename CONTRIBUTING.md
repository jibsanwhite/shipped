# Cómo contribuir

Shipped es HTML, CSS y JavaScript sin framework, más un generador en Python. No hay dependencias que instalar.

## Entorno

```bash
git clone https://github.com/jibsanwhite/shipped.git
cd shipped
npm run check     # sintaxis de calculo.js, app.js y datos.ejemplo.js
npm test          # 19 pruebas, incluidas las del generador (necesita python3 y git)
npm run serve     # abre en http://localhost:8000
```

También funciona abriendo `index.html` directamente: sin `datos.js` verás los datos de ejemplo.

## Dónde va cada cosa

- `calculo.js` — lógica pura: porcentajes, madurez, agregados, veredictos, diagnóstico, validación. Nada de DOM. **Toda regla nueva de negocio va aquí**, con su prueba.
- `app.js` — pintar y navegar. Sin cálculos.
- `estilo.css` — tema oscuro, móvil primero. Si tocas el alto de algo, compruébalo también en móvil horizontal (menos de 560 px de alto).
- `scripts/generar.py` — leer mapas `trail/1` y repos git, escribir `datos.js`.
- `tests/` — `node --test`, sin dependencias.

## Ramas y commits

- Parte de `main` actualizado y trabaja en una rama corta: `feat/…`, `fix/…`, `docs/…`, `chore/…`.
- Un commit = un cambio con sentido, en imperativo y en español: `estilo: portada completa en pantallas bajas`.
- Si cambias comportamiento, añade la línea en `CHANGELOG.md` bajo la versión en curso.

## Reglas

- **Cero dependencias** en la app. Si hace falta una librería, probablemente no hace falta el cambio.
- Toda lógica nueva lleva prueba en `tests/`. Un cálculo sin prueba no entra.
- Nada de datos reales: ni `datos.js`, ni `perfil.json`, ni mapas con información de negocios.
- Los textos de los datos se insertan siempre escapados (`esc()` en `app.js`).
