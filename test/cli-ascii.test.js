// ASCII result boxes: drawn only where a person is looking (a terminal, or color forced) and color is allowed.
// Piped, json/csv, NO_COLOR and --no-color keep the plain text, byte for byte.
const assert = require('assert');
const path = require('path');
const { spawnSync } = require('child_process');
const ascii = require('../src/cli/ascii');

const run = (file, args, env = {}) => {
  const e = { ...process.env, ...env };
  for (const k of ['NO_COLOR', 'FORCE_COLOR']) if (env[k] === undefined) delete e[k];
  return spawnSync(process.execPath, [path.join(__dirname, '..', 'src', file), ...args], { encoding: 'utf8', env: e });
};
const strip = s => s.replace(/\x1b\[[0-9;]*m/g, '');
const PRICE = ['49', '--wtp', '30,80', '--cost', '15', '--seed', '1'];
const RUNS = [...PRICE, '--runs', '5'];
const CREDIT = ['15', '25', '--step', '10', '--agents', '50', '--runs', '1', '--seed', '1'];
const isBox = out => /^\+-.*-\+$/m.test(strip(out)) && /^\|/m.test(strip(out));

// helpers are pure and bounded
assert.strictEqual(ascii.meter(0.5, 10), '[#####-----]');
assert.strictEqual(ascii.meter(2, 4), '[####]');
assert.strictEqual(ascii.meter(-1, 4), '[----]');
assert.strictEqual(ascii.meter(NaN, 4), '[----]');
assert.strictEqual(ascii.bar(5, 10, 10), '#####');
assert.strictEqual(ascii.bar(0.01, 10, 10), '#', 'a tiny positive value still shows');
assert.strictEqual(ascii.bar(-3, 10, 10), '');
assert.strictEqual(ascii.bar(3, 0, 10), '');
assert.strictEqual(ascii.width(200), 64);
assert.strictEqual(ascii.width(20), 40);
assert.strictEqual(ascii.width(undefined), 64);
const sample = ascii.box('TITLE', ['one', 'x'.repeat(200)], 40);
assert.ok(sample.every(l => l.length === 40), 'every line of a box has the same width, long lines are cut');
assert.ok(sample[2].endsWith('... |'));

// with color forced, every command draws its box, in pure ASCII within 64 columns
for (const [label, file, args] of [['one price', 'cli.js', PRICE], ['many runs', 'cli.js', RUNS], ['prezzio-credit', 'credit-cli.js', CREDIT]]) {
  const r = run(file, args, { FORCE_COLOR: '1' });
  assert.strictEqual(r.status, 0, label);
  assert.ok(isBox(r.stdout), `${label}: box on a human-facing output`);
  const boxLines = strip(r.stdout).split('\n').filter(l => /^[+|]/.test(l));
  assert.ok(boxLines.every(l => /^[\x20-\x7e]+$/.test(l) && l.length <= 64), `${label}: pure ASCII, 64 columns at most`);
  assert.ok(new Set(boxLines.map(l => l.length)).size === 1, `${label}: straight edges`);
}
assert.ok(/Buy .*\[#+-*\]/.test(strip(run('cli.js', PRICE, { FORCE_COLOR: '1' }).stdout)), 'buyers meter');
assert.ok(/Take-up .*\[#+-*\]/.test(strip(run('credit-cli.js', CREDIT, { FORCE_COLOR: '1' }).stdout)), 'take-up meter');
assert.ok(/Avg PD of booked loans: \d/.test(strip(run('credit-cli.js', CREDIT, { FORCE_COLOR: '1' }).stdout)), 'PD of the booked loans');
const text = strip(run("cli.js", PRICE, { FORCE_COLOR: "1" }).stdout);
// the box repeats the figures of the text above (money and the PMF score); the shares of buyers are derived from its counts
// the box repeats the figures of the text above (money and the PMF score); the shares of buyers are derived from its counts
for (const n of text.match(/^\|.*\|$/gm).join(' ').match(/-?\$\d+(\.\d+)?|\d+\.\d+%/g)) assert.ok(text.indexOf(n) < text.indexOf('+-'), `box figure ${n} appears in the text above`);

// below the cost: the box says it too
assert.ok(/\[!\] The price is below the cost/.test(strip(run('cli.js', ['49', '--wtp', '30,80', '--cost', '60', '--seed', '1'], { FORCE_COLOR: '1' }).stdout)));

// piped, NO_COLOR, --no-color, json and csv: no box, and the plain text is the same as the forced one without the box
for (const [label, file, args, env] of [
  ['piped', 'cli.js', PRICE, {}], ['NO_COLOR', 'cli.js', PRICE, { FORCE_COLOR: '1', NO_COLOR: '1' }], ['--no-color', 'cli.js', [...PRICE, '--no-color'], { FORCE_COLOR: '1' }],
  ['json', 'cli.js', [...PRICE, '--json'], { FORCE_COLOR: '1' }], ['csv', 'cli.js', [...PRICE, '--format', 'csv'], { FORCE_COLOR: '1' }],
  ['runs piped', 'cli.js', RUNS, {}], ['credit piped', 'credit-cli.js', CREDIT, {}], ['credit NO_COLOR', 'credit-cli.js', CREDIT, { FORCE_COLOR: '1', NO_COLOR: '1' }], ['credit json', 'credit-cli.js', [...CREDIT, '--json'], { FORCE_COLOR: '1' }]
]) {
  const r = run(file, args, env);
  assert.strictEqual(r.status, 0, label);
  assert.ok(!isBox(r.stdout) && !/\[#*-*\]/.test(r.stdout), `${label}: no box`);
}
const forced = strip(run('cli.js', PRICE, { FORCE_COLOR: '1' }).stdout);
assert.strictEqual(run('cli.js', PRICE).stdout + '\n' + forced.slice(forced.indexOf('+-')), forced, 'the only difference is the box');

console.log('cli-ascii tests OK');
