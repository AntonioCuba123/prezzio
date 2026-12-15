// Repeat business in prezzio-credit: whoever finishes the term without default borrows again.
process.env.PREZZIO_LANG = 'en'; // the help checks below read the English text, even on a computer in Spanish
const assert = require('assert');
const path = require('path');
const { spawnSync } = require('child_process');
const { sweepRates, evaluateRate, loanEconomics, stressRates, simulateSweep } = require('../src/credit');

const close = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b}`);
// the salary-advance case of the documents: S/ 1,000 over 3 months
const CASE = { amount: 1000, termMonths: 3, fundingCost: 0.12, opexPerLoan: 20, lgd: 0.7, pdMedian: 0.08, rho: 0.6, rmaxRange: [0.4, 2], numAgents: 1000, runs: 10, seed: 1, step: 0.05 };

// ---- Off means identical: no repeat options, repeatProb 0 or a single cycle give the same sweep, field by field ----
const base = sweepRates(0.2, 2, CASE);
assert.deepStrictEqual(sweepRates(0.2, 2, { ...CASE, repeatProb: 0, repeatCycles: 4 }), base, 'repeatProb 0 changes nothing');
assert.deepStrictEqual(sweepRates(0.2, 2, { ...CASE, repeatProb: 0.7, repeatCycles: 1 }), base, 'one cycle changes nothing');
assert.ok(!('loansPerBorrower' in base.rows[0]), 'no repeat fields when it is off');

// ---- The numbers of the documents: best rate 100%, 48.47 alone and 132.82 with 70% repeating 4 cycles ----
assert.strictEqual(base.optimalByProfit.rate, 1);
close(base.optimalByProfit.profitPerApplicant, 48.47, 0.01, 'single loan');
const rep = sweepRates(0.2, 2, { ...CASE, repeatProb: 0.7, repeatCycles: 4, repeatOpex: 5 });
assert.strictEqual(rep.optimalByProfit.rate, 1);
close(rep.optimalByProfit.profitPerApplicant, 132.82, 0.01, 'with repeat business');
close(rep.optimalByProfit.loansPerBorrower, 2.32, 0.01, 'loans per borrower');
const disc = sweepRates(0.2, 2, { ...CASE, repeatProb: 0.85, repeatCycles: 4, repeatOpex: 5, repeatDiscount: 0.2 });
assert.strictEqual(disc.optimalByProfit.rate, 1.15, 'a discount to repeat borrowers moves the entry rate up');
close(disc.optimalByProfit.profitPerApplicant, 140.13, 0.01, 'discount and 85% repeat');

// ---- One applicant, by hand: first loan + (survival * p) * repeat loan + (survival * p)^2 * repeat loan ----
const one = [{ pd: 0.1, rmax: 5 }];
const o = { ...CASE, repeatProb: 0.5, repeatCycles: 3, repeatOpex: 7, repeatDiscount: 0.1 };
const e1 = loanEconomics(1.0, 0.1, o), e2 = loanEconomics(0.9, 0.1, { ...o, opexPerLoan: 7 });
// Cycle 2 is weighed by the first loan's survival, cycle 3 by the repeat loan's own survival (a discounted rate has its own PD)
const w = e1.survival * 0.5, w3 = w * e2.survival * 0.5;
const ev = evaluateRate(1.0, one, { ...o, pdSensitivity: 0.8 });
const f1 = loanEconomics(1.0, 0.1, { ...o, pdSensitivity: 0.8 }), f2 = loanEconomics(0.9, 0.1, { ...o, pdSensitivity: 0.8, opexPerLoan: 7 });
assert.ok(Math.abs(f1.survival - f2.survival) > 1e-6, 'the discounted loan has a different survival');
const fw = f1.survival * 0.5, fw3 = fw * f2.survival * 0.5;
close(ev.profitPerApplicant, f1.profit + fw * f2.profit + fw3 * f2.profit, 1e-9, 'hand calculation with PD that depends on the rate');
close(ev.loansPerBorrower, 1 + fw + fw3, 1e-9, 'loans per borrower with PD that depends on the rate');
const ev0 = evaluateRate(1.0, one, o);
close(ev0.profitPerApplicant, e1.profit + w * e2.profit + w3 * e2.profit, 1e-9, 'hand calculation');
close(ev0.loansPerBorrower, 1 + w + w3, 1e-9, 'loans per borrower by hand');
close(ev0.volumePerApplicant, 1000 * (1 + w + w3), 1e-9, 'volume counts every loan');
close(ev0.opexPerApplicant, 20 + w * 7 + w3 * 7, 1e-9, 'the repeat opex applies to repeat loans only');

// ---- The library refuses repeat options where its simulated defaults cannot honour them ----
assert.throws(() => simulateSweep(0.2, 0.5, { ...CASE, repeatProb: 0.7, repeatCycles: 4, seed: 1 }), /not modelled by simulateSweep/);
assert.doesNotThrow(() => simulateSweep(0.2, 0.5, { ...CASE, repeatProb: 0.7, repeatCycles: 1, seed: 1, simRuns: 5 }));
assert.doesNotThrow(() => simulateSweep(0.2, 0.5, { ...CASE, repeatProb: 0, repeatCycles: 4, seed: 1, simRuns: 5 }));

// ---- The more people repeat, the more a borrower is worth; a free repeat opex defaults to the first one ----
const at = p => evaluateRate(1.0, one, { ...CASE, repeatProb: p, repeatCycles: 4 }).profitPerApplicant;
assert.ok(at(0.2) < at(0.5) && at(0.5) < at(0.9));
assert.strictEqual(evaluateRate(1.0, one, { ...CASE, repeatProb: 0.5, repeatCycles: 3 }).opexPerApplicant, evaluateRate(1.0, one, { ...CASE, repeatProb: 0.5, repeatCycles: 3, repeatOpex: 20 }).opexPerApplicant);

// ---- stress carries the options through ----
const st = stressRates(0.4, 1.2, { ...CASE, repeatProb: 0.7, repeatCycles: 4, repeatOpex: 5, runs: 2 }, ['adverse']);
assert.ok(st.scenarios[0].sweep.rows[0].loansPerBorrower > 1, 'stress counts repeat loans');

// ---- Wrong values are refused ----
for (const bad of [{ repeatProb: 1.5 }, { repeatProb: -0.1 }, { repeatCycles: 0 }, { repeatCycles: 2.5 }, { repeatOpex: -1 }, { repeatDiscount: -0.1 }]) {
  assert.throws(() => sweepRates(0.2, 0.5, { ...CASE, repeatProb: 0.5, ...bad }), RangeError, JSON.stringify(bad));
}

// ---- The command line ----
const run = args => spawnSync(process.execPath, [path.join(__dirname, '..', 'src', 'credit-cli.js'), ...args], { encoding: 'utf8' });
const CLI = ['90', '110', '--step', '10', '--amount', '1000', '--term', '3', '--funding', '12', '--opex', '20', '--lgd', '0.7', '--pd', '8', '--rho', '0.6', '--rmax', '40,200', '--agents', '1000', '--runs', '10', '--seed', '1', '--no-color'];
const plain = run(CLI), withRepeat = run([...CLI, '--repeat-prob', '0.7', '--cycles', '4', '--opex-repeat', '5']);
assert.strictEqual(plain.status, 0);
assert.ok(!plain.stdout.includes('Repeat business') && !plain.stdout.includes('loans per borrower'), 'the output is unchanged when it is off');
assert.strictEqual(withRepeat.status, 0);
assert.ok(withRepeat.stdout.includes('2.32 loans per borrower') && withRepeat.stdout.includes('132.82'), 'the command prints the repeat result');
assert.ok(withRepeat.stdout.includes('Repeat business counted: 4 loans at most'));
const json = JSON.parse(run([...CLI, '--repeat-prob', '0.7', '--cycles', '4', '--opex-repeat', '5', '--json']).stdout);
close(json.optimalByProfit.loansPerBorrower, 2.32, 0.01, 'json carries loansPerBorrower');
assert.ok(JSON.parse(run([...CLI, '--json']).stdout).rows.every(r => !('loansPerBorrower' in r)), 'json has no repeat fields when off');
// misuse exits with 2 and says what to do
for (const [args, text] of [
  [['losses', '30', '60', '--repeat-prob', '0.7', '--cycles', '4'], 'not to losses'],
  [['calibrate', 'examples/credit-portfolio-synthetic.csv', '--repeat-prob', '2', '--cycles', 'x'], 'not to calibrate'],
  [['30', '60', '--cycles', '4'], 'need --repeat-prob greater than 0'],
  [['30', '60', '--repeat-prob', '0.7', '--repeat-discount', '5', '--cycles', 'x'], '--cycles must be a number'],
  [['30', '60', '--repeat-prob', '2', '--cycles', '3', '--agents', '50', '--runs', '1'], 'invalid repeatProb']
]) {
  const r = run(args);
  assert.strictEqual(r.status, 2, args.join(' '));
  assert.strictEqual(r.stdout, '', 'nothing on stdout when it fails');
  assert.ok(r.stderr.includes(text), `${args.join(' ')}: ${r.stderr}`);
}
assert.ok(run(['--help']).stdout.includes('REPEAT BUSINESS'), 'the help lists the options');
console.log('OK (credit repeat)');
