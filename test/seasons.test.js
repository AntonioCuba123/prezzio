// Seasons: the same sweep per season, weighted by months, with an optional cap on what you can sell.
const assert = require('assert');
const path = require('path');
const { execFileSync, spawnSync } = require('child_process');
const { sweepPrices } = require('../src/simulation');
const { seasonalSweep } = require('../src/seasons');

const root = path.join(__dirname, '..');
const hotel = require('../examples/hotel.json');
const agro = require('../examples/agro-seasons.json');
const hotelBase = { wtpDistribution: 'segmented', segments: hotel.segments, unitCost: hotel.cost, minPrice: 120, maxPrice: 400, step: 10, runs: 200, seed: 1, numAgents: 30 };
const agroBase = { wtpDistribution: 'segmented', segments: agro.segments, marketSize: agro.marketSize, minPrice: 3, maxPrice: 14, step: 0.5, runs: 200, seed: 3, numAgents: 30 };

// 1. Seasons that change nothing give the plain sweep in every season, the same single price and no gain
const plain = sweepPrices(hotelBase);
const same = seasonalSweep({ ...hotelBase, seasons: [{ name: 'a', months: 6 }, { name: 'b', months: 6 }] });
assert.deepStrictEqual(same.seasons.map(s => s.best.price), [plain.best.profit.price, plain.best.profit.price]);
assert.strictEqual(same.annual.price, plain.best.profit.price);
assert.strictEqual(same.seasonalGain, 0);

// 2. Demand alone does not move the best price (no supply cap), and the result says so
const demandOnly = seasonalSweep({ ...hotelBase, seasons: [{ name: 'high', months: 3, demand: 1.6 }, { name: 'mid', months: 5 }, { name: 'low', months: 4, demand: 0.5 }] });
assert.deepStrictEqual(demandOnly.seasons.map(s => s.best.price), [160, 160, 160]);
assert.strictEqual(demandOnly.seasonalGain, 0);
assert.ok(demandOnly.notes.some(n => n.includes('only in demand')));

// 3. The hotel example of docs/market.md (examples/hotel-seasons.json)
const h = seasonalSweep({ ...hotelBase, seasons: require('../examples/hotel-seasons.json').seasons });
assert.deepStrictEqual(h.seasons.map(s => s.best.price), [200, 160, 150]);
assert.strictEqual(h.annual.price, 190);
assert.strictEqual(h.seasonalGain, 0.0881);

// 4. The agro example: without the harvest cap the off-season price is too low and sells tonnes you do not have
const capped = seasonalSweep({ ...agroBase, seasons: agro.seasons });
const off = capped.seasons.find(s => s.name === 'off-season');
assert.strictEqual(off.best.price, 10.5);
assert.strictEqual(off.best.sold, 50);
assert.strictEqual(off.best.supplyBinding, true);
assert.strictEqual(capped.annual.price, 6);
assert.strictEqual(capped.seasonalGain, 0.8025);
const uncapped = seasonalSweep({ ...agroBase, seasons: agro.seasons.map(({ supply: _s, ...s }) => s) });
assert.strictEqual(uncapped.seasons.find(s => s.name === 'off-season').best.price, 8);
assert.ok(uncapped.seasons.find(s => s.name === 'off-season').best.sold > 50, 'without the cap the model sells more than the harvest');

// 5. Seasonal mix of segments changes the price; cost per season too
const mix = seasonalSweep({ ...hotelBase, seasons: [{ name: 'high', months: 3, segmentShares: { budget: 0.2, standard: 0.4, premium: 0.4 } }, { name: 'low', months: 4, segmentShares: { premium: 0.05 } }] });
assert.ok(mix.seasons[0].best.price > mix.seasons[1].best.price);
assert.strictEqual(seasonalSweep({ ...hotelBase, seasons: [{ months: 6, cost: 100 }, { months: 6, cost: 150 }] }).seasons[1].best.price > 160, true);

// 6. Fixed cost is yearly and needs marketSize
const withFixed = seasonalSweep({ ...agroBase, fixedCost: 500, seasons: agro.seasons });
assert.strictEqual(withFixed.annual.net, Number((withFixed.annual.value - 500).toPrecision(10)));
assert.throws(() => seasonalSweep({ ...hotelBase, fixedCost: 500, seasons: [{ months: 12 }] }), /needs marketSize/);

// 7. Validation
const bad = (seasons, re, extra = {}) => assert.throws(() => seasonalSweep({ ...hotelBase, ...extra, seasons }), re);
bad([], /non-empty/);
bad([{ months: 0 }], /months/);
bad([{ months: 3, wtpscale: 2 }], /unknown key "wtpscale"/);
bad([{ months: 3, segmentShares: { vip: 1 } }], /unknown segment "vip"/);
bad([{ months: 3, supply: 10 }], /supply needs marketSize/);
bad([{ name: 'x', months: 3 }, { name: 'x', months: 3 }], /unique/);
bad(Array.from({ length: 13 }, () => ({ months: 1 })), /Maximum 12/);
bad([{ months: 6 }], /churn/, { churn: 0.05 });
bad([{ months: 6, cost: 1 }, { months: 6 }], /every season/, { unitCost: undefined });

// 8. The command line reads "seasons" from --config, only for sweep
const cli = args => execFileSync('node', [path.join(root, 'src', 'cli.js'), ...args], { cwd: root, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, ABS_NO_TIPS: '1' } }).toString();
const json = JSON.parse(cli(['--config', 'examples/agro-seasons.json', '--runs', '200', '--json']));
assert.strictEqual(json.annual.price, 6);
assert.strictEqual(json.seasons.find(s => s.name === 'off-season').best.price, 10.5);
const table = cli(['--config', 'examples/hotel-seasons.json', '--runs', '200', '--seed', '1']);
assert.ok(table.includes('Best single price for the whole year: $190'));
assert.ok(table.includes('(+8.8%)'));
const notSweep = spawnSync('node', [path.join(root, 'src', 'cli.js'), '49', '--config', 'examples/agro-seasons.json'], { cwd: root });
assert.notStrictEqual(notSweep.status, 0);
assert.ok(notSweep.stderr.toString().includes('works with prezzio sweep'));

// 9. The numbers in docs/market.md (in Spanish, as the guide is) are the ones the examples print with --lang es
const guide = require('fs').readFileSync(path.join(root, 'docs', 'market.md'), 'utf8');
const printedEs = cli(['--config', 'examples/hotel-seasons.json', '--runs', '200', '--seed', '1', '--lang', 'es']) + cli(['--config', 'examples/agro-seasons.json', '--lang', 'es']);
for (const line of ['Mejor precio único para todo el año: $190', '(+8.8%)', 'off-season      5      x1     $10.5   26.6%         $325.00          50 / 50 se agota', 'Mejor precio único para todo el año: $6', '(+80.3%)']) {
  assert.ok(guide.includes(line), `docs/market.md shows: ${line}`);
  assert.ok(printedEs.includes(line), `the examples print: ${line}`);
}

console.log('OK (seasons)');
