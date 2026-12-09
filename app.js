/* Shipped — auditoría anual de un builder indie.
   Lee window.SHIPPED (datos.js). Si no existe, carga datos.ejemplo.js.
   Sin dependencias, sin servidor: abrir index.html basta. */
(function () {
  'use strict';

  var $ = function (s) { return document.querySelector(s); };

  function cargar(ruta, alFallar) {
    var s = document.createElement('script');
    s.src = ruta;
    s.onload = function () {
      if (window.SHIPPED) iniciar(window.SHIPPED, ruta.indexOf('ejemplo') !== -1);
      else if (alFallar) alFallar();
    };
    s.onerror = function () {
      if (alFallar) alFallar();
      else document.body.innerHTML = '<p style="padding:24px;font-family:system-ui">Aquí no hay datos. Genera <code>datos.js</code> con <code>python3 scripts/generar.py</code>.</p>';
    };
    document.head.appendChild(s);
  }

  /* ---------- cálculos ---------- */
  function pct(t) { return t.nodes ? Math.round(100 * t.hecho / t.nodes) : 0; }

  /* Madurez: 70 % de lo cerrado + 30 % de lo que no está bloqueado. */
  function madurez(t) {
    var libre = t.nodes ? 100 * (t.nodes - t.bloqueado) / t.nodes : 100;
    return Math.round(0.7 * pct(t) + 0.3 * libre);
  }

  function veredicto(t, totalNodos) {
    var p = pct(t);
    if (t.bloqueado > 0 && t.bloqueado >= t.enCurso) return 'Frenado: ' + t.bloqueado + ' casilla' + (t.bloqueado === 1 ? '' : 's') + ' bloqueada' + (t.bloqueado === 1 ? '' : 's') + '.';
    if (t.enCurso === 0 && p === 0) return 'Parado: nada en curso, todo en idea.';
    if (p >= 60) return 'Cerca de cierre: es donde rinde seguir empujando.';
    if (t.nodes / totalNodos > 0.3) return 'Mapa grande: mucho plan frente a lo cerrado.';
    return 'Avance parejo, sin picos.';
  }

  function diagnostico(D, agg) {
    var out = [];
    var ratioIdea = agg.totalNodos ? Math.round(100 * agg.idea / agg.totalNodos) : 0;
    if (ratioIdea >= 30) out.push(ratioIdea + '% de tu mapa son ideas sin tocar. Escribes mucho y ejecutas menos.');
    var abiertas = agg.curso + agg.idea;
    if (abiertas > agg.hecho) out.push(abiertas + ' abiertas frente a ' + agg.hecho + ' cerradas: abres tareas más rápido de lo que cierras.');
    if (agg.bloqueado > 0) out.push(agg.bloqueado + ' bloqueo' + (agg.bloqueado === 1 ? '' : 's') + ' activo' + (agg.bloqueado === 1 ? '' : 's') + '. Cada uno frena todo lo que cuelga de él.');
    var g = D.git || {};
    if (g.commits !== undefined && g.repos) {
      var porRepo = g.commits / g.repos;
      if (porRepo < 10) out.push('Solo ' + g.commits + ' commits en ' + g.repos + ' repos: tu trabajo vive en tableros, no en código versionado.');
    }
    if (agg.avanzado && agg.avanzado.pct >= 60 && agg.tableros > 1) {
      out.push('Un solo tablero concentra el cierre («' + agg.avanzado.title + '», ' + agg.avanzado.pct + '%). El resto no tiene dueño claro.');
    }
    if (!out.length) out.push('Números parejos: nada urgente, nada roto. Sigue cerrando.');
    return out.slice(0, 5);
  }

  function agregar(tableros) {
    var agg = { hecho: 0, curso: 0, idea: 0, bloqueado: 0, totalNodos: 0, totalAristas: 0, tableros: tableros.length };
    tableros.forEach(function (t) {
      agg.hecho += t.hecho; agg.curso += t.enCurso; agg.idea += t.idea; agg.bloqueado += t.bloqueado;
      agg.totalNodos += t.nodes; agg.totalAristas += t.edges;
    });
    agg.pctHecho = agg.totalNodos ? Math.round(100 * agg.hecho / agg.totalNodos) : 0;
    agg.ratioIdea = agg.totalNodos ? Math.round(100 * agg.idea / agg.totalNodos) : 0;
    var mayor = tableros.slice().sort(function (a, b) { return b.nodes - a.nodes; })[0];
    var tejido = tableros.slice().sort(function (a, b) { return b.edges - a.edges; })[0];
    var avanzado = tableros.slice().sort(function (a, b) { return pct(b) - pct(a); })[0];
    agg.grande = mayor ? { title: mayor.title, nodes: mayor.nodes } : null;
    agg.enredado = tejido ? { title: tejido.title, edges: tejido.edges } : null;
    agg.avanzado = avanzado ? { title: avanzado.title, pct: pct(avanzado), hecho: avanzado.hecho, nodes: avanzado.nodes } : null;
    return agg;
  }

  /* ---------- render ---------- */
  function iniciar(D, demo) {
    if (!D || !D.tableros) { document.body.innerHTML = '<p style="padding:24px">datos.js vacío o malformado.</p>'; return; }

    var tableros = D.tableros.map(function (t) {
      t.pct = pct(t);
      return t;
    });
    var agg = agregar(tableros);
    var perfil = D.perfil || {};

    if (D.year) $('#year').textContent = D.year;

    /* portada */
    var iniciales = (perfil.nombre || 'S').split(/\s+/).map(function (w) { return w.charAt(0); }).join('').slice(0, 2).toUpperCase();
    $('#mono').innerHTML = iniciales + '<span class="badge">★</span>';
    $('#nombre').textContent = perfil.nombre || 'Builder indie';
    $('#rol').textContent = perfil.rol || '';
    $('#desde').textContent = perfil.ciudad || '';
    $('#tesis').textContent = perfil.tesis || 'Un año de proyectos, decisiones y cosas que casi nadie ve.';

    /* punto de partida */
    $('#donde').textContent = [perfil.rol, perfil.ciudad].filter(Boolean).join(' · ');
    var frentes = perfil.frentes || [];
    $('#frentes').innerHTML = frentes.map(function (n) { return '<span class="chip">' + n + '</span>'; }).join('');
    $('#foco').textContent = perfil.foco || 'Eliges pocas cosas y las llevas lejos. El tablero es donde se ve si es verdad.';

    /* proyectos */
    var proyectos = tableros.slice().sort(function (a, b) { return madurez(b) - madurez(a); });
    $('#proyectos').innerHTML = proyectos.slice(0, 6).map(function (p) {
      var m = madurez(p);
      var atencion = agg.totalNodos ? Math.round(100 * p.nodes / agg.totalNodos) : 0;
      return '<div class="proj">' +
        '<div class="top"><span class="name" title="' + p.title + '">' + p.title + '</span>' +
        '<span class="score">' + m + '%</span></div>' +
        '<div class="track"><div class="fill" data-w="' + m + '"></div></div>' +
        '<div class="verdict">' + veredicto(p, agg.totalNodos) + ' <span class="muted">· ' + p.nodes + ' casillas · ' + atencion + '% de tu atención</span></div>' +
        '</div>';
    }).join('');

    /* tableros */
    $('#s2n').textContent = agg.tableros;
    $('#s2e').textContent = agg.totalAristas;
    $('#enredado').textContent = agg.enredado ? agg.enredado.title + ' (' + agg.enredado.edges + ')' : '—';
    var maxN = Math.max.apply(null, tableros.map(function (t) { return t.nodes; }).concat([1]));
    $('#barras').innerHTML = tableros.map(function (t) {
      return '<div class="bar"><div class="t" title="' + t.title + '">' + t.title + '</div>' +
        '<div class="n">' + t.nodes + '</div>' +
        '<div class="track"><div class="fill" data-w="' + Math.round(100 * t.nodes / maxN) + '"></div></div></div>';
    }).join('');

    /* estado real */
    var tot = agg.totalNodos || 1;
    $('#s3t').textContent = agg.totalNodos;
    $('#s3p').textContent = agg.pctHecho + '%';
    var dn = $('#donut');
    dn.style.setProperty('--p1', (100 * agg.hecho / tot) + '%');
    dn.style.setProperty('--p2', (100 * agg.curso / tot) + '%');
    dn.style.setProperty('--p3', (100 * agg.idea / tot) + '%');
    $('#leyenda').innerHTML = [
      ['Hecho', agg.hecho, 'var(--acc)'],
      ['En curso', agg.curso, 'var(--acc2)'],
      ['Idea', agg.idea, '#333a4d'],
      ['Bloqueado', agg.bloqueado, 'var(--bad)']
    ].map(function (r) { return '<div><i style="background:' + r[2] + '"></i>' + r[0] + '<b>' + r[1] + '</b></div>'; }).join('');

    /* el más avanzado */
    if (agg.avanzado) {
      $('#orb5').textContent = agg.avanzado.pct + '%';
      $('#s5t').textContent = agg.avanzado.title;
      $('#s5d').textContent = agg.avanzado.hecho + ' de ' + agg.avanzado.nodes + ' casillas cerradas. ' +
        veredicto(tableros.filter(function (t) { return t.title === agg.avanzado.title; })[0], agg.totalNodos);
    }

    /* lo terminado */
    var hechos = [];
    tableros.forEach(function (t) {
      (t.hechos || []).forEach(function (h) { hechos.push([t.title, h]); });
    });
    $('#s6n').textContent = hechos.length;
    $('#hechos').innerHTML = hechos.slice(0, 7).map(function (h) { return '<li>' + h[1] + '</li>'; }).join('') +
      (hechos.length > 7 ? '<li class="muted">…y ' + (hechos.length - 7) + ' más</li>' : '') +
      (hechos.length === 0 ? '<li class="muted">Nada cerrado todavía.</li>' : '');

    /* trabajo invisible */
    $('#s7n').textContent = agg.totalAristas;
    $('#s7a').textContent = agg.totalAristas;
    $('#s7b').textContent = Math.round(agg.totalAristas / (agg.tableros || 1));

    /* ritmo */
    var g = D.git || {};
    $('#s8d').textContent = g.commits !== undefined ? g.commits : '—';
    $('#s8r').textContent = g.repos !== undefined ? g.repos : '—';
    $('#s8t').textContent = g.commits
      ? 'Tu día más activo fue el ' + (g.diaTop || '—') + (g.horaTop !== undefined ? ' y la hora que más repites es las ' + g.horaTop + ':00.' : '.')
      : 'Sin commits registrados en los repos.';

    /* evaluación */
    var diag = (D.diagnostico && D.diagnostico.length) ? D.diagnostico : diagnostico(D, agg);
    $('#diagnostico').innerHTML = diag.map(function (d) { return '<li>' + d + '</li>'; }).join('');

    /* cierre */
    $('#s10').textContent = 'Cerrar ' + agg.bloqueado + ' bloqueo' + (agg.bloqueado === 1 ? '' : 's') +
      ' rinde más que empezar diez ideas nuevas. De tus ' + agg.idea + ' ideas escritas, ' +
      agg.ratioIdea + '% del mapa sigue ahí sin tocar.';
    $('#fuente').textContent = demo
      ? 'Datos de ejemplo. Ejecuta scripts/generar.py para usar los tuyos.'
      : 'Generado con scripts/generar.py desde tus mapas y tus repos.';

    /* navegación */
    var slides = [].slice.call(document.querySelectorAll('.slide'));
    var segs = $('#segs');
    segs.innerHTML = slides.map(function () { return '<div class="seg"></div>'; }).join('');
    var segEls = [].slice.call(segs.children);
    var i = 0;

    function pintar() {
      [].forEach.call(document.querySelectorAll('.fill'), function (f) { if (f.dataset.w) f.style.width = '0%'; });
      var activo = slides[i];
      requestAnimationFrame(function () {
        [].forEach.call(activo.querySelectorAll('.fill'), function (f) { f.style.width = f.dataset.w + '%'; });
      });
    }

    function show(n) {
      i = Math.max(0, Math.min(slides.length - 1, n));
      slides.forEach(function (s, k) { s.classList.toggle('on', k === i); });
      segEls.forEach(function (d, k) { d.classList.toggle('on', k === i); });
      $('#contador').textContent = String(i + 1).padStart(2, '0') + '/' + String(slides.length).padStart(2, '0');
      $('#prev').disabled = i === 0;
      $('#next').disabled = i === slides.length - 1;
      slides[i].scrollTop = 0;
      $('#deck').scrollTop = 0;
      pintar();
    }

    $('#prev').onclick = function () { show(i - 1); };
    $('#next').onclick = function () { show(i + 1); };
    addEventListener('keydown', function (e) {
      if (['ArrowRight', 'ArrowDown', ' ', 'PageDown', 'Enter'].indexOf(e.key) !== -1) { e.preventDefault(); show(i + 1); }
      if (['ArrowLeft', 'ArrowUp', 'PageUp'].indexOf(e.key) !== -1) { e.preventDefault(); show(i - 1); }
    });
    var x0 = null;
    addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    addEventListener('touchend', function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 55) show(i + (dx < 0 ? 1 : -1));
      x0 = null;
    }, { passive: true });
    show(0);
  }

  if (window.SHIPPED) iniciar(window.SHIPPED, false);
  else cargar('datos.js', function () { cargar('datos.ejemplo.js', null); });
})();
