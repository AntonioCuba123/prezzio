// Discounting and early repayment in prezzio-credit: --discount and --prepay (discountRate and prepayRate in the library).
process.env.PREZZIO_LANG = 'en'; // the help checks below read the English text, even on a computer in Spanish
const assert = require('assert');
const path = require('path');
const { spawnSync } = require('child_process');
const { sweepRates, evaluateRate, loanEconomics, stressRates, simulateSweep } = require('../src/credit');
const { discountFactors, discountAt, prepayHazard } = require('../src/credit-timing');

const close = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b}`);

// ---- Off means identical: the numbers of main (computed before this feature existed), and a zero rate changes nothing ----
const e0 = loanEconomics(0.3, 0.05, {});
assert.strictEqual(e0.profit, 955.4126364600722);
assert.strictEqual(e0.interest, 1645.1183546354475);
assert.strictEqual(e0.funding, 440.5774310925946);
assert.strictEqual(e0.loss, 169.1282870827807);
assert.strictEqual(e0.survival, 0.9025000000000002);
assert.deepStrictEqual(loanEconomics(0.3, 0.05, { discountRate: 0, prepayRate: 0 }), e0, 'zero rates change nothing');
const s0 = sweepRates(0.2, 0.5, { step: 0.05, runs: 3, seed: 1, numAgents: 500 });
assert.strictEqual(s0.optimalByProfit.rate, 0.35);
assert.strictEqual(s0.optimalByProfit.profitPerApplicant, 639.8435353599165);
assert.deepStrictEqual(sweepRates(0.2, 0.5, { step: 0.05, runs: 3, seed: 1, numAgents: 500, discountRate: 0, prepayRate: 0 }), s0, 'a sweep with zero rates is the same sweep');
assert.deepStrictEqual(discountFactors(0, 5), [1, 1, 1, 1, 1, 1]);
assert.strictEqual(prepayHazard(0), 0);
assert.strictEqual(discountAt(0, 36), 1);

// ---- The helpers ----
close(discountFactors(0.12, 12)[12], 1 / 1.12, 1e-12, 'twelve months back is one year');
close(Math.pow(1 - prepayHazard(0.2), 12), 0.8, 1e-12, 'twelve monthly hazards give the annual probability');
close(discountAt(0.12, 6), Math.pow(1.12, -0.5), 1e-12, 'six months');

// ---- Discount, by hand: a one-month loan has every flow at month 1, so the profit is (flows) x factor - opex ----
const one = { termMonths: 1, amount: 1000, opexPerLoan: 20 };
const u = loanEconomics(0.4, 0.1, one), d = loanEconomics(0.4, 0.1, { ...one, discountRate: 0.12 });
const f1 = Math.pow(1.12, -1 / 12);
close(d.profit, (u.profit + 20) * f1 - 20, 1e-9, 'one month: flows discounted, origination cost not');
close(d.interest, u.interest * f1, 1e-9, 'interest');
close(d.funding, u.funding * f1, 1e-9, 'funding');
close(d.loss, u.loss * f1, 1e-9, 'loss');
assert.strictEqual(d.opex, 20, 'the cost of origination is paid today');
assert.ok(loanEconomics(0.3, 0.05, { discountRate: 0.09 }).profit < e0.profit, 'discounting lowers the profit of a profitable loan');

// ---- Prepay: it stops the interest, the funding and the loss of the rest; it does not change who defaulted ----
const p0 = loanEconomics(0.3, 0.05, {}), pp = loanEconomics(0.3, 0.05, { prepayRate: 0.2 });
assert.ok(pp.noDefault > p0.noDefault, 'who prepaid cannot default afterwards: more borrowers never default');
// by hand: PD 0.5 a year, a 12-month loan, everyone who has not defaulted after month 1 repays at once: only the first month's hazard applies
const h12 = 1 - Math.pow(0.5, 1 / 12), all = loanEconomics(0.3, 0.5, { termMonths: 12, pdSensitivity: 0, prepayRate: 1 });
close(all.noDefault, 1 - h12, 1e-12, 'noDefault with immediate prepayment');
close(all.survival, 0, 1e-12, 'nobody is left paying');
close(evaluateRate(0.3, [{ pd: 0.5, rmax: 5 }], { termMonths: 12, pdSensitivity: 0, prepayRate: 1, repeatProb: 1, repeatCycles: 2 }).loansPerBorrower, 2 - h12, 1e-12, 'loans per borrower: the first plus those who never defaulted');
assert.strictEqual(p0.noDefault, p0.survival, 'without prepay survival and noDefault are the same number');
close(pp.survival, p0.survival * Math.pow(0.8, 24 / 12), 1e-12, 'survival loses the prepaid share each year');
assert.ok(pp.interest < p0.interest && pp.funding < p0.funding && pp.loss < p0.loss, 'every later flow shrinks');
assert.ok(pp.profit < p0.profit, 'a profitable loan earns less when it is repaid early');
close(loanEconomics(0.3, 0.05, { termMonths: 1, prepayRate: 0.5 }).profit, loanEconomics(0.3, 0.05, { termMonths: 1 }).profit, 1e-12, 'a one-month loan has nothing left to prepay');
assert.ok(loanEconomics(0.3, 0.05, { prepayRate: 0.4 }).profit < pp.profit, 'more prepayment, less profit');

// ---- Repeat business with timing, by hand: cycle 2 by the first loan, cycle 3 by the repeat loan, each brought back by its start ----
const CASE = { amount: 1000, termMonths: 3, fundingCost: 0.12, opexPerLoan: 20, lgd: 0.7, pdSensitivity: 0.8, rmaxRange: [0.4, 2], numAgents: 10 };
const person = [{ pd: 0.1, rmax: 5 }];
const o = { ...CASE, repeatProb: 0.5, repeatCycles: 3, repeatOpex: 7, repeatDiscount: 0.1, discountRate: 0.12, prepayRate: 0.3 };
const a1 = loanEconomics(1.0, 0.1, o), a2 = loanEconomics(0.9, 0.1, { ...o, opexPerLoan: 7 });
const w2 = a1.noDefault * 0.5, w3 = w2 * a2.noDefault * 0.5;
const ev = evaluateRate(1.0, person, o);
close(ev.profitPerApplicant, a1.profit + w2 * discountAt(0.12, 3) * a2.profit + w3 * discountAt(0.12, 6) * a2.profit, 1e-9, 'repeat with discount and prepay, by hand');
close(ev.loansPerBorrower, 1 + w2 + w3, 1e-9, 'loans per borrower use who never defaulted, including who repaid early');
const evNoPrepay = evaluateRate(1.0, person, { ...o, prepayRate: 0 });
assert.ok(ev.loansPerBorrower > evNoPrepay.loansPerBorrower, 'prepaying lets more come back: those who repaid cannot default afterwards');

// ---- Stress takes them (it is the same sweep under other conditions) ----
const st = stressRates(0.4, 1.2, { ...CASE, runs: 2, seed: 1, discountRate: 0.12, prepayRate: 0.3 }, ['adverse']);
assert.ok(st.scenarios[0].sweep.rows.length > 1, 'stress runs with timing');

// ---- The library says no where it cannot honour them: the simulated defaults use the undiscounted schedule ----
for (const bad of [{ discountRate: 0.09 }, { prepayRate: 0.05 }]) assert.throws(() => simulateSweep(0.2, 0.5, { seed: 1, simRuns: 5, ...bad }), /not modelled by simulateSweep/, JSON.stringify(bad));
assert.doesNotThrow(() => simulateSweep(0.2, 0.5, { seed: 1, simRuns: 5, numAgents: 100, discountRate: 0, prepayRate: 0 }));
for (const bad of [{ discountRate: -0.1 }, { discountRate: 6 }, { prepayRate: -0.1 }, { prepayRate: 1.5 }, { discountRate: NaN }]) {
  assert.throws(() => sweepRates(0.2, 0.5, { step: 0.1, runs: 1, numAgents: 50, ...bad }), RangeError, JSON.stringify(bad));
}

// ---- The numbers of docs/credit.md (a 10-year loan at 11.5%): undiscounted, discounted, prepaid, both ----
const DOC = { amount: 160000, termMonths: 120, fundingCost: 0.08, opexPerLoan: 2500, lgd: 0.35, pdMedian: 0.03, rho: 0.5, rmaxRange: [0.08, 0.14], numAgents: 1000, runs: 10, seed: 1, step: 0.005 };
for (const [extra, expected] of [[{}, 6473.18], [{ discountRate: 0.09 }, 4607.24], [{ prepayRate: 0.08 }, 4696.02], [{ discountRate: 0.09, prepayRate: 0.08 }, 3433.74]]) {
  const b = sweepRates(0.08, 0.14, { ...DOC, ...extra }).optimalByProfit;
  assert.strictEqual(b.rate, 0.115);
  close(b.profitPerApplicant, expected, 0.01, JSON.stringify(extra));
}

// ---- The command line ----
const CLI = path.join(__dirname, '..', 'src', 'credit-cli.js');
const run = args => spawnSync(process.execPath, [CLI, ...args, '--no-color'], { encoding: 'utf8' });
const H = ['--amount', '160000', '--term', '120', '--funding', '8', '--opex', '2500', '--lgd', '0.35', '--pd', '3', '--rho', '0.5', '--rmax', '8,14', '--agents', '300', '--runs', '2', '--seed', '1'];
const off = run(['8', '14', '--step', '1', ...H]), on = run(['8', '14', '--step', '1', ...H, '--discount', '9', '--prepay', '8']);
assert.strictEqual(off.status, 0); assert.strictEqual(on.status, 0);
assert.ok(!off.stdout.includes('Timing counted'), 'off: no timing line');
assert.ok(on.stdout.includes('Timing counted: cash flows discounted at 9% a year (the origination cost is paid today); 8% a year of the borrowers who have not defaulted repay the whole balance early.'), on.stdout);
const profit = out => Number(out.match(/Best rate by profit: [\d.]+% -> (-?[\d.]+)/)[1]);
assert.ok(profit(on.stdout) < profit(off.stdout), 'discount and prepay lower the profit of this loan');
const jsonOn = JSON.parse(run(['8', '14', '--step', '1', ...H, '--discount', '9', '--json']).stdout), jsonOff = JSON.parse(run(['8', '14', '--step', '1', ...H, '--json']).stdout);
assert.ok(jsonOn.optimalByProfit.profitPerApplicant < jsonOff.optimalByProfit.profitPerApplicant, 'json too');
assert.strictEqual(run(['stress', '8', '14', '--step', '2', ...H, '--discount', '9', '--prepay', '8']).status, 0, 'stress accepts them');
for (const [args, text] of [
  [['losses', '8', '14', ...H, '--discount', '9'], 'not to losses'],
  [['losses', '8', '14', ...H, '--prepay', '5'], 'not to losses'],
  [['calibrate', 'examples/credit-portfolio-synthetic.csv', '--prepay', '5'], 'not to calibrate'],
  [['8', '14', ...H, '--discount', 'x'], '--discount must be a number'],
  [['8', '14', ...H, '--prepay', '150'], 'invalid prepayRate'],
  [['8', '14', ...H, '--discount', ''], '--discount must be a number'],
  [['8', '14', ...H, '--prepay', '  '], '--prepay must be a number']
]) {
  const r = run(args);
  assert.strictEqual(r.status, 2, args.join(' '));
  assert.strictEqual(r.stdout, '', 'nothing on stdout when it fails');
  assert.ok(r.stderr.includes(text), `${args.join(' ')}: ${r.stderr}`);
}
assert.ok(run(['--help']).stdout.includes('TIMING'), 'the help lists the options');
console.log('OK (credit timing)');
