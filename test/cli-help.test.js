// Discovery: --version, prezzio help [command], the short help of a bare prezzio, and the order of --help.
const assert = require('assert');
const path = require('path');
const { spawnSync } = require('child_process');
const pkg = require('../package.json');
const { commandNames, commandHelp } = require('../src/cli/help');

const run = (file, args = []) => spawnSync(process.execPath, [path.join(__dirname, '..', 'src', file), ...args], { encoding: 'utf8', env: { ...process.env, NO_COLOR: '1' } });
const lines = s => s.trim().split('\n');

// --version: one line, the package version, exit 0, in both programs
for (const file of ['cli.js', 'credit-cli.js']) {
  const r = run(file, ['--version']);
  assert.strictEqual(r.status, 0, `${file} --version exit code`);
  assert.strictEqual(r.stdout.trim(), `prezzio ${pkg.version}`, `${file} --version prints the package version`);
  assert.strictEqual(r.stderr, '');
}

// prezzio help is the same text as prezzio --help; so is a number before --help
const full = run('cli.js', ['--help']);
assert.strictEqual(full.status, 0);
assert.strictEqual(run('cli.js', ['help']).stdout, full.stdout, 'prezzio help = prezzio --help');
assert.strictEqual(run('cli.js', ['49', '--help']).stdout, full.stdout, 'prezzio 49 --help = prezzio --help');

// prezzio help <command>: only what that command uses, and the same through <command> --help
const sweep = run('cli.js', ['help', 'sweep']);
assert.strictEqual(sweep.status, 0);
assert.strictEqual(run('cli.js', ['sweep', '--help']).stdout, sweep.stdout, 'prezzio sweep --help = prezzio help sweep');
assert.ok(sweep.stdout.startsWith('Usage: prezzio sweep <min> <max>'));
assert.ok(sweep.stdout.includes('prezzio sweep 20 100 --cost 20'), 'it shows an example of the command');
assert.ok(sweep.stdout.includes('--wtp-grid'), 'it shows an option marked for the command');
assert.ok(!sweep.stdout.includes('FEATURES') && !sweep.stdout.includes('--churn'), 'it does not show the rest of the options');
assert.ok(lines(sweep.stdout).length < 25, 'and it is short');
// every command the help names has its own help, and every line of it comes from the full help
const fullText = full.stdout;
for (const name of commandNames()) {
  const text = commandHelp(name);
  assert.ok(text.includes('Every option: prezzio --help'), `${name}: points to the full help`);
  for (const l of text.split('\n').filter(l => l.startsWith('  '))) assert.ok(fullText.includes(l), `${name}: "${l.trim()}" is in --help`);
}
// the practice command and the survey command, which are not options-heavy, still answer
assert.strictEqual(run('cli.js', ['help', 'practice']).status, 0);
assert.strictEqual(run('cli.js', ['help', 'survey']).status, 0);

// a mistyped command in help
const typo = run('cli.js', ['help', 'swep']);
assert.strictEqual(typo.status, 2);
assert.ok(typo.stderr.includes("Did you mean 'sweep'?"));
assert.strictEqual(typo.stdout, '');

// a bare prezzio: the short help on stdout, exit 0
const bare = run('cli.js');
assert.strictEqual(bare.status, 0);
assert.strictEqual(bare.stderr, '');
assert.ok(lines(bare.stdout).length <= 15, `short help, got ${lines(bare.stdout).length} lines`);
for (const t of ['Usage: prezzio', 'prezzio sweep 20 100 --cost 20', 'prezzio-credit 15 70', 'assumptions', 'prezzio --help', pkg.homepage.replace(/^.*github\.com/, 'https://github.com').replace(/#readme$/, '')]) {
  assert.ok(bare.stdout.includes(t), `short help mentions ${t}`);
}
for (const name of commandNames().filter(n => n !== 'help')) assert.ok(bare.stdout.includes(name), `short help lists ${name}`);
// bare prezzio-credit: its help, exit 0
const bareCredit = run('credit-cli.js');
assert.strictEqual(bareCredit.status, 0);
assert.ok(bareCredit.stdout.includes('Usage: prezzio-credit'));
assert.strictEqual(run('credit-cli.js', ['help']).stdout, bareCredit.stdout);

// --help: commands, then examples, then the options, and the links at the end
const pos = h => fullText.indexOf(`\n${h}\n`);
const order = ['COMMANDS', 'EXAMPLES', 'THE CUSTOMERS: WHAT THEY WOULD PAY', 'YOUR BUSINESS', 'RUN AND OUTPUT', 'FEATURES', 'COMPETITION', 'FOR ONE COMMAND', 'MORE EXAMPLES', 'DOCUMENTATION'];
for (let i = 1; i < order.length; i++) assert.ok(pos(order[i - 1]) >= 0 && pos(order[i - 1]) < pos(order[i]), `${order[i - 1]} comes before ${order[i]}`);
assert.ok(fullText.includes('--version'), '--version is documented');
assert.ok(fullText.includes(pkg.bugs.url), 'the help links to the issue tracker');
assert.ok(fullText.includes(pkg.homepage), 'the help links to the docs');

console.log('OK (cli help)');
