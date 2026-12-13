// Help beyond `abs --help`: `abs help [command]`, the short help of a bare `abs`, and --version.
// Everything is derived from the one USAGE text, so there is nothing to keep in sync by hand.
const style = require('../style');
const { USAGE } = require('./usage');
const { fail, suggestion } = require('./errors');

const HEADER = /^[A-Z][A-Z0-9 &/,'():-]+$/;

// { HEADER: [non-empty lines] } of the help text
function sections(text) {
  const out = {};
  let current = null;
  for (const line of text.split('\n')) {
    if (HEADER.test(line)) { current = line; out[current] = []; }
    else if (current && line !== '') out[current].push(line);
  }
  return out;
}

const SECTIONS = sections(USAGE);
const EXAMPLES = [...SECTIONS.EXAMPLES, ...(SECTIONS['MORE EXAMPLES'] || [])];
const NOT_OPTIONS = ['COMMANDS', 'EXAMPLES', 'MORE EXAMPLES', 'DOCUMENTATION'];

// "  abs sweep 20 100 ..." -> "sweep"; "  abs 49" and "  abs <price>" are not commands
const wordOf = line => (line.match(/^\s+abs ([a-z][a-z-]*)(?:\s|$)/) || [])[1];

function commandNames() {
  const names = new Set();
  for (const line of [...SECTIONS.COMMANDS, ...EXAMPLES]) { const w = wordOf(line); if (w) names.add(w); }
  return [...names];
}

// What one command uses: its line in COMMANDS, its examples, and the options the help marks with "(command)"
function commandHelp(name) {
  const synopsis = SECTIONS.COMMANDS.filter(l => wordOf(l) === name);
  const examples = EXAMPLES.filter(l => wordOf(l) === name);
  const options = Object.entries(SECTIONS).filter(([h]) => !NOT_OPTIONS.includes(h)).flatMap(([, lines]) => lines).filter(l => l.includes(`(${name})`));
  const out = [];
  if (synopsis.length) out.push(`Usage: ${synopsis[0].trim()}`, '');
  if (examples.length) out.push('EXAMPLES', ...examples, '');
  if (options.length) out.push('OPTIONS FOR THIS COMMAND', ...options, '');
  out.push('Every option: abs --help');
  return out.join('\n');
}

const DOCS = (USAGE.match(/https:\/\/\S+#readme/) || [])[0];
const CONCISE = `Usage: abs <price> | abs <command> [options]

TRY
  abs 49 --wtp 30,80            # who buys at $49 if customers would pay $30 to $80?
  abs sweep 20 100 --cost 20    # which price earns the most?
  abs-credit 15 70              # which annual loan rate earns the most?
  abs practice                  # 8 guided lessons that run real commands

The WTP range and the costs are your assumptions: replace them with your own.

Commands: ${commandNames().filter(n => n !== 'help').join(', ')}
Every option: abs --help      One command: abs help sweep
Docs: ${DOCS}`;

function showHelp(name) {
  if (name === undefined || !Number.isNaN(Number(name))) {
    console.log(style.helpText(USAGE));
    process.exit(0);
  }
  const names = commandNames();
  if (!names.includes(name)) fail(`Unknown command: ${name}`, { hint: suggestion(name, names, true) });
  console.log(commandHelp(name));
  process.exit(0);
}

function showConciseHelp() {
  console.log(style.helpText(CONCISE));
  process.exit(0);
}

function showVersion() {
  console.log(`prezzio ${require('../../package.json').version}`);
  process.exit(0);
}

module.exports = { showHelp, showConciseHelp, showVersion, commandNames, commandHelp };
