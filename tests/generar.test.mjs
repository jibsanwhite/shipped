import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, utimesSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const generador = join(raiz, 'scripts', 'generar.py');

function mapa(key, nodes) {
  return JSON.stringify({
    format: 'trail/1',
    key,
    title: key.toUpperCase(),
    nodes: nodes.map(([id, status, title]) => ({ id, type: 'task', status, title })),
    edges: nodes.length > 1 ? [{ id: 'e1', from: nodes[0][0], to: nodes[1][0], label: 'depende' }] : [],
  }, null, 2);
}

function leerSalida(ruta) {
  const txt = readFileSync(ruta, 'utf8');
  return JSON.parse(txt.slice(txt.indexOf('{'), txt.lastIndexOf(';')));
}

test('generar.py: cuenta estados, flechas y títulos de lo cerrado', () => {
  const dir = mkdtempSync(join(tmpdir(), 'shipped-'));
  const mapas = join(dir, 'mapas');
  mkdirSync(mapas);

  writeFileSync(join(mapas, 'uno.json'), mapa('uno', [
    ['a', 'hecho', 'Primera cosa cerrada'],
    ['b', 'en-curso', 'En marcha'],
    ['c', 'idea', 'Idea suelta'],
    ['d', 'bloqueado', 'Frenada'],
    ['e', 'hecho', 'Segunda cosa cerrada'],
  ]));
  // archivo que no es trail/1: debe ignorarse
  writeFileSync(join(mapas, 'notas.json'), JSON.stringify({ hola: 'mundo' }));

  const salida = join(dir, 'datos.js');
  execFileSync('python3', [generador, '--mapas', mapas, '--salida', salida], { stdio: 'pipe' });

  const d = leerSalida(salida);
  assert.equal(d.tableros.length, 1);
  const t = d.tableros[0];
  assert.equal(t.key, 'uno');
  assert.equal(t.nodes, 5);
  assert.equal(t.edges, 1);
  assert.equal(t.hecho, 2);
  assert.equal(t.enCurso, 1);
  assert.equal(t.idea, 1);
  assert.equal(t.bloqueado, 1);
  assert.deepEqual(t.hechos, ['Segunda cosa cerrada', 'Primera cosa cerrada']);
});

test('generar.py: dos copias del mismo mapa, gana la más reciente', () => {
  const dir = mkdtempSync(join(tmpdir(), 'shipped-'));
  const mapas = join(dir, 'mapas');
  const respaldos = join(mapas, 'respaldos');
  mkdirSync(respaldos, { recursive: true });

  const vieja = join(mapas, 'dup.json');
  writeFileSync(vieja, mapa('dup', [['a', 'idea', 'vieja']]));
  const nueva = join(mapas, 'dup-nuevo.json');
  writeFileSync(nueva, mapa('dup', [['a', 'hecho', 'nueva'], ['b', 'idea', 'otra']]));
  // la nueva debe ser más reciente
  const ahora = Date.now() / 1000;
  utimesSync(vieja, ahora - 600, ahora - 600);
  utimesSync(nueva, ahora, ahora);

  const salida = join(dir, 'datos.js');
  execFileSync('python3', [generador, '--mapas', mapas, '--salida', salida], { stdio: 'pipe' });

  const d = leerSalida(salida);
  assert.equal(d.tableros.length, 1, 'no debe duplicar la clave');
  assert.equal(d.tableros[0].nodes, 2, 'debe quedarse con la copia más reciente');
  assert.equal(d.tableros[0].hecho, 1);
});

test('generar.py: sin mapas no falla y deja ceros', () => {
  const dir = mkdtempSync(join(tmpdir(), 'shipped-'));
  const salida = join(dir, 'datos.js');
  execFileSync('python3', [generador, '--mapas', join(dir, 'no-existe'), '--salida', salida], { stdio: 'pipe' });

  const d = leerSalida(salida);
  assert.deepEqual(d.tableros, []);
  assert.equal(d.git.commits, 0);
  assert.equal(d.git.repos, 0);
});

test('generar.py: cuenta commits de un repo git real', () => {
  const dir = mkdtempSync(join(tmpdir(), 'shipped-'));
  const repo = join(dir, 'repo');
  mkdirSync(repo);
  const git = (...args) => execFileSync('git', args, { cwd: repo, stdio: 'pipe' });

  git('init', '-q');
  git('config', 'user.email', 'prueba@example.com');
  git('config', 'user.name', 'Prueba');
  writeFileSync(join(repo, 'a.txt'), 'uno');
  git('add', '-A');
  git('commit', '-qm', 'primer commit');

  const salida = join(dir, 'datos.js');
  execFileSync('python3', [generador, '--mapas', dir, '--git', repo, '--salida', salida], { stdio: 'pipe' });

  const d = leerSalida(salida);
  assert.equal(d.git.commits, 1);
  assert.equal(d.git.repos, 1);
  assert.equal(d.git.top[0].name, 'repo');
});
