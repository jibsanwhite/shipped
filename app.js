/* Shipped — auditoría anual de un builder indie.
   Lee window.SHIPPED (datos.js). Si no existe, carga datos.ejemplo.js.
   Los cálculos viven en calculo.js; aquí solo se pinta y se navega.
   Sin dependencias, sin servidor: abrir index.html basta. */
(function () {
  'use strict';

  var $ = function (s) { return document.querySelector(s); };
  var C = window.Calculo;

  /* Todo texto que venga de datos.js pasa por aquí antes de innerHTML. */
  function esc(v) {
    return String(v === undefined || v === null ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function error(msg) {
    document.body.innerHTML = '<p style="padding:24px;font-family:system-ui;line-height:1.5">' + esc(msg) + '</p>';
  }

  function cargar(ruta, alFallar) {
    var s = document.createElement('script');
    s.src = ruta;
    s.onload = function () {
      if (window.SHIPPED) iniciar(window.SHIPPED, ruta.indexOf('ejemplo') !== -1);
      else if (alFallar) alFallar();
    };
    s.onerror = function () {
      if (alFallar) alFallar();
      else error('Aquí no hay datos. Genera datos.js con: python3 scripts/generar.py');
    };
    document.head.appendChild(s);
  }

  /* ---------- render ---------- */
  function iniciar(D, demo) {
    if (!C) { error('Falta calculo.js.'); return; }
    var problema = C.validarDatos(D);
    if (problema) { error(problema + ' Revisa datos.js o vuelve a generarlo.'); return; }

    var tableros = D.tableros.map(function (t) {
      t.pct = C.pct(t);
      return t;
    });
    var agg = C.agregar(tableros);
    var perfil = D.perfil || {};

    if (D.year) $('#year').textContent = D.year;

    /* portada */
    var iniciales = (perfil.nombre || 'S').split(/\s+/).map(function (w) { return w.charAt(0); }).join('').slice(0, 2).toUpperCase();
    $('#mono').innerHTML = esc(iniciales) + '<span class="badge">★</span>';
    $('#nombre').textContent = perfil.nombre || 'Builder indie';
    $('#rol').textContent = perfil.rol || '';
    $('#desde').textContent = perfil.ciudad || '';
    $('#tesis').textContent = perfil.tesis || 'Un año de proyectos, decisiones y cosas que casi nadie ve.';

    /* punto de partida */
    $('#donde').textContent = [perfil.rol, perfil.ciudad].filter(Boolean).join(' · ');
    var frentes = perfil.frentes || [];
    $('#frentes').innerHTML = frentes.map(function (n) { return '<span class="chip">' + esc(n) + '</span>'; }).join('');
    $('#foco').textContent = perfil.foco || 'Eliges pocas cosas y las llevas lejos. El tablero es donde se ve si es verdad.';

    /* proyectos */
    var proyectos = tableros.slice().sort(function (a, b) { return C.madurez(b) - C.madurez(a); });
    $('#proyectos').innerHTML = proyectos.slice(0, 6).map(function (p) {
      var m = C.madurez(p);
      var atencion = agg.totalNodos ? Math.round(100 * (p.nodes || 0) / agg.totalNodos) : 0;
      return '<div class="proj">' +
        '<div class="top"><span class="name" title="' + esc(p.title) + '">' + esc(p.title) + '</span>' +
        '<span class="score">' + m + '%</span></div>' +
        '<div class="track"><div class="fill" data-w="' + m + '"></div></div>' +
        '<div class="verdict">' + esc(C.veredicto(p, agg.totalNodos)) + ' <span class="muted">· ' + (p.nodes || 0) + ' casillas · ' + atencion + '% de tu atención</span></div>' +
        '</div>';
    }).join('');

    /* tableros */
    $('#s2n').textContent = agg.tableros;
    $('#s2e').textContent = agg.totalAristas;
    if (agg.totalAristas > 0 && agg.enredado) {
      $('#enredado').textContent = agg.enredado.title + ' (' + agg.enredado.edges + ')';
    } else {
      /* Fuentes como issues o Markdown no traen dependencias: no inventar una. */
      $('#enredado').closest('p').style.display = 'none';
    }
    var maxN = Math.max.apply(null, tableros.map(function (t) { return t.nodes || 0; }).concat([1]));
    $('#barras').innerHTML = tableros.map(function (t) {
      return '<div class="bar"><div class="t" title="' + esc(t.title) + '">' + esc(t.title) + '</div>' +
        '<div class="n">' + (t.nodes || 0) + '</div>' +
        '<div class="track"><div class="fill" data-w="' + Math.round(100 * (t.nodes || 0) / maxN) + '"></div></div></div>';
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
    ].map(function (r) { return '<div><i style="background:' + r[2] + '"></i>' + esc(r[0]) + '<b>' + r[1] + '</b></div>'; }).join('');

    /* el más avanzado */
    if (agg.avanzado) {
      var tablaAv = tableros.filter(function (t) { return t.title === agg.avanzado.title; })[0];
      $('#orb5').textContent = agg.avanzado.pct + '%';
      $('#s5t').textContent = agg.avanzado.title;
      $('#s5d').textContent = agg.avanzado.hecho + ' de ' + agg.avanzado.nodes + ' casillas cerradas. ' +
        (tablaAv ? C.veredicto(tablaAv, agg.totalNodos) : '');
    }

    /* lo terminado */
    var hechos = [];
    tableros.forEach(function (t) {
      (t.hechos || []).forEach(function (h) { hechos.push(h); });
    });
    $('#s6n').textContent = hechos.length;
    $('#hechos').innerHTML = hechos.slice(0, 7).map(function (h) { return '<li>' + esc(h) + '</li>'; }).join('') +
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
      ? 'Tu día más activo fue el ' + (g.diaTop || '—') + (g.horaTop !== undefined && g.horaTop !== null ? ' y la hora que más repites es las ' + g.horaTop + ':00.' : '.')
      : 'Sin commits registrados en los repos.';

    /* evaluación */
    var diag = (D.diagnostico && D.diagnostico.length) ? D.diagnostico : C.diagnostico(D, agg);
    $('#diagnostico').innerHTML = diag.map(function (d) { return '<li>' + esc(d) + '</li>'; }).join('');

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
    segs.innerHTML = slides.map(function () { return '<div class="seg" aria-hidden="true"></div>'; }).join('');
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
      $('#deck').setAttribute('aria-label', 'Diapositiva ' + (i + 1) + ' de ' + slides.length);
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
