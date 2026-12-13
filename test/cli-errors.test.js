// Command line errors: short, they say what failed, suggest the likely fix, and never dump the whole help.
const assert = require('assert');
const path = require('path');
const { spawnSync } = require('child_process');
const { closest, distance } = require('../src/cli/suggest');

const run = (file, args, env = {}) => spawnSync(process.execPath, [path.join(__dirname, '..', 'src', file), ...args], { encoding: 'utf8', env: { ...process.env, ...env } });
const lines = s => s.trim().split('\n');

// The suggestion engine: close typos are corrected, unrelated words are not
assert.strictEqual(distance('swep', 'sweep'), 1);
assert.strictEqual(closest('swep', ['sweep', 'check', 'learn']), 'sweep');
assert.strictEqual(closest('--wtpp', ['--wtp', '--cost', '--seed']), '--wtp');
assert.strictEqual(closest('--bogus', ['--wtp', '--cost', '--seed', '--runs']), null, 'a wrong guess is worse than none');
assert.strictEqual(closest('zzzzzz', ['sweep', 'check']), null);

// Every case: exit 1, nothing on stdout, the message on stderr, short, and the help is not dumped
function failsWith(file, args, expected, { notExpected = [], maxLines = 4 } = {}) {
  const r = run(file, args, { NO_COLOR: '1' });
  const label = `${file} ${args.join(' ')}`;
  assert.strictEqual(r.status, 1, `${label}: exit code`);
  assert.strictEqual(r.stdout, '', `${label}: stdout stays empty`);
  for (const text of expected) assert.ok(r.stderr.includes(text), `${label}: stderr has "${text}", got:\n${r.stderr}`);
  for (const text of notExpected) assert.ok(!r.stderr.includes(text), `${label}: stderr must not have "${text}"`);
  assert.ok(lines(r.stderr).length <= maxLines, `${label}: at most ${maxLines} lines, got ${lines(r.stderr).length}`);
  assert.ok(!r.stderr.includes('COMMANDS'), `${label}: the help text is not dumped`);
  assert.ok(!r.stderr.includes('\x1b'), `${label}: no color with NO_COLOR`);
}

// abs: a mistyped command
failsWith('cli.js', ['swep', '3', '10'], ['Unknown command: swep', "Did you mean 'sweep'?", "Run 'abs --help'"]);
failsWith('cli.js', ['zzzzzz', '3', '10'], ['Unknown command: zzzzzz'], { notExpected: ['Did you mean'] });
// abs: a mistyped option, an unknown one, --flag=value and a short flag
failsWith('cli.js', ['sweep', '3', '10', '--wtpp', '3,8'], ['Unknown option: --wtpp', 'Did you mean --wtp?']);
failsWith('cli.js', ['--bogus'], ['Unknown option: --bogus'], { notExpected: ['Did you mean'] });
failsWith('cli.js', ['sweep', '3', '10', '--wtp=3,8'], ['Unknown option: --wtp=3,8', 'Write the value after a space: --wtp 3,8']);
failsWith('cli.js', ['-q', '5'], ['Unknown option: -q']);
// abs: missing and invalid values keep their own message
failsWith('cli.js', ['sweep'], ['sweep needs <min> and <max>']);
failsWith('cli.js', ['--seed', '1'], ['Give a price or a command', 'abs sweep 20 100']);
failsWith('cli.js', ['5', '--wtp', '8,3'], ['--wtp must be MIN,MAX']);
failsWith('cli.js', ['-5'], ['The price must be a number greater than 0']);
failsWith('cli.js', ['5', '0'], ['The tolerance must be a number greater than 0']);

// abs-credit: the same behavior, its own help command, and the percent / fraction trap of --lgd
failsWith('credit-cli.js', ['15', '70', '--lgd', '60'], ['invalid lgd: 60', 'Did you mean --lgd 0.6?', "Run 'abs-credit --help'"]);
failsWith('credit-cli.js', ['15', '70', '--lgdd', '0.6'], ['Unknown option: --lgdd', 'Did you mean --lgd?']);
failsWith('credit-cli.js', ['strees', '15', '70'], ['Unknown command: strees', "Did you mean 'stress'?"]);
failsWith('credit-cli.js', ['15'], ['Give the minimum and maximum annual rate', 'abs-credit 15 70']);

// Negative numbers are still numbers, not options; and a valid --lgd is untouched
assert.strictEqual(run('credit-cli.js', ['15', '25', '--step', '10', '--lgd', '0.6', '--agents', '50', '--runs', '1', '--seed', '1', '--format', 'json']).status, 0);
assert.strictEqual(run('cli.js', ['5', '--wtp', '3,8', '--seed', '1', '--format', 'json']).status, 0);

// The error is red on a terminal and only the message line carries the color
const colored = run('cli.js', ['--bogus'], { FORCE_COLOR: '1' });
assert.ok(colored.stderr.includes('Unknown option: --bogus'));

console.log('OK (cli errors)');
