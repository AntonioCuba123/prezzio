// Where a command line error is reported: what failed, what to try, where the help is.
// stdout stays empty and the exit code is 1. The whole help text is not dumped: it buried the message.
const style = require('../style');
const { closest } = require('./suggest');

// fail(message, { hint, program }): hint is one extra line ("Did you mean ...?"); program names the help command
function fail(msg, { hint, program = 'abs' } = {}) {
  if (msg) console.error(style.colorFor(process.stderr) ? style.red(msg) : msg);
  if (hint) console.error(hint);
  console.error(`Run '${program} --help' for the options.`);
  process.exit(1);
}

// "Did you mean --wtp?" for a mistyped word, or undefined when nothing is close
function suggestion(word, candidates, quote = false) {
  const c = closest(word, candidates);
  return c ? `Did you mean ${quote ? `'${c}'` : c}?` : undefined;
}

// The hint for an unknown option. --flag=value is a habit from other tools: here the value goes after a space.
function optionHint(flag, known) {
  const eq = flag.indexOf('=');
  if (eq > 2 && known.includes(flag.slice(0, eq))) return `Write the value after a space: ${flag.slice(0, eq)} ${flag.slice(eq + 1)}`;
  return suggestion(flag, known);
}

// A word that starts with a dash and a letter is an option; "-5" is still a number
const looksLikeOption = a => a.startsWith('--') || /^-[A-Za-z]/.test(a);

module.exports = { fail, suggestion, optionHint, looksLikeOption };
