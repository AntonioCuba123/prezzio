// A rival that reacts: incumbentPrice moves with your price by a declared rule.
const assert = require('assert');
const path = require('path');
const { spawnSync } = require('child_process');
const { runAbsSimulation, sweepPrices, sensitivitySweep } = require('../src/simulation');
const { parseRule, validateReaction, rivalPriceAt } = require('../src/rival');

const root = path.join(__dirname, '..');

// 1. Rules and the rival's price
assert.deepStrictEqual(parseRule('cuts'), { rule: 'cuts:1', k: 1, cutsOnly: true });
assert.deepStrictEqual(parseRule('follow:0.5'), { rule: 'follow:0.5', k: 0.5, cutsOnly: false });
assert.deepStrictEqual(parseRule('match'), { rule: 'match', k: 1, cutsOnly: false });
for (const bad of ['', 'undercut', 'follow', 'follow:-1', 'follow:x', 'match:2', 'cuts:1:2']) assert.throws(() => parseRule(bad), /invalid rivalReaction/, bad);
const r = validateReaction({ currentPrice: 29, incumbentPrice: 19, rivalFloor: 9 });
assert.strictEqual(r.rule, 'cuts:1', 'the default rule follows your cuts');
assert.strictEqual(rivalPriceAt(r, 29), 19, 'at your price today the rival does not move');
assert.strictEqual(rivalPriceAt(r, 24), 14, 'it follows a cut');
assert.strictEqual(rivalPriceAt(r, 39), 19, 'it ignores an increase');
assert.strictEqual(rivalPriceAt(r, 10), 9, 'never below its floor');
const half = validateReaction({ rivalReaction: 'follow:0.5', currentPrice: 29, incumbentPrice: 19 });
assert.strictEqual(rivalPriceAt(half, 39), 24);
assert.strictEqual(validateReaction({}), null, 'off unless asked');
assert.throws(() => validateReaction({ rivalReaction: 'cuts', currentPrice: 29 }), /needs incumbentPrice/);
assert.throws(() => validateReaction({ rivalReaction: 'cuts', incumbentPrice: 19 }), /needs currentPrice/);
assert.throws(() => validateReaction({ currentPrice: 29, incumbentPrice: 19, rivalFloor: 25 }), /cannot be above/);
assert.ok(validateReaction({ rivalReaction: 'ignore', incumbentPrice: 19 }), 'ignore needs no current price');

// 2. ignore, and follow:0, give the same customers and decisions as no reaction at all
const market = { wtpRange: [10, 60], switchingCost: 15, incumbentShare: 0.7, incumbentPrice: 19, numAgents: 400, seed: 3 };
for (const price of [19, 29, 44]) {
  const plain = runAbsSimulation({ ...market, price });
  for (const rule of ['ignore', 'follow:0']) {
    const same = runAbsSimulation({ ...market, price, rivalReaction: rule, currentPrice: 29 });
    assert.strictEqual(same.buyCount, plain.buyCount, `${rule} at ${price}`);
    assert.strictEqual(same.incumbentBreakdown.rivalPrice, 19);
  }
}

// 3. A rival that follows your cut takes buyers back from you; a cut that is not followed does not
const cutAlone = runAbsSimulation({ ...market, price: 19 });
const cutFollowed = runAbsSimulation({ ...market, price: 19, currentPrice: 29, rivalReaction: 'cuts' });
assert.strictEqual(cutFollowed.incumbentBreakdown.rivalPrice, 9);
assert.ok(cutFollowed.buyCount < cutAlone.buyCount);

// 4. The sweep carries the rival's price at every point
const sw = sweepPrices({ ...market, minPrice: 19, maxPrice: 39, step: 5, runs: 20, unitCost: 6, currentPrice: 29, rivalReaction: 'cuts' });
assert.deepStrictEqual(sw.points.map(p => p.rivalPrice), [9, 14, 19, 19, 19]);
assert.ok(!('rivalPrice' in sweepPrices({ ...market, minPrice: 19, maxPrice: 39, step: 5, runs: 20 }).points[0]), 'no reaction, no rivalPrice');

// 5. The robustness grid, with lifetime profit: the example of docs/market.md
const cli = args => spawnSync(process.execPath, [path.join(root, 'src', 'cli.js'), ...args], { cwd: root, encoding: 'utf8', env: { ...process.env, ABS_NO_TIPS: '1' } });
const grid = cli(['--config', 'examples/software-rival.json', '--json']);
assert.strictEqual(grid.status, 0, grid.stderr);
const g = JSON.parse(grid.stdout);
assert.strictEqual(g.metric, 'lifetimeProfit');
assert.deepStrictEqual(g.scenarios.map(s => [s.name, s.bestPrice]), [['ignore', 34], ['cuts', 34], ['follow:0.5', 49], ['match', 59]]);
assert.strictEqual(g.robust.maximin.price, 34);
assert.throws(() => sensitivitySweep({ ...market, minPrice: 19, maxPrice: 39, scenarios: [{}], metric: 'lifetime' }), /needs churn/);
const table = cli(['--config', 'examples/software-rival.json', '--lang', 'es']).stdout;
const guide = require('fs').readFileSync(path.join(root, 'docs', 'market.md'), 'utf8');
for (const line of ['Precio que aguanta reaccione como reaccione el rival:', '  Mejor peor caso:       $34 (la ganancia en toda la vida del cliente es al menos $193.57 en todos los escenarios)', '  follow:0.5  $49  ($224.63) · casi óptimo $44–$49']) {
  assert.ok(table.includes(line), `the example prints: ${line}`);
  assert.ok(guide.includes(line), `docs/market.md shows: ${line}`);
}

// 6. One rule prints the rival's column; following increases warns when the price runs to the top
const one = cli(['--config', 'examples/software-rival.json', '--rival-reaction', 'match']).stdout;
assert.ok(one.includes('Rival: charges $19.00 today and reacts by "match"'));
assert.ok(one.includes('runs to the top of the range'));
const csv = cli(['--config', 'examples/software-rival.json', '--rival-reaction', 'cuts', '--format', 'csv']).stdout;
assert.ok(csv.split('\n')[0].includes('rival_price'));

// 7. Command-line errors
const err = args => { const res = cli(args); assert.notStrictEqual(res.status, 0, args.join(' ')); return res.stderr; };
assert.ok(err(['49', '--wtp', '30,80', '--current-price', '40']).includes('need --incumbent-price'));
assert.ok(err(['49', '--wtp', '30,80', '--incumbent-price', '19', '--rival-reaction', 'cuts']).includes('needs currentPrice'));
assert.ok(err(['49', '--wtp', '30,80', '--incumbent-price', '19', '--current-price', '29', '--rival-reaction', 'ignore;cuts']).includes('work with prezzio sweep'));

console.log('OK (rival)');
