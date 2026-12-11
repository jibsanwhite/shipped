/* Shipped — Lógica pura de cálculo, agregación y validación.
   Sin dependencias de DOM; 100% testeable con node --test. */

function pct(t) {
  var nodes = t.nodes || 0;
  var hecho = t.hecho || 0;
  return nodes ? Math.round(100 * hecho / nodes) : 0;
}

/* Madurez: 70 % de lo cerrado + 30 % de lo que no está bloqueado. */
function madurez(t) {
  var nodes = t.nodes || 0;
  var bloqueado = t.bloqueado || 0;
  var libre = nodes ? 100 * (nodes - bloqueado) / nodes : 100;
  return Math.round(0.7 * pct(t) + 0.3 * libre);
}

function veredicto(t, totalNodos) {
  var p = pct(t);
  var bloqueado = t.bloqueado || 0;
  var enCurso = t.enCurso || 0;
  var nodes = t.nodes || 0;
  if (bloqueado > 0 && bloqueado >= enCurso) {
    return 'Frenado: ' + bloqueado + ' casilla' + (bloqueado === 1 ? '' : 's') + ' bloqueada' + (bloqueado === 1 ? '' : 's') + '.';
  }
  if (enCurso === 0 && p === 0) {
    return 'Parado: nada en curso, todo en idea.';
  }
  if (p >= 60) {
    return 'Cerca de cierre: es donde rinde seguir empujando.';
  }
  if (totalNodos && nodes / totalNodos > 0.3) {
    return 'Mapa grande: mucho plan frente a lo cerrado.';
  }
  return 'Avance parejo, sin picos.';
}

function diagnostico(D, agg) {
  var out = [];
  var ratioIdea = agg.ratioIdea || 0;
  if (ratioIdea >= 30) {
    out.push(ratioIdea + '% de tu mapa son ideas sin tocar. Escribes mucho y ejecutas menos.');
  }
  var abiertas = (agg.curso || 0) + (agg.idea || 0);
  var hecho = agg.hecho || 0;
  if (abiertas > hecho) {
    out.push(abiertas + ' abiertas frente a ' + hecho + ' cerradas: abres tareas más rápido de lo que cierras.');
  }
  var bloqueado = agg.bloqueado || 0;
  if (bloqueado > 0) {
    out.push(bloqueado + ' bloqueo' + (bloqueado === 1 ? '' : 's') + ' activo' + (bloqueado === 1 ? '' : 's') + '. Cada uno frena todo lo que cuelga de él.');
  }
  var g = D.git || {};
  if (g.commits !== undefined && g.repos) {
    var porRepo = g.commits / g.repos;
    if (porRepo < 10) {
      out.push('Solo ' + g.commits + ' commits en ' + g.repos + ' repos: tu trabajo vive en tableros, no en código versionado.');
    }
  }
  if (agg.avanzado && agg.avanzado.pct >= 60 && agg.tableros > 1) {
    out.push('Un solo tablero concentra el cierre («' + agg.avanzado.title + '», ' + agg.avanzado.pct + '%). El resto no tiene dueño claro.');
  }
  if (!out.length) {
    out.push('Números parejos: nada urgente, nada roto. Sigue cerrando.');
  }
  return out.slice(0, 5);
}

function agregar(tableros) {
  var list = tableros || [];
  var agg = { hecho: 0, curso: 0, idea: 0, bloqueado: 0, totalNodos: 0, totalAristas: 0, tableros: list.length };
  list.forEach(function (t) {
    agg.hecho += (t.hecho || 0);
    agg.curso += (t.enCurso || 0);
    agg.idea += (t.idea || 0);
    agg.bloqueado += (t.bloqueado || 0);
    agg.totalNodos += (t.nodes || 0);
    agg.totalAristas += (t.edges || 0);
  });
  agg.pctHecho = agg.totalNodos ? Math.round(100 * agg.hecho / agg.totalNodos) : 0;
  agg.ratioIdea = agg.totalNodos ? Math.round(100 * agg.idea / agg.totalNodos) : 0;

  var clon = list.slice();
  var mayor = clon.slice().sort(function (a, b) { return (b.nodes || 0) - (a.nodes || 0); })[0];
  var tejido = clon.slice().sort(function (a, b) { return (b.edges || 0) - (a.edges || 0); })[0];
  var avanzado = clon.slice().sort(function (a, b) { return pct(b) - pct(a); })[0];

  agg.grande = mayor ? { title: mayor.title, nodes: mayor.nodes } : null;
  agg.enredado = tejido ? { title: tejido.title, edges: tejido.edges } : null;
  agg.avanzado = avanzado ? { title: avanzado.title, pct: pct(avanzado), hecho: avanzado.hecho, nodes: avanzado.nodes } : null;
  return agg;
}



