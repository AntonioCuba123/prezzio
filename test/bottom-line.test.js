// The "Bottom line" sentence of `prezzio <price>`: plain text, only in the table output, always names the WTP assumption.
const assert = require('assert');
const path = require('path');
const { spawnSync } = require('child_process');
const { bottomLine } = require('../src/cli/verdict');

const run = args => spawnSync(process.execPath, [path.join(__dirname, '..', 'src', 'cli.js'), ...args, '--seed', '1', '-q'], { encoding: 'utf8' });
const lineOf = out => out.split('\n').filter(l => l.startsWith('Bottom line:'));
const money = x => '$' + x.toFixed(2);

// the four cases, from the pure function
const base = { price: 49, pmf: 63.33, revenue: 31, money };
assert.ok(bottomLine({ ...base, profit: undefined, margin: 49 }).includes('Add --cost to see profit'), 'without a cost it asks for one');
assert.ok(bottomLine({ ...base, profit: 18.37, margin: 29 }).includes('about 63% buy') && bottomLine({ ...base, profit: 18.37, margin: 29 }).includes('$18.37 of profit'), 'positive profit');
assert.ok(bottomLine({ ...base, profit: -3, margin: -11 }).includes('every sale loses $11.00'), 'a price below the cost');
assert.ok(bottomLine({ ...base, profit: 0, margin: 0 }).includes('nothing is earned per sale'), 'a price equal to the cost');
assert.ok(bottomLine({ ...base, profit: 0, margin: 5, pmf: 0 }).includes('only 0% buy'), 'a margin that nobody pays');
for (const margin of [49, 29, -11, 0, 5]) assert.ok(bottomLine({ ...base, profit: margin === 49 ? undefined : 0, margin }).includes('WTP assumption'), 'it always names the assumption');

// through the command: one sentence, no emoji, the same numbers as the lines above it
const withCost = run(['49', '--wtp', '30,80', '--cost', '20']);
assert.strictEqual(withCost.status, 0);
assert.strictEqual(lineOf(withCost.stdout).length, 1, 'exactly one bottom line');
const profit = withCost.stdout.match(/Expected profit per potential customer: (\$[\d.,]+)/)[1];
assert.ok(lineOf(withCost.stdout)[0].includes(profit), 'the profit in the sentence is the profit printed above');
assert.ok(!/[^\x00-\x7F]/.test(lineOf(withCost.stdout)[0].replace(/[–—]/g, '-')), 'no emoji or symbols in the sentence');
assert.ok(lineOf(run(['49', '--wtp', '30,80']).stdout)[0].includes('Add --cost'), 'no cost, no profit claimed');
assert.ok(lineOf(run(['49', '--wtp', '30,80', '--cost', '60']).stdout)[0].includes('every sale loses $11.00'));

// not in machine formats, and not in the many-runs table
for (const extra of [['--format', 'json'], ['--format', 'csv'], ['--runs', '5']]) {
  const r = run(['49', '--wtp', '30,80', '--cost', '20', ...extra]);
  assert.strictEqual(r.status, 0);
  assert.ok(!r.stdout.includes('Bottom line'), `${extra.join(' ')}: no bottom line`);
}
console.log('OK (bottom line)');
