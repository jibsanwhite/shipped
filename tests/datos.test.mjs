import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const C = require('../calculo.js');
const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');

function cargarDatos(nombre) {
  const codigo = readFileSync(join(raiz, nombre), 'utf8');
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  vm.runInContext(codigo, sandbox, { filename: nombre });
  return sandbox.window.SHIPPED;
}

test('datos.ejemplo.js es un objeto válido para la app', () => {
  const D = cargarDatos('datos.ejemplo.js');
  assert.ok(D, 'no definió window.SHIPPED');
  assert.equal(C.validarDatos(D), null);
  assert.ok(D.tableros.length >= 3);
  assert.equal(typeof D.year, 'number');
});

test('cada tablero del ejemplo cuadra sus estados con nodes', () => {
  const D = cargarDatos('datos.ejemplo.js');
  for (const t of D.tableros) {
    const suma = (t.hecho || 0) + (t.enCurso || 0) + (t.idea || 0) + (t.bloqueado || 0);
    assert.equal(suma, t.nodes, `«${t.title}»: estados ${suma} no suman ${t.nodes}`);
  }
});

test('el ejemplo se agrega sin NaN y con totales coherentes', () => {
  const D = cargarDatos('datos.ejemplo.js');
  const agg = C.agregar(D.tableros);
  assert.ok(Number.isFinite(agg.pctHecho));
  assert.ok(Number.isFinite(agg.ratioIdea));
  assert.ok(agg.totalNodos > 0);
  assert.equal(agg.totalNodos, D.tableros.reduce((s, t) => s + t.nodes, 0));
  assert.equal(agg.pctHecho + agg.ratioIdea <= 100, true);
});

test('el ejemplo trae perfil y repos suficiente para las diapositivas', () => {
  const D = cargarDatos('datos.ejemplo.js');
  assert.ok(D.perfil && D.perfil.nombre, 'falta perfil.nombre');
  assert.ok(Array.isArray(D.perfil.frentes) && D.perfil.frentes.length, 'falta perfil.frentes');
  assert.ok(D.git && typeof D.git.commits === 'number', 'falta git.commits');
});
