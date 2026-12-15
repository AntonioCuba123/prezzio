// prezzio-credit stress: the extra keys of a scenario (rmax, pdSensitivity, opex, repeatProb) in src/credit-shifts.js.
process.env.PREZZIO_LANG = 'en'; // the help checks below read the English text, even on a computer in Spanish
const assert = require('assert');
const path = require('path');
const { spawnSync } = require('child_process');
const { stressRates, sweepRates } = require('../src/credit');
const { shiftRmax } = require('../src/credit-shifts');

const close = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b}`);
const BASE = { amount: 5000, termMonths: 24, fundingCost: 0.08, opexPerLoan: 80, lgd: 0.6, pdMedian: 0.05, rmaxRange: [0.2, 0.6], numAgents: 400, runs: 3, seed: 1, step: 0.05 };

// ---- A scenario without the new keys is what it was: same params keys, same sweeps ----
const old = stressRates(0.15, 0.7, BASE, ['adverse']);
assert.deepStrictEqual(Object.keys(old.scenarios[1].params), ['fundingCost', 'pdMedian', 'lgd', 'rho']);
const plain = sweepRates(0.15, 0.7, { ...BASE, ...old.scenarios[1].params });
assert.deepStrictEqual(old.scenarios[1].sweep, plain, 'the scenario is the sweep with those parameters');

// ---- rmax: a shifted range gives the sweep with the range already shifted ----
const down = stressRates(0.15, 0.7, BASE, [{ name: 'weak', rmax: { add: -0.1 } }]);
assert.deepStrictEqual(down.scenarios[1].params.rmaxRange, [0.1, 0.5]);
assert.deepStrictEqual(down.scenarios[1].sweep, sweepRates(0.15, 0.7, { ...BASE, rmaxRange: [0.1, 0.5] }), 'rmax add = sweep with --rmax already shifted');
assert.deepStrictEqual(down.scenarios[0].sweep, sweepRates(0.15, 0.7, BASE), 'base untouched');
assert.ok(down.scenarios[1].sweep.optimalByProfit.rate < down.scenarios[0].sweep.optimalByProfit.rate, 'lower tolerance, lower best rate');
const scaled = stressRates(0.15, 0.7, BASE, [{ name: 'x', rmax: { mul: 0.8 } }]);
close(scaled.scenarios[1].params.rmaxRange[0], 0.16, 1e-12, 'mul scales the low end'); close(scaled.scenarios[1].params.rmaxRange[1], 0.48, 1e-12, 'and the high end');
assert.deepStrictEqual(shiftRmax([0.2, 0.6], { add: -0.25 }), { value: [0, 0.35], clamped: true }, 'the low end stops at 0 and says so');
assert.throws(() => shiftRmax([0.2, 0.6], { set: 0.3 }), /use exactly one of add or mul/);
assert.throws(() => shiftRmax([0.2, 0.6], { add: -0.7 }), /empty range/);
assert.throws(() => shiftRmax([0.2, 0.6], { add: 0.1, mul: 2 }), RangeError);

// ---- pdSensitivity and opex: the same, by hand ----
const mix = stressRates(0.15, 0.7, BASE, [{ name: 'm', pdSensitivity: { mul: 2 }, opexPerLoan: { add: 40 } }]);
assert.strictEqual(mix.scenarios[1].params.pdSensitivity, 0.3);
assert.strictEqual(mix.scenarios[1].params.opexPerLoan, 120);
assert.deepStrictEqual(mix.scenarios[1].sweep, sweepRates(0.15, 0.7, { ...BASE, pdSensitivity: 0.3, opexPerLoan: 120 }));
assert.ok(mix.scenarios[1].sweep.optimalByProfit.profitPerApplicant < mix.scenarios[0].sweep.optimalByProfit.profitPerApplicant);
const capped = stressRates(0.15, 0.7, BASE, [{ name: 'c', pdSensitivity: { add: 99 } }]);
assert.strictEqual(capped.scenarios[1].params.pdSensitivity, 5); assert.deepStrictEqual(capped.scenarios[1].clamped, ['pdSensitivity']);
assert.throws(() => stressRates(0.15, 0.7, BASE, [{ name: 'b', opexPerLoan: { add: 1, mul: 2 } }]), /exactly one of add, mul, set/);

// ---- repeatProb: only meaningful if repeat business is on ----
assert.throws(() => stressRates(0.15, 0.7, BASE, [{ name: 'r', repeatProb: { add: -0.1 } }]), /repeat business is off/);
const R = { ...BASE, repeatProb: 0.7, repeatCycles: 3 };
const rep = stressRates(0.15, 0.7, R, [{ name: 'fewer', repeatProb: { add: -0.4 } }]);
close(rep.scenarios[1].params.repeatProb, 0.3, 1e-12, 'repeatProb');
assert.deepStrictEqual(rep.scenarios[1].sweep, sweepRates(0.15, 0.7, { ...R, repeatProb: 0.3 }));
assert.ok(rep.scenarios[1].sweep.rows[0].loansPerBorrower < rep.scenarios[0].sweep.rows[0].loansPerBorrower, 'fewer come back');

// ---- It works together with the existing keys and with discount/prepay ----
const all = stressRates(0.15, 0.7, { ...BASE, discountRate: 0.1, prepayRate: 0.05 }, ['adverse', { name: 'weak', fundingCost: { add: 0.02 }, rmax: { add: -0.05 } }]);
assert.deepStrictEqual(all.scenarios[2].params.rmaxRange, [0.15, 0.55]);
assert.ok(all.robust.minRegret.rate > 0);

// ---- The numbers of docs/credit.md ----
const DOC = { amount: 5000, termMonths: 24, fundingCost: 0.08, opexPerLoan: 80, lgd: 0.6, pdMedian: 0.05, rmaxRange: [0.2, 0.6], numAgents: 1000, runs: 10, seed: 1, step: 0.05 };
const d = stressRates(0.15, 0.7, DOC, [{ name: 'weak', rmax: { add: -0.1 } }, { name: 'cost', pdSensitivity: { mul: 2 }, opexPerLoan: { add: 40 } }]);
assert.strictEqual(d.scenarios[0].sweep.optimalByProfit.rate, 0.35); close(d.scenarios[0].sweep.optimalByProfit.profitPerApplicant, 671, 0.5, 'base');
assert.strictEqual(d.scenarios[1].sweep.optimalByProfit.rate, 0.3); close(d.scenarios[1].sweep.optimalByProfit.profitPerApplicant, 402, 0.5, 'weak demand');
assert.strictEqual(d.robust.maximin.rate, 0.3); close(d.robust.maximin.worstProfit, 402, 0.5, 'best worst case');
assert.strictEqual(d.robust.minRegret.rate, 0.35); close(d.robust.minRegret.maxRegret, 19, 0.5, 'least regret');

// ---- The command line ----
const CLI = path.join(__dirname, '..', 'src', 'credit-cli.js');
const run = args => spawnSync(process.execPath, [CLI, 'stress', '15', '70', '--step', '5', '--amount', '5000', '--term', '24', '--funding', '8', '--opex', '80', '--lgd', '0.6', '--pd', '5', '--rmax', '20,60', '--agents', '300', '--runs', '2', '--seed', '1', '--no-color', ...args], { encoding: 'utf8' });
const ok = run(['--scenario', 'Weak:rmax=-10,pd-sensitivity=x2,opex=+40']);
assert.strictEqual(ok.status, 0, ok.stderr);
assert.ok(ok.stdout.includes('Other assumptions changed by a scenario:'), ok.stdout);
assert.ok(ok.stdout.includes('Weak: highest accepted rate between 10.0% and 50.0%; PD sensitivity 0.3; cost per loan 120'), ok.stdout);
assert.ok(!run(['--scenario', 'Bad:funding=+3']).stdout.includes('Other assumptions'), 'no line when nothing extra changed');
const json = JSON.parse(run(['--scenario', 'Weak:rmax=x0.5', '--format', 'json']).stdout);
close(json.scenarios[1].params.rmaxRange[1], 0.3, 1e-12, 'json carries the shifted range');
const a = run(['--scenario', 'A:funding=+3']), b = run(['--scenario', 'A:funding=+3']);
assert.strictEqual(a.stdout, b.stdout, 'reproducible');
for (const [args, text] of [
  [['--scenario', 'a:rmax=15'], 'rmax moves the range, it cannot be set'],
  [['--scenario', 'a:rmax=-80'], 'empty range'],
  [['--scenario', 'a:repeat-prob=-0.1'], 'repeat business is off'],
  [['--scenario', 'a:foo=1'], 'is not funding=, pd=, lgd=, rho=, rmax=, pd-sensitivity=, opex= or repeat-prob='],
  [['--scenario', 'a:opex=abc'], 'is not a number']
]) {
  const r = run(args);
  assert.strictEqual(r.status, 2, args.join(' ')); assert.strictEqual(r.stdout, '', 'nothing on stdout when it fails');
  assert.ok(r.stderr.includes(text), `${args.join(' ')}: ${r.stderr}`);
}
const okRep = run(['--repeat-prob', '0.7', '--cycles', '3', '--scenario', 'Fewer:repeat-prob=-0.3']);
assert.strictEqual(okRep.status, 0, okRep.stderr); assert.ok(okRep.stdout.includes('repeat probability 0.4'), okRep.stdout);
assert.ok(spawnSync(process.execPath, [CLI, '--help'], { encoding: 'utf8' }).stdout.includes('pd-sensitivity=x2'), 'the help lists the keys');
console.log('OK (credit stress keys)');