/* Resumen de un curso: módulos, prácticas y cuántas se comprueban solas. */
function resumenCurso(curso) {
  var nodos = (curso && curso.nodos) || [];
  var r = { modulos: 0, practicas: 0, hechas: 0, practicasHechas: 0, auto: 0, pct: 0, total: nodos.length };
  nodos.forEach(function (n) {
    if (!n) return;
    var esModulo = n.kind === 'modulo';
    if (esModulo) r.modulos++;
    else r.practicas++;
    if (n.status === 'hecho') {
      r.hechas++;
      if (!esModulo) r.practicasHechas++;
    }
    if (n.verify) r.auto++;
  });
  /* El porcentaje mide prácticas cerradas: los módulos son envases, no entregas. */
  r.pct = r.practicas ? Math.round(100 * r.practicasHechas / r.practicas) : 0;
  return r;
}

/* Cursos: se cuentan aparte de los proyectos. Un curso no es un producto sin
   terminar; es una ruta de aprendizaje con módulos y prácticas. */
function agregarCursos(cursos) {
  var list = cursos || [];
  var agg = { cursos: list.length, modulos: 0, practicas: 0, hechas: 0, practicasHechas: 0, auto: 0, totalNodos: 0 };
  list.forEach(function (c) {
    var nodos = (c && c.nodos) || [];
    agg.totalNodos += nodos.length;
    nodos.forEach(function (n) {
      if (!n) return;
      var esModulo = n.kind === 'modulo';
      if (esModulo) agg.modulos++;
      else agg.practicas++;
      if (n.status === 'hecho') {
        agg.hechas++;
        if (!esModulo) agg.practicasHechas++;
      }
      if (n.verify) agg.auto++;
    });
  });
  agg.pct = agg.practicas ? Math.round(100 * agg.practicasHechas / agg.practicas) : 0;
  return agg;
}

function validarDatos(D) {
  if (!D || typeof D !== 'object') return 'D no es un objeto válido.';
  if (!Array.isArray(D.tableros)) return 'D.tableros debe ser un array.';
  for (var i = 0; i < D.tableros.length; i++) {
    var t = D.tableros[i];
    if (!t || typeof t !== 'object') return 'Tablero ' + i + ' inválido.';
    if (typeof t.title !== 'string') return 'Tablero ' + i + ' sin título string.';
  }
  if (D.cursos !== undefined) {
    if (!Array.isArray(D.cursos)) return 'D.cursos debe ser un array.';
    for (var j = 0; j < D.cursos.length; j++) {
      var c = D.cursos[j];
      if (!c || typeof c !== 'object') return 'Curso ' + j + ' inválido.';
      if (typeof c.title !== 'string') return 'Curso ' + j + ' sin título string.';
    }
  }
  return null;
}

/* Convierte un mapa trail/1 (tal como lo devuelve la API de Trail) en tablero.
   Misma regla que scripts/generar.py: el cerrado más reciente primero. */
function desdeTrail(mapa, clavePorDefecto) {
  if (!mapa || !Array.isArray(mapa.nodes)) return null;
  var nodos = mapa.nodes;
  var cuenta = { hecho: 0, 'en-curso': 0, idea: 0, bloqueado: 0 };
  var cerrados = [];
  var conFecha = false;
  for (var i = 0; i < nodos.length; i++) {
    var n = nodos[i] || {};
    var estado = n.status || 'idea';
    if (cuenta[estado] !== undefined) cuenta[estado]++;
    if (estado === 'hecho') {
      var fecha = String(n.closedAt || n.updatedAt || '');
      if (fecha) conFecha = true;
      cerrados.push({ titulo: n.title || '', fecha: fecha });
    }
  }
  if (conFecha) {
    cerrados.sort(function (a, b) { return a.fecha < b.fecha ? 1 : a.fecha > b.fecha ? -1 : 0; });
  } else {
    cerrados.reverse();
  }
  return {
    key: mapa.key || clavePorDefecto || 'sin-clave',
    title: mapa.title || mapa.key || clavePorDefecto || 'sin título',
    modo: mapa.mode === 'course' ? 'course' : 'board',
    nodes: nodos.length,
    edges: (mapa.edges || []).length,
    hecho: cuenta.hecho,
    enCurso: cuenta['en-curso'],
    idea: cuenta.idea,
    bloqueado: cuenta.bloqueado,
    hechos: cerrados.map(function (c) { return c.titulo; })
  };
}

if (typeof window !== 'undefined') {
  window.Calculo = { pct: pct, madurez: madurez, veredicto: veredicto, diagnostico: diagnostico, agregar: agregar, agregarCursos: agregarCursos, resumenCurso: resumenCurso, validarDatos: validarDatos, desdeTrail: desdeTrail };
} else if (typeof module !== 'undefined' && module.exports) {
  module.exports = { pct: pct, madurez: madurez, veredicto: veredicto, diagnostico: diagnostico, agregar: agregar, agregarCursos: agregarCursos, resumenCurso: resumenCurso, validarDatos: validarDatos, desdeTrail: desdeTrail };
}
