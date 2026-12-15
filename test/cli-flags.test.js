// --json (same as --format json) and -q / --quiet (hides the Tip lines, never warnings or errors).
process.env.PREZZIO_LANG = 'en'; // the help checks below read the English text, even on a computer in Spanish
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const run = (file, args, env = {}) => spawnSync(process.execPath, [path.join(__dirname, '..', 'src', file), ...args], { encoding: 'utf8', env: { ...process.env, ...env } });
const PRICE = ['49', '--wtp', '30,80', '--seed', '1'];
const SWEEP = ['sweep', '3', '10', '--step', '1', '--wtp', '3,8', '--cost', '1.5', '--runs', '2', '--seed', '1'];
const CREDIT = ['15', '25', '--step', '10', '--agents', '50', '--runs', '1', '--seed', '1'];

// --json is exactly --format json: same stdout, same stderr, valid JSON, never colored
for (const [file, args] of [['cli.js', PRICE], ['cli.js', SWEEP], ['credit-cli.js', CREDIT], ['credit-cli.js', ['stress', ...CREDIT, '--scenarios', 'adverse']]]) {
  const long = run(file, [...args, '--format', 'json'], { FORCE_COLOR: '1' });
  const short = run(file, [...args, '--json'], { FORCE_COLOR: '1' });
  const label = `${file} ${args.join(' ')}`;
  assert.strictEqual(long.status, 0, `${label}: --format json runs`);
  assert.strictEqual(short.status, 0, `${label}: --json runs`);
  assert.strictEqual(short.stdout, long.stdout, `${label}: --json = --format json (stdout)`);
  assert.strictEqual(short.stderr, long.stderr, `${label}: --json = --format json (stderr)`);
  JSON.parse(short.stdout);
  assert.ok(!short.stdout.includes('\x1b') && !short.stderr.includes('\x1b'), `${label}: json is never colored`);
}
// the order does not matter, and saying it twice is fine
assert.strictEqual(run('cli.js', ['--json', ...PRICE]).stdout, run('cli.js', [...PRICE, '--format', 'json']).stdout);
assert.strictEqual(run('cli.js', [...PRICE, '--format', 'json', '--json']).status, 0);
assert.strictEqual(run('cli.js', [...PRICE, '--json', '--format', 'json']).status, 0);
// --json wins over a format written in --config, like any flag
const cfg = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'prezzio-flags-')), 'market.json');
fs.writeFileSync(cfg, JSON.stringify({ price: 49, wtp: '30,80', seed: 1, format: 'csv' }));
const fromCfg = run('cli.js', ['--config', cfg, '--json']);
assert.strictEqual(fromCfg.status, 0, fromCfg.stderr);
JSON.parse(fromCfg.stdout);

// --json cannot disagree with --format, in either order, in both programs
function conflicts(file, args, format) {
  const r = run(file, args);
  assert.strictEqual(r.status, 2, args.join(' '));
  assert.strictEqual(r.stdout, '', `${args.join(' ')}: nothing on stdout`);
  assert.ok(r.stderr.includes(`--json cannot be combined with --format ${format}`), `${args.join(' ')}: ${r.stderr}`);
}
conflicts('cli.js', [...PRICE, '--json', '--format', 'csv'], 'csv');
conflicts('cli.js', [...PRICE, '--format', 'csv', '--json'], 'csv');
conflicts('credit-cli.js', [...CREDIT, '--json', '--format', 'table'], 'table');
// --json alone is not a command, and a typo is corrected
assert.ok(run('cli.js', ['--json']).stderr.includes('Give a price or a command'));
assert.ok(run('cli.js', [...PRICE, '--jsno']).stderr.includes('Did you mean --json?'));
assert.ok(run('credit-cli.js', [...CREDIT, '--quite']).stderr.includes('Did you mean --quiet?'));

// -q / --quiet: the Tip line goes, the data and the warnings stay
const tip = run('cli.js', PRICE);
assert.ok(tip.stderr.startsWith('Tip:'), 'without -q there is a Tip line (control)');
for (const flag of ['-q', '--quiet']) {
  const quiet = run('cli.js', [...PRICE, flag]);
  assert.strictEqual(quiet.status, 0);
  assert.strictEqual(quiet.stderr, '', `${flag}: no Tip line`);
  assert.strictEqual(quiet.stdout, tip.stdout, `${flag}: stdout is the same`);
}
const quietJson = run('cli.js', [...SWEEP, '--json', '-q']);
assert.strictEqual(quietJson.stdout, run('cli.js', [...SWEEP, '--json']).stdout, '-q does not change the data');
assert.ok(!quietJson.stderr.includes('Tip:'), '-q hides the tip of a sweep');
// a warning on stderr (the best price at the edge of the range) is still printed with -q
const edge = run('cli.js', ['sweep', '3', '4', '--step', '1', '--wtp', '3,8', '--cost', '1', '--runs', '2', '--seed', '1', '--json', '-q']);
assert.ok(edge.stderr.includes('end of the evaluated range'), `the edge warning survives -q: ${edge.stderr}`);
assert.ok(!edge.stderr.includes('Tip:'));
// a warning in the table (price below cost) is still printed with -q
assert.ok(run('cli.js', ['5', '--cost', '10', '--wtp', '3,8', '--seed', '1', '-q']).stdout.includes('below the cost'));
// the environment variable that already existed does the same
assert.strictEqual(run('cli.js', PRICE, { ABS_NO_TIPS: '1' }).stderr, '');

// prezzio-credit prints no tips: -q is accepted so a script can use it with both tools, and changes nothing
const plain = run('credit-cli.js', CREDIT);
for (const flag of ['-q', '--quiet']) {
  const q = run('credit-cli.js', [...CREDIT, flag]);
  assert.strictEqual(q.status, 0);
  assert.strictEqual(q.stdout, plain.stdout, `prezzio-credit ${flag}: same output`);
  assert.strictEqual(q.stderr, '');
}

// both are documented in each help
for (const [file, flags] of [['cli.js', ['--json', '-q, --quiet']], ['credit-cli.js', ['--json', '-q, --quiet']]]) {
  const help = run(file, ['--help']).stdout;
  for (const f of flags) assert.ok(help.includes(f), `${file} --help documents ${f}`);
}

console.log('OK (cli flags)');
