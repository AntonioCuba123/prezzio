// --per-run: each simulated run's result, opt-in. Off: the output is identical to before.
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const { spawnSync } = require('child_process');
const { sweepRates } = require('../src/credit');
const { sweepPrices } = require('../src/simulation');

const root = path.join(__dirname, '..');
const run = (script, args) => spawnSync(process.execPath, [path.join(root, 'src', script), ...args], { encoding: 'utf8' });

const CREDIT = { runs: 4, numAgents: 300, seed: 1, fundingCost: 0.12, lgd: 0.45, rmaxRange: [0.2, 0.6], pdMedian: 0.08, step: 0.05 };
const PRICE = { minPrice: 3, maxPrice: 6, step: 0.5, runs: 6, numAgents: 30, seed: 1, unitCost: 2.5, wtpRange: [3, 8] };

test('sweepRates: sin perRun el resultado no cambia (no hay clave perRun)', () => {
  const sin = sweepRates(0.15, 0.7, CREDIT);
  assert.strictEqual('perRun' in sin, false);
});

test('sweepRates: con perRun hay una fila por corrida y una columna por tasa, y el promedio coincide', () => {
  const sin = sweepRates(0.15, 0.7, CREDIT);
  const con = sweepRates(0.15, 0.7, { ...CREDIT, perRun: true });
  const m = con.perRun.profitPerApplicant;
  assert.strictEqual(m.length, CREDIT.runs);
  m.forEach((fila) => assert.strictEqual(fila.length, con.rows.length));
  con.rows.forEach((row, j) => {
    const media = m.reduce((a, fila) => a + fila[j], 0) / m.length;
    assert.ok(Math.abs(media - row.profitPerApplicant) < 1e-9);
  });
  // lo demas es identico al barrido sin perRun
  const { perRun, ...resto } = con;
  assert.deepStrictEqual(resto, sin);
});

test('sweepPrices: sin perRun no hay clave; con perRun cada punto trae una utilidad por corrida', () => {
  const sin = sweepPrices(PRICE);
  assert.ok(sin.points.every((p) => !('perRun' in p)));
  const con = sweepPrices({ ...PRICE, perRun: true });
  con.points.forEach((p, i) => {
    assert.strictEqual(p.perRun.expectedProfit.length, PRICE.runs);
    assert.strictEqual(p.perRun.expectedRevenue.length, PRICE.runs);
    const { perRun, ...resto } = p;
    assert.deepStrictEqual(resto, sin.points[i]);
  });
});

test('sweepPrices: sin unitCost no hay expectedProfit por corrida', () => {
  const { unitCost, ...sinCosto } = PRICE;
  const con = sweepPrices({ ...sinCosto, perRun: true });
  assert.ok(con.points.every((p) => p.perRun.expectedProfit === undefined && p.perRun.expectedRevenue.length === PRICE.runs));
});

test('CLI de credito: --per-run con --json agrega perRun; sin la bandera no', () => {
  const base = ['15', '40', '--step', '5', '--funding', '12', '--lgd', '0.45', '--rmax', '20,60', '--pd', '8', '--runs', '3', '--agents', '200', '--seed', '1', '--json'];
  const con = JSON.parse(run('credit-cli.js', [...base, '--per-run']).stdout);
  assert.strictEqual(con.perRun.profitPerApplicant.length, 3);
  assert.strictEqual(JSON.parse(run('credit-cli.js', base).stdout).perRun, undefined);
});

test('CLI de credito: --per-run sin --json, o con stress, es un error claro', () => {
  const sinJson = run('credit-cli.js', ['15', '40', '--per-run', '--funding', '12', '--lgd', '0.45', '--rmax', '20,60', '--pd', '8']);
  assert.notStrictEqual(sinJson.status, 0);
  assert.match(sinJson.stderr, /--per-run needs --format json/);
  const stress = run('credit-cli.js', ['stress', '15', '40', '--per-run', '--json']);
  assert.notStrictEqual(stress.status, 0);
  assert.match(stress.stderr, /--per-run belongs to the plain rate sweep/);
});

test('CLI de precio: sweep --json --per-run agrega perRun; otros comandos o sin json fallan', () => {
  const base = ['sweep', '3', '5', '--step', '1', '--wtp', '3,8', '--cost', '2.5', '--runs', '4', '--seed', '1', '--json'];
  const con = JSON.parse(run('cli.js', [...base, '--per-run']).stdout);
  assert.strictEqual(con.points[0].perRun.expectedProfit.length, 4);
  const sinJson = run('cli.js', ['sweep', '3', '5', '--wtp', '3,8', '--cost', '2.5', '--per-run']);
  assert.notStrictEqual(sinJson.status, 0);
  assert.match(sinJson.stderr, /--per-run needs --format json/);
  const otro = run('cli.js', ['5', '--wtp', '3,8', '--per-run', '--json']);
  assert.notStrictEqual(otro.status, 0);
  assert.match(otro.stderr, /--per-run works with prezzio sweep/);
});
