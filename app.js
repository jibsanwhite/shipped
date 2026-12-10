/* Shipped — auditoría anual de un builder indie.
   Lee window.SHIPPED (datos.js). Si no existe, carga datos.ejemplo.js.
   Los cálculos viven en calculo.js; aquí solo se pinta y se navega.
   Sin dependencias, sin servidor: abrir index.html basta.

   Modo en vivo: si datos.js trae "vivo": "/trail/api", la app vuelve a pedir
   los tableros a la API de Trail cada 25 s y repinta sin recargar. */
(function () {
  'use strict';

  var $ = function (s) { return document.querySelector(s); };
  var C = window.Calculo;
  var estado = { D: null, demo: false, i: 0, firma: '', vivo: false, fallos: 0 };

  /* Todo texto que venga de datos.js pasa por aquí antes de innerHTML. */
  function esc(v) {
    return String(v === undefined || v === null ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function latir(texto, clase) {
    var el = $('#latido');
    if (!el) return;
    el.textContent = texto || '';
    el.className = 'latido' + (clase ? ' ' + clase : '');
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

  /* ---------- contenido (se puede repetir) ---------- */
  function contenido(D) {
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
      $('#enredado').closest('p').style.display = '';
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

    if (!D.vivo) {
      $('#fuente').textContent = estado.demo
        ? 'Datos de ejemplo. Ejecuta scripts/generar.py para usar los tuyos.'
        : 'Generado con scripts/generar.py desde tus mapas y tus repos.';
    } else if (!estado.firma) {
      $('#fuente').textContent = 'Conectando con Trail…';
    }
    return agg;
  }

  /* ---------- barras de progreso (se reaniman al repintar) ---------- */
  function animar() {
    var activo = document.querySelectorAll('.slide')[estado.i];
    [].forEach.call(document.querySelectorAll('.fill'), function (f) { if (f.dataset.w) f.style.width = '0%'; });
    requestAnimationFrame(function () {
      [].forEach.call(activo.querySelectorAll('.fill'), function (f) { f.style.width = f.dataset.w + '%'; });
    });
  }

  /* ---------- navegación (se monta una sola vez) ---------- */
  function navegacion() {
    var slides = [].slice.call(document.querySelectorAll('.slide'));
    var segs = $('#segs');
    segs.innerHTML = slides.map(function () { return '<div class="seg" aria-hidden="true"></div>'; }).join('');
    var segEls = [].slice.call(segs.children);

    function show(n) {
      estado.i = Math.max(0, Math.min(slides.length - 1, n));
      var i = estado.i;
      slides.forEach(function (s, k) { s.classList.toggle('on', k === i); });
      segEls.forEach(function (d, k) { d.classList.toggle('on', k === i); });
      $('#contador').textContent = String(i + 1).padStart(2, '0') + '/' + String(slides.length).padStart(2, '0');
      $('#deck').setAttribute('aria-label', 'Diapositiva ' + (i + 1) + ' de ' + slides.length);
      $('#prev').disabled = i === 0;
      $('#next').disabled = i === slides.length - 1;
      slides[i].scrollTop = 0;
      $('#deck').scrollTop = 0;
      animar();
    }

    $('#prev').onclick = function () { show(estado.i - 1); };
    $('#next').onclick = function () { show(estado.i + 1); };
    addEventListener('keydown', function (e) {
      if (['ArrowRight', 'ArrowDown', ' ', 'PageDown', 'Enter'].indexOf(e.key) !== -1) { e.preventDefault(); show(estado.i + 1); }
      if (['ArrowLeft', 'ArrowUp', 'PageUp'].indexOf(e.key) !== -1) { e.preventDefault(); show(estado.i - 1); }
    });
    var x0 = null;
    addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    addEventListener('touchend', function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 55) show(estado.i + (dx < 0 ? 1 : -1));
      x0 = null;
    }, { passive: true });

    return show;
  }

  /* ---------- modo en vivo contra la API de Trail ---------- */
  function pedir(url) {
    return fetch(url, { headers: { Accept: 'application/json' }, cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
  }

  function tablerosEnVivo(base) {
    return pedir(base + '/boards').then(function (r) {
      var lista = (r && r.boards) || [];
      return Promise.all(lista.map(function (b) {
        return pedir(base + '/boards/' + encodeURIComponent(b.key))
          .then(function (mapa) { return C.desdeTrail(mapa, b.key); })
          .catch(function () { return null; });
      })).then(function (tableros) {
        var fuera = estado.D.excluir || [];
        return tableros.filter(function (t) {
          return t && t.nodes > 0 && fuera.indexOf(t.key) === -1;
        });
      });
    });
  }

  function sincronizar(show, base) {
    tablerosEnVivo(base).then(function (tableros) {
      if (!tableros.length) return;
      var firma = JSON.stringify(tableros.map(function (t) {
        return [t.key, t.nodes, t.hecho, t.enCurso, t.idea, t.bloqueado, t.edges];
      }));
      estado.fallos = 0;
      var hora = new Date().toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' });
      latir('en vivo · ' + hora, 'vivo');
      if (firma === estado.firma) {
        $('#fuente').textContent = 'En vivo desde Trail · sin cambios desde las ' + hora + '.';
        return;
      }
      estado.firma = firma;
      estado.D = Object.assign({}, estado.D, { tableros: tableros });
      contenido(estado.D);
      animar();
      $('#fuente').textContent = 'En vivo desde Trail · actualizado a las ' + hora + '.';
    }).catch(function () {
      estado.fallos++;
      latir('sin conexión con Trail', 'malo');
      if (estado.fallos >= 1) {
        $('#fuente').textContent = 'Sin respuesta de Trail: se muestra el último dato guardado.';
      }
    });
  }

  /* ---------- arranque ---------- */
  function iniciar(D, demo) {
    if (!C) { error('Falta calculo.js.'); return; }
    var problema = C.validarDatos(D);
    if (problema) { error(problema + ' Revisa datos.js o vuelve a generarlo.'); return; }

    estado.D = D;
    estado.demo = demo;
    var show = navegacion();
    contenido(D);
    show(0);

    var base = typeof D.vivo === 'string' ? D.vivo : '';
    if (!base || location.protocol === 'file:') return;

    latir('conectando…', '');
    sincronizar(show, base);
    setInterval(function () { if (!document.hidden) sincronizar(show, base); }, 25000);
    addEventListener('focus', function () { sincronizar(show, base); });
  }

  if (window.SHIPPED) iniciar(window.SHIPPED, false);
  else cargar('datos.js', function () { cargar('datos.ejemplo.js', null); });
})();
