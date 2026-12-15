// Churn that depends on the price: --churn-slope and --churn-ref-price.
process.env.PREZZIO_LANG = 'en'; // the help checks below read the English text, even on a computer in Spanish
const assert = require('assert');
const path = require('path');
const { spawnSync } = require('child_process');
const { computeLifetime, sweepPrices, runAbsSimulation } = require('../src/simulation');
const { churnAt } = require('../src/churn');

const close = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b}`);

// ---- The line: churn at the reference price is the observed churn; K is churn added per +100% of price ----
const life = { churn: 0.05, horizon: 12, discount: 0, churnSlope: 0.02, churnRefPrice: 50 };
close(churnAt(life, 50), 0.05, 1e-12, 'at the reference price');
close(churnAt(life, 100), 0.07, 1e-12, '+100% of price adds K');
close(churnAt(life, 75), 0.06, 1e-12, '+50% of price adds K / 2');
close(churnAt(life, 25), 0.04, 1e-12, 'a lower price lowers churn');
assert.strictEqual(churnAt({ churn: 0.05, churnSlope: 1, churnRefPrice: 10 }, 1000), 1, 'kept at 1');
assert.strictEqual(churnAt({ churn: 0.05, churnSlope: -1, churnRefPrice: 10 }, 1000), 0, 'kept at 0 (a negative slope is allowed)');
assert.strictEqual(churnAt({ churn: 0.05 }, 1000), 0.05, 'no slope: the same churn at every price');

// ---- By hand: LTV of 12 months at 7% churn, no discount, margin 90 ----
const hand = computeLifetime({ price: 100, unitCost: 10, life, buyRate: 0.5 });
const geo = (1 - Math.pow(0.93, 12)) / 0.07;
close(hand.ltv, 90 * geo, 1e-4, 'LTV uses the churn of this price');
close(hand.churnAtPrice, 0.07, 1e-9, 'reports the churn it used');
close(hand.expectedMonths, Math.round(geo * 100) / 100, 1e-9, 'expected months');

// ---- Off means identical: a slope of 0 gives the same lifetime numbers as no slope (except the extra field) ----
const flat = { churn: 0.05, horizon: 12, discount: 0.01, cac: 80 };
const a = computeLifetime({ price: 60, unitCost: 6, life: flat, buyRate: 0.4 });
const { churnAtPrice, ...b } = computeLifetime({ price: 60, unitCost: 6, life: { ...flat, churnSlope: 0, churnRefPrice: 30 }, buyRate: 0.4 });
assert.deepStrictEqual(b, a, 'slope 0 changes nothing');
assert.ok(!('churnAtPrice' in a), 'no extra field without a slope');

// ---- The engine: a steeper slope lowers the price that maximizes lifetime profit ----
const SWEEP = { wtpRange: [20, 120], unitCost: 6, numAgents: 400, runs: 3, seed: 1, churn: 0.05, horizon: 24, cac: 40, churnRefPrice: 40 };
const best = k => sweepPrices({ minPrice: 30, maxPrice: 120, ...SWEEP, step: 5, ...(k === undefined ? { churnRefPrice: undefined } : { churnSlope: k }) }).best.lifetime.price;
const p0 = best(undefined), p1 = best(0.03), p2 = best(0.12);
assert.ok(p1 <= p0 && p2 <= p1 && p2 < p0, `lifetime price falls as the slope rises: ${p0} ${p1} ${p2}`);
const r = runAbsSimulation({ price: 80, wtpRange: [20, 120], unitCost: 6, numAgents: 200, seed: 1, churn: 0.05, churnSlope: 0.03, churnRefPrice: 40 });
close(r.lifetime.churnAtPrice, 0.05 + 0.03 * (80 - 40) / 40, 1e-9, 'single price result');
assert.strictEqual(r.lifetime.churnSlope, 0.03);

// ---- Validation in the library ----
for (const [bad, re] of [
  [{ churnSlope: 0.01, churnRefPrice: 40 }, /need churn/],
  [{ churn: 0.05, churnSlope: 0.01 }, /needs churnRefPrice/],
  [{ churn: 0.05, churnRefPrice: 40 }, /needs churnSlope/],
  [{ churn: 0.05, churnSlope: 0.01, churnRefPrice: 0 }, /churnRefPrice/],
  [{ churn: 0.05, churnSlope: NaN, churnRefPrice: 40 }, /churnSlope/]
]) assert.throws(() => runAbsSimulation({ price: 50, wtpRange: [20, 100], numAgents: 50, seed: 1, ...bad }), re, JSON.stringify(bad));

// ---- The command line ----
const CLI = path.join(__dirname, '..', 'src', 'cli.js');
const run = args => spawnSync(process.execPath, [CLI, ...args, '--no-color', '-q'], { encoding: 'utf8' });
const base = ['60', '--wtp', '20,100', '--cost', '6', '--agents', '300', '--seed', '1', '--churn', '0.05', '--cac', '80'];
const off = run(base), on = run([...base, '--churn-slope', '0.05', '--churn-ref-price', '30']);
assert.strictEqual(off.status, 0); assert.strictEqual(on.status, 0);
assert.ok(off.stdout.includes('churn 5% a month') && !off.stdout.includes('at this price'), 'off: the line is the old one');
assert.ok(on.stdout.includes('churn 10% a month at this price, 5% at $30.00'), `on: ${on.stdout}`);
assert.strictEqual(JSON.parse(run([...base, '--json']).stdout).lifetime.churn, 0.05);
const js = JSON.parse(run([...base, '--churn-slope', '0.05', '--churn-ref-price', '30', '--json']).stdout).lifetime;
assert.strictEqual(js.churnSlope, 0.05); close(js.churnAtPrice, 0.1, 1e-9, 'json churnAtPrice');
// a negative slope (retention improves with price) is allowed, as in the library: 0.05 - 0.02 x (60 - 30) / 30 = 0.03
const neg = run([...base, '--churn-slope', '-0.02', '--churn-ref-price', '30', '--json']);
assert.strictEqual(neg.status, 0, neg.stderr); close(JSON.parse(neg.stdout).lifetime.churnAtPrice, 0.03, 1e-9, 'negative slope');
assert.strictEqual(run([...base, '--churn-slope', 'x', '--churn-ref-price', '30']).status, 2, 'a slope that is not a number is refused');
assert.strictEqual(run([...base, '--churn-slope', '', '--churn-ref-price', '30']).status, 2, 'a blank slope is refused');
for (const [args, text] of [
  [['60', '--wtp', '20,100', '--churn-slope', '0.05', '--churn-ref-price', '30'], 'need --churn'],
  [[...base, '--churn-slope', '0.05'], 'go together'],
  [[...base, '--churn-ref-price', '30'], 'go together'],
  [[...base, '--churn-slope', 'x', '--churn-ref-price', '30'], '--churn-slope must be a number']
]) {
  const e = run(args);
  assert.strictEqual(e.status, 2, args.join(' '));
  assert.strictEqual(e.stdout, '', 'nothing on stdout when it fails');
  assert.ok(e.stderr.includes(text), `${args.join(' ')}: ${e.stderr}`);
}
assert.ok(run(['--help']).stdout.includes('--churn-slope'), 'the help lists the options');
console.log('OK (churn slope)');
