# Shipped

**La auditoría anual del builder indie.** Lo que planeaste, lo que construiste y lo que de verdad salió.

![Shipped: once diapositivas que contrastan lo que planeaste con lo que de verdad cerraste](docs/capturas/portada.jpg)

Shipped convierte tus tableros de tareas y tus repos en una presentación de once diapositivas, sin adornos y sin métricas de vanidad. No mide cuánto trabajaste: mide cuánto cerró y cuánto sigue siendo una idea escrita en un tablero. Al final, el veredicto lo dan tus propios números.

## Qué te dice

- Cuántos frentes sostienes a la vez y en cuál estás poniendo la atención.
- Qué porcentaje del mapa es idea sin tocar, y cuánto está realmente cerrado.
- Qué proyecto está cerca de cierre y cuál lleva meses frenado por bloqueos.
- Cuántas dependencias dibujaste (el trabajo invisible que sostiene todo).
- Tu ritmo real: días y horas con commits, o la ausencia de ellos.

Es incómoda a propósito. Sirve para cerrar ciclos, no para celebrar.

![Tres de las once diapositivas: estado real, lo que está frenado y trabajo invisible](docs/capturas/diapositivas.jpg)

## Cómo usarlo

No hay build, ni dependencias, ni servidor.

1. Clona el repo.
2. Abre `index.html` en el navegador. Verás los datos de ejemplo.
3. Para usar los tuyos, genera `datos.js` (abajo) y recarga.

Para publicarlo en GitHub Pages solo hace falta activar Pages en la rama principal: es HTML plano.

## Generar tus datos

```bash
python3 scripts/generar.py \
  --mapas ./mapas \
  --perfil ./perfil.json \
  --md ROADMAP.md \
  --github owner/repo --por-hito \
  --git ./mi-proyecto --git ../otro \
  --dias 365 \
  --salida datos.js
```

- `--mapas`: carpeta con mapas en formato **trail/1** (`nodes`, `edges`, `status`). Los archivos que no sean trail/1 se ignoran; si hay copias del mismo mapa, gana la más reciente.
- `--md`: un archivo `.md` o una carpeta. Cada lista de tareas (`- [x]` hecho, `- [ ]` idea) se vuelve un tablero. Repetible.
- `--github`: repo público `owner/nombre`. Cada issue es una casilla: cerrado = hecho, etiqueta `blocked` = bloqueado, `in progress` / `wip` = en curso. Repetible.
- `--por-hito`: con `--github`, un tablero por hito en lugar de uno por repo.
- `--excluir clave`: omite un tablero por su clave (por ejemplo el mapa `ejemplo` de Trail). Repetible; también se respeta en el modo en vivo.
- `--perfil`: datos de la persona (plantilla en `perfil.ejemplo.json`).
- `--git`: ruta de un repo a escanear para el ritmo. Repetible.
- `--dias`: ventana de commits hacia atrás.

Las tres fuentes se pueden combinar y se unen por clave: si dos traen la misma, gana la primera (`mapas`, luego `markdown`, luego `github`) y se avisa por consola.

Para la API de GitHub funciona un token en `GITHUB_TOKEN` o `GH_TOKEN`. Sin token hay 60 peticiones por hora, suficiente para un repo pequeño; los repos con miles de issues lo agotan.

![Tres fuentes (mapas trail/1, listas en Markdown e issues de GitHub) pasan por generar.py a un solo datos.js, y de ahí a las diapositivas](docs/capturas/fuentes.jpg)

## Formato de datos

`datos.js` es un archivo JS con un solo objeto:

```js
window.SHIPPED = {
  version: 1,
  year: 2026,
  perfil: { nombre, rol, ciudad, frentes: [], tesis, foco },
  tableros: [{
    key, title, nodes, edges,
    hecho, enCurso, idea, bloqueado,
    hechos: ["título de cada casilla cerrada"]
  }],
  git: { repos, commits, top: [], dias, diaTop, horaTop }
};
```

Todo lo demás —totales, porcentajes, madurez, veredictos y diagnóstico— se calcula en `calculo.js`. Si añades `diagnostico: [ ... ]` al objeto, se usa ese texto en lugar del generado.

## Estructura

```
index.html            once diapositivas, sin lógica
estilo.css            tema oscuro, móvil primero
calculo.js            lógica pura: porcentajes, madurez, agregados, veredictos, validación
app.js                pinta y navega (teclado, swipe, botones)
datos.ejemplo.js      conjunto ficticio para ver la app al instante
scripts/generar.py    mapas trail/1 + repos git → datos.js
tests/                19 pruebas con node --test (cálculo, datos, generador)
docs/esquema.md       formato de datos campo por campo
```

## Pruebas

```bash
npm run check   # sintaxis
npm test        # 19 pruebas; las del generador necesitan python3 y git
```

Todo pasa en CI sobre Node 20 y 22 en cada push y pull request. La lógica de negocio vive en `calculo.js` precisamente para poder probarla sin navegador: si añades una métrica, va ahí con su prueba.

## Modo en vivo

Si `datos.js` lleva un campo `vivo` con la base de la API de Trail, la app deja de
ser una foto fija: pide los tableros a esa API al abrir y cada 25 segundos, y
repinta sin recargar la página. La diapositiva de cierre dice cuándo actualizó.

```js
window.SHIPPED = { /* … */ vivo: "/trail/api" };
```

Se activa al generar: `python3 scripts/generar.py … --vivo /trail/api`. Necesita
servirse desde el mismo origen que la API; si se abre como archivo (`file://`) o
la API no responde, la app sigue mostrando el último dato guardado en `datos.js`.

## Privacidad

`datos.js` y `perfil.json` están en `.gitignore`: contienen nombres de proyectos, de negocios y actividad real. El repo publica el motor, no tus datos. Lo que subas a GitHub Pages es tu decisión y es visible para cualquiera.

## Licencia

MIT. Ver [LICENSE](LICENSE).

## Origen

Nació como una vista de un solo uso sobre los tableros de un proyecto personal y se separó, porque el motor sirve para cualquiera que lleve sus proyectos en mapas de tareas.

El formato de once diapositivas viene de [DEV Wrapped 2026](https://dev.to/hemapriya_kanagala/dev-wrapped-2026-a-little-year-end-surprise-for-our-community-16la), un proyecto de la comunidad de dev.to hecho por Hemapriya Kanagala, que a su vez parte de Spotify Wrapped. Shipped no comparte código con ninguno de los dos.
