# Esquema de datos

Shipped lee un único objeto desde `datos.js` (o `datos.ejemplo.js` si el primero no existe). El generador lo escribe; también se puede editar a mano.

## Estructura

```js
window.SHIPPED = {
  version: 1,               // opcional, para cambios futuros
  year: 2026,               // año que se muestra en la portada
  perfil: {
    nombre: "Ada Ruiz",     // iniciales salen de aquí
    rol: "Desarrolladora indie",
    ciudad: "Remoto",
    frentes: ["app-lector", "api-pagos"],  // chips de la diapositiva 2
    tesis: "Un año de producto propio…",   // frase de la portada
    foco: "Abres pocos frentes…"           // frase de la diapositiva 2
  },
  tableros: [ /* ver abajo */ ],
  git: {
    repos: 4,               // repos con al menos un commit en la ventana
    commits: 132,
    top: [{ name: "app-lector", commits: 71 }],  // opcional, informativo
    dias: 41,               // días distintos con commits
    diaTop: "2026-11-27",
    horaTop: "22"
  },
  diagnostico: ["texto libre"], // opcional: sustituye el generado
  vivo: "/trail/api",           // opcional: base de la API para actualizarse sola
  excluir: ["ejemplo"]          // opcional: claves que no cuentan
};
```

Todo menos `tableros` es opcional: si falta, la diapositiva correspondiente muestra `—` o un texto por defecto.

## Tablero

```js
{
  key: "app-lector",        // identificador; dos mapas con la misma key se consideran el mismo
  title: "app-lector",      // texto visible
  nodes: 28,                // total de casillas
  edges: 31,                // dependencias dibujadas
  hecho: 14,                // por estado
  enCurso: 6,
  idea: 6,
  bloqueado: 2,
  hechos: ["Título de cada casilla cerrada"]   // de la más reciente a la más antigua
}
```

`hecho + enCurso + idea + bloqueado` debe sumar `nodes`. Hay una prueba que lo verifica sobre el archivo de ejemplo (`tests/datos.test.mjs`).

## Qué se calcula y no se guarda

| Dato | Fórmula | Dónde |
| --- | --- | --- |
| `pct` | `hecho / nodes` | `calculo.js` |
| `madurez` | `0.7 · pct + 0.3 · (100 − %bloqueado)` | `calculo.js` |
| `pctHecho`, `ratioIdea` | sobre el total de casillas | `calculo.js` |
| veredicto por tablero | reglas de bloqueo, cierre y tamaño | `calculo.js` |
| diagnóstico | reglas sobre el agregado y `git` | `calculo.js` |

Si añades una métrica, va en `calculo.js` con su prueba, nunca en `app.js`.

## De mapa trail/1 a tablero

El generador lee archivos `{ format: "trail/1", key, title, nodes, edges }` y cuenta los `status` de cada nodo:

| status en trail/1 | campo en `datos.js` |
| --- | --- |
| `hecho` | `hecho` (+ título en `hechos`) |
| `en-curso` | `enCurso` |
| `idea` | `idea` |
| `bloqueado` | `bloqueado` |

Los archivos que no declaren `format: "trail/1"` se ignoran. Si hay dos copias de la misma `key` (por ejemplo en `respaldos/`), gana la de fecha de modificación más reciente.

## De Markdown a tablero

Cada archivo `.md` con casillas se convierte en un tablero. La clave sale del nombre del archivo y el título del primer `# encabezado`.

```markdown
# Lanzamiento
- [x] Dominio y despliegue
- [ ] Página de precios
```

| En el Markdown | campo |
| --- | --- |
| `- [x]` o `- [X]` | `hecho` (+ título en `hechos`) |
| `- [ ]` | `idea` |
| cualquier otra línea | se ignora |

`enCurso`, `bloqueado` y `edges` quedan en 0: el Markdown no los expresa.

## De GitHub a tablero

Con `--github owner/repo`, cada issue es una casilla. Los pull requests se descartan.

| En GitHub | campo |
| --- | --- |
| issue cerrado | `hecho` (+ título, del más reciente al más antiguo) |
| etiqueta `blocked`, `bloqueado`, `on hold`, `waiting` | `bloqueado` |
| etiqueta `in progress`, `wip`, `doing`, `en curso` | `enCurso` |
| resto de issues abiertos | `idea` |

Con `--por-hito`, se genera un tablero por hito (`owner-repo~titulo-del-hito`) y los issues sin hito van a `owner-repo~sin-hito`. Los hitos salen del campo `milestone` de cada issue, así que no hace falta una petición extra.

`edges` queda en 0: la API de issues no declara dependencias. La app oculta la línea de "el más tejido" cuando el total es cero, para no inventar un dato.
