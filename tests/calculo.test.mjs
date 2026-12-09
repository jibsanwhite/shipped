import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const C = require('../calculo.js');

const tablero = (o = {}) => Object.assign({ title: 't', nodes: 10, edges: 5, hecho: 0, enCurso: 0, idea: 10, bloqueado: 0 }, o);

test('pct: sin casillas no divide por cero', () => {
  assert.equal(C.pct(tablero({ nodes: 0 })), 0);
  assert.equal(C.pct(tablero({ nodes: 28, hecho: 14 })), 50);
  assert.equal(C.pct(tablero({ nodes: 3, hecho: 1 })), 33);
});

test('madurez: 70 % cerrado + 30 % no bloqueado', () => {
  assert.equal(C.madurez(tablero({ nodes: 10, hecho: 5 })), 65);
  assert.equal(C.madurez(tablero({ nodes: 10, hecho: 0, bloqueado: 0 })), 30);
  assert.equal(C.madurez(tablero({ nodes: 10, hecho: 10 })), 100);
});

test('madurez: un tablero totalmente bloqueado no pasa de 0', () => {
  assert.equal(C.madurez(tablero({ nodes: 10, hecho: 0, bloqueado: 10 })), 0);
});

test('veredicto: bloqueos mandan sobre el resto', () => {
  const v = C.veredicto(tablero({ nodes: 10, bloqueado: 2, enCurso: 2, hecho: 6 }), 100);
  assert.match(v, /^Frenado/);
});

test('veredicto: parado, cerca de cierre y mapa grande', () => {
  assert.match(C.veredicto(tablero({ nodes: 5, enCurso: 0, hecho: 0 }), 5), /Parado/);
  assert.match(C.veredicto(tablero({ nodes: 10, hecho: 7, enCurso: 3 }), 100), /Cerca de cierre/);
  assert.match(C.veredicto(tablero({ nodes: 40, hecho: 4, enCurso: 6 }), 100), /Mapa grande/);
});

test('agregar: suma estados y derivados', () => {
  const a = C.agregar([
    tablero({ nodes: 10, hecho: 2, enCurso: 3, idea: 4, bloqueado: 1, edges: 7 }),
    tablero({ nodes: 10, hecho: 8, enCurso: 1, idea: 1, bloqueado: 0, edges: 3 }),
  ]);
  assert.equal(a.totalNodos, 20);
  assert.equal(a.totalAristas, 10);
  assert.equal(a.hecho, 10);
  assert.equal(a.curso, 4);
  assert.equal(a.idea, 5);
  assert.equal(a.bloqueado, 1);
  assert.equal(a.pctHecho, 50);
  assert.equal(a.ratioIdea, 25);
  assert.equal(a.tableros, 2);
});

test('agregar: lista vacía da ceros, no NaN', () => {
  const a = C.agregar([]);
  assert.equal(a.totalNodos, 0);
  assert.equal(a.pctHecho, 0);
  assert.equal(a.ratioIdea, 0);
  assert.equal(a.grande, null);
  assert.equal(a.avanzado, null);
});

test('agregar: elige el más grande, el más tejido y el más avanzado', () => {
  const a = C.agregar([
    tablero({ title: 'grande', nodes: 40, edges: 2, hecho: 0 }),
    tablero({ title: 'tejido', nodes: 5, edges: 40, hecho: 1 }),
    tablero({ title: 'cerrado', nodes: 10, edges: 1, hecho: 9 }),
  ]);
  assert.equal(a.grande.title, 'grande');
  assert.equal(a.enredado.title, 'tejido');
  assert.equal(a.avanzado.title, 'cerrado');
  assert.equal(a.avanzado.pct, 90);
});

test('diagnóstico: detecta ideas sin tocar, bloqueos y commits escasos', () => {
  const d = { git: { commits: 4, repos: 2 } };
  const a = C.agregar([tablero({ nodes: 10, hecho: 1, enCurso: 1, idea: 7, bloqueado: 1 })]);
  const out = C.diagnostico(d, a);
  assert.ok(out.some((l) => /ideas sin tocar/.test(l)));
  assert.ok(out.some((l) => /bloqueo/.test(l)));
  assert.ok(out.some((l) => /commits/.test(l)));
  assert.ok(out.length <= 5);
});

test('diagnóstico: nunca devuelve vacío', () => {
  const out = C.diagnostico({}, C.agregar([tablero({ nodes: 10, hecho: 5, enCurso: 5, idea: 0 })]));
  assert.equal(out.length, 1);
  assert.match(out[0], /parejos|Sigue cerrando/);
});

test('validarDatos: acepta lo correcto y explica lo roto', () => {
  assert.equal(C.validarDatos({ tableros: [{ title: 'ok' }] }), null);
  assert.match(C.validarDatos(null), /objeto válido/);
  assert.match(C.validarDatos({}), /array/);
  assert.match(C.validarDatos({ tableros: [{}] }), /sin título/);
  assert.match(C.validarDatos({ tableros: [null] }), /inválido/);
});
