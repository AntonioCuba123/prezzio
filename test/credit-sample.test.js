// prezzio-credit stress --sample N --range ...: the profit of each rate across combinations drawn from the user's ranges.
process.env.PREZZIO_LANG = 'en'; // the help checks below read the English text, even on a computer in Spanish
const assert = require('assert');
const path = require('path');
const { spawnSync } = require('child_process');
const { sweepRates, stressRates } = require('../src/credit');
const { sampleStress, parseRanges, percentile } = require('../src/credit-ranges');

const close = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b}`);
const BASE = { amount: 5000, termMonths: 24, fundingCost: 0.08, opexPerLoan: 80, lgd: 0.6, pdMedian: 0.05, rmaxRange: [0.2, 0.6], numAgents: 500, runs: 3, seed: 1, step: 0.05 };
const RANGES = { fundingCost: [0.06, 0.12], pdMedian: [0.03, 0.09], rmaxAdd: [-0.1, 0.1] };

// ---- percentile ----
assert.strictEqual(percentile([5], 0.9), 5);
assert.strictEqual(percentile([0, 10], 0.5), 5);
close(percentile([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 0.1), 1, 1e-12, 'P10 of 0..10');

// ---- parseRanges: percent for funding, pd and rmax_add; plain for the rest ----
assert.deepStrictEqual(parseRanges('funding=8:14,pd=3:9,rmax_add=-10:10'), { fundingCost: [0.08, 0.14], pdMedian: [0.03, 0.09], rmaxAdd: [-0.1, 0.1] });
assert.deepStrictEqual(parseRanges('lgd=0.4:0.7,opex=60:120,pd-sensitivity=0.1:0.4,repeat-prob=0.3:0.8,rho=0.2:0.6'), { lgd: [0.4, 0.7], opexPerLoan: [60, 120], pdSensitivity: [0.1, 0.4], repeatProb: [0.3, 0.8], rho: [0.2, 0.6] });
for (const [bad, text] of [['', 'empty'], ['foo=1:2', 'use funding=LOW:HIGH'], ['funding=8', 'two numbers'], ['funding=8:x', 'two numbers'], ['funding=14:8', 'LOW is above HIGH'], ['funding=1:2,funding=3:4', 'twice'], ['funding=8:', 'two numbers']]) {
  assert.throws(() => parseRanges(bad), e => e instanceof RangeError && e.message.includes(text), `"${bad}" -> ${text}`);
}

// ---- The result: ordered, reproducible, with the structure promised ----
const a = sampleStress(0.15, 0.7, BASE, RANGES, { samples: 12, seed: 7 });
const b = sampleStress(0.15, 0.7, BASE, RANGES, { samples: 12, seed: 7 });
assert.deepStrictEqual(a, b, 'same seed, same result');
assert.notDeepStrictEqual(a.rows.map(r => r.median), sampleStress(0.15, 0.7, BASE, RANGES, { samples: 12, seed: 8 }).rows.map(r => r.median), 'another seed draws other combinations');
assert.strictEqual(a.rows.length, a.rates.length);
for (const r of a.rows) {
  assert.ok(r.p10 <= r.median && r.median <= r.p90, `P10 <= median <= P90 at ${r.rate}`);
  assert.ok(r.lossShare >= 0 && r.lossShare <= 1 && r.maxRegret >= 0);
}
assert.ok(a.rows.some(r => r.p90 > r.p10), 'ranges that move the answer give a spread');
assert.strictEqual(a.bestByMedian.median, Math.max(...a.rows.map(r => r.median)));
assert.strictEqual(a.bestByP10.p10, Math.max(...a.rows.map(r => r.p10)));
assert.strictEqual(a.minRegret.maxRegret, Math.min(...a.rows.map(r => r.maxRegret)));
assert.deepStrictEqual(a.rows.map(r => r.base), sweepRates(0.15, 0.7, BASE).rows.map(r => r.profitPerApplicant), 'base is the plain sweep');

// ---- Without a seed every combination still meets the same applicants: equal assumptions, equal results ----
const NOSEED = { ...BASE, numAgents: 100, runs: 1 }; delete NOSEED.seed;
const unseeded = sampleStress(0.15, 0.7, NOSEED, { fundingCost: [0.08, 0.08] }, { samples: 4 });
assert.ok(unseeded.rows.every(r => r.p10 === r.p90), 'a degenerate range gives P10 = P90 even without a seed');
const twin = stressRates(0.15, 0.7, NOSEED, [{ name: 'a', fundingCost: { add: 0 } }, { name: 'b', fundingCost: { add: 0 } }]);
assert.deepStrictEqual(twin.scenarios[1].sweep, twin.scenarios[2].sweep, 'stress scenarios share the applicants without a seed');
assert.deepStrictEqual(twin.scenarios[0].sweep, twin.scenarios[1].sweep, 'and so does the base');

// ---- Degenerate ranges are plain sweeps ----
const flat = sampleStress(0.15, 0.7, BASE, { fundingCost: [0.1, 0.1], pdMedian: [0.04, 0.04] }, { samples: 4, seed: 1 });
const plain = sweepRates(0.15, 0.7, { ...BASE, fundingCost: 0.1, pdMedian: 0.04 }).rows.map(r => r.profitPerApplicant);
assert.deepStrictEqual(flat.rows.map(r => r.p10), plain); assert.deepStrictEqual(flat.rows.map(r => r.p90), plain); assert.deepStrictEqual(flat.rows.map(r => r.median), plain);
assert.strictEqual(flat.minRegret.maxRegret, 0, 'identical combinations: the best rate never regrets');
assert.strictEqual(flat.minRegret.rate, flat.bestByMedian.rate, 'and it is the best rate');
const shifted = sampleStress(0.15, 0.7, BASE, { rmaxAdd: [-0.1, -0.1] }, { samples: 2, seed: 1 });
assert.deepStrictEqual(shifted.rows.map(r => r.median), sweepRates(0.15, 0.7, { ...BASE, rmaxRange: [0.1, 0.5] }).rows.map(r => r.profitPerApplicant), 'rmax_add is the sweep with --rmax shifted');

// ---- One sample is that combination; the draws stay inside the ranges ----
const one = sampleStress(0.15, 0.7, BASE, { fundingCost: [0.05, 0.15] }, { samples: 1, seed: 3 });
assert.deepStrictEqual(one.rows.map(r => r.p10), one.rows.map(r => r.p90));
const many = sampleStress(0.15, 0.7, { ...BASE, numAgents: 100, runs: 1 }, { fundingCost: [0.05, 0.15] }, { samples: 30, seed: 3 });
assert.ok(many.rows.some(r => r.p10 < r.p90), 'funding between 5% and 15% moves profit');

// ---- Repeat business and discount/prepay go through ----
const rep = sampleStress(0.15, 0.7, { ...BASE, repeatProb: 0.7, repeatCycles: 3, discountRate: 0.09, prepayRate: 0.05 }, { repeatProb: [0.2, 0.9] }, { samples: 5, seed: 1 });
assert.ok(rep.rows.some(r => r.p90 > r.p10));
assert.throws(() => sampleStress(0.15, 0.7, BASE, { repeatProb: [0.2, 0.9] }, { samples: 3, seed: 1 }), /repeat business is off/);

// ---- Refusals ----
for (const s of [0, 501, 2.5, undefined, NaN]) assert.throws(() => sampleStress(0.15, 0.7, BASE, RANGES, { samples: s, seed: 1 }), /invalid samples/, String(s));
assert.throws(() => sampleStress(0.15, 0.7, BASE, {}, { samples: 3 }), /at least one range/);
assert.throws(() => sampleStress(0.15, 0.7, BASE, { foo: [1, 2] }, { samples: 3 }), /unknown range/);
assert.throws(() => sampleStress(0.15, 0.7, BASE, { lgd: [0.7, 0.4] }, { samples: 3 }), /low <= high/);

// ---- The numbers of docs/credit.md ----
const D = sampleStress(0.15, 0.7, BASE, parseRanges('funding=6:12,pd=3:9,rmax_add=-10:10'), { samples: 20, seed: 1 });
assert.strictEqual(D.bestByMedian.rate, 0.4); close(D.bestByMedian.median, 592, 0.5, 'best median');
assert.strictEqual(D.bestByP10.rate, 0.35); close(D.bestByP10.p10, 413, 0.5, 'best P10');
assert.strictEqual(D.minRegret.rate, 0.4); close(D.minRegret.maxRegret, 54, 0.5, 'least regret');
assert.strictEqual(D.atEdge, false);

// ---- The command line ----
const CLI = path.join(__dirname, '..', 'src', 'credit-cli.js');
const H = ['--amount', '5000', '--term', '24', '--funding', '8', '--opex', '80', '--lgd', '0.6', '--pd', '5', '--rmax', '20,60', '--agents', '300', '--runs', '2', '--seed', '1', '--no-color'];
const run = args => spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8' });
const ok = run(['stress', '15', '70', '--step', '5', ...H, '--sample', '8', '--range', 'funding=6:12,rmax_add=-10:10']);
assert.strictEqual(ok.status, 0, ok.stderr);
for (const t of ['Stress by ranges:', '8 combinations drawn uniformly from your ranges', 'funding: 6.0% to 12.0%', 'shift of --rmax (points): -10 to 10', 'Best median:', 'Best P10:', 'Least regret:', 'The ranges are yours']) assert.ok(ok.stdout.includes(t), t + '\n' + ok.stdout);
assert.strictEqual(ok.stdout, run(['stress', '15', '70', '--step', '5', ...H, '--sample', '8', '--range', 'funding=6:12,rmax_add=-10:10']).stdout, 'reproducible');
const js = JSON.parse(run(['stress', '15', '70', '--step', '5', ...H, '--sample', '8', '--range', 'funding=6:12', '--json']).stdout);
assert.strictEqual(js.samples, 8); assert.deepStrictEqual(js.ranges, { fundingCost: [0.06, 0.12] }); assert.ok(js.rows.length > 5);
for (const [args, text] of [
  [['stress', '15', '70', '--sample', '8'], 'need each other'],
  [['stress', '15', '70', '--range', 'funding=6:12'], 'need each other'],
  [['stress', '15', '70', '--sample', '8', '--range', 'funding=6:12', '--scenarios', 'adverse'], 'replaces --scenarios'],
  [['stress', '15', '70', '--sample', '8', '--range', 'funding=6:12', '--scenario', 'a:funding=+3'], 'replaces --scenarios'],
  [['15', '70', '--sample', '8', '--range', 'funding=6:12'], 'belong to: prezzio-credit stress'],
  [['stress', '15', '70', '--sample', '0', '--range', 'funding=6:12'], 'invalid samples'],
  [['stress', '15', '70', '--sample', '8', '--range', 'funding=14:6'], 'LOW is above HIGH'],
  [['stress', '15', '70', '--sample', 'x', '--range', 'funding=6:12'], '--sample must be a number']
]) {
  const r = run([...args, ...H]);
  assert.strictEqual(r.status, 2, args.join(' ')); assert.strictEqual(r.stdout, '', 'nothing on stdout when it fails');
  assert.ok(r.stderr.includes(text), `${args.join(' ')}: ${r.stderr}`);
}
assert.ok(run(['--help']).stdout.includes('--sample N --range R'), 'the help lists it');
console.log('OK (credit sample)');
