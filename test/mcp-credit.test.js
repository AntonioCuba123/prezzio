// rate_sweep and rate_stress with discount, prepay, repeat business, the extra scenario keys and ranges: same numbers as the engine,
// assumptions echoed, refused where they cannot be honoured, nothing changes when off.
const assert = require('assert');
const path = require('path');
const { spawn } = require('child_process');
const { sweepRates, stressRates } = require('../src/credit');
const { sampleStress } = require('../src/credit-ranges');

const server = spawn(process.execPath, [path.join(__dirname, '..', 'src', 'mcp.js')], { stdio: ['pipe', 'pipe', 'inherit'] });
let buf = ''; const waiting = new Map();
server.stdout.setEncoding('utf8');
server.stdout.on('data', d => {
  buf += d; let i;
  while ((i = buf.indexOf('\n')) >= 0) {
    const m = JSON.parse(buf.slice(0, i)); buf = buf.slice(i + 1);
    if (waiting.has(m.id)) { waiting.get(m.id)(m); waiting.delete(m.id); }
  }
});
let nextId = 1;
const call = (method, params) => new Promise(res => { const id = nextId++; waiting.set(id, res); server.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n'); });
const tool = async (name, args) => (await call('tools/call', { name, arguments: args })).result;
const text = r => JSON.parse(r.content[0].text);
const refused = async (name, args, re, msg) => { const r = await tool(name, args); assert.strictEqual(r.isError, true, msg); assert.ok(re.test(r.content[0].text), `${msg}: ${r.content[0].text}`); };
const close = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b}`);

(async () => {
  await call('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'test', version: '0' } });
  // the example of docs/credit.md, in the units of the tool
  const B = { min_rate_pct: 15, max_rate_pct: 70, step_pct: 5, funding_cost_pct: 8, lgd_pct: 60, rmax_min_pct: 20, rmax_max_pct: 60, amount: 5000, term_months: 24, opex_per_loan: 80, pd_median_pct: 5, agents: 500, runs: 3, seed: 1 };
  const E = { amount: 5000, termMonths: 24, fundingCost: 0.08, opexPerLoan: 80, lgd: 0.6, pdMedian: 0.05, rmaxRange: [0.2, 0.6], numAgents: 500, runs: 3, seed: 1, step: 0.05 };

  // ---- The schema: where the new inputs are offered, and where they are not ----
  const list = (await call('tools/list', {})).result.tools, props = n => list.find(t => t.name === n).inputSchema.properties;
  for (const k of ['discount_pct', 'prepay_pct', 'repeat_prob', 'cycles', 'opex_repeat', 'repeat_discount_pct']) {
    assert.ok(props('rate_sweep')[k] && props('rate_stress')[k], `${k} in rate_sweep and rate_stress`);
    assert.ok(!props('rate_losses')[k] && !props('rate_calibrate')[k], `${k} not offered in rate_losses or rate_calibrate`);
  }
  assert.ok(props('rate_stress').sample && props('rate_stress').ranges && !props('rate_sweep').sample, 'sample and ranges only in rate_stress');
  const scProps = props('rate_stress').scenarios.items.properties;
  for (const k of ['rmax', 'pd_sensitivity', 'opex', 'repeat_prob']) assert.ok(scProps[k], `scenario key ${k}`);
  assert.ok(!list.find(t => t.name === 'rate_stress').inputSchema.required.includes('sample'), 'nothing new is required');

  // ---- Off: no new key in the answers ----
  const off = text(await tool('rate_sweep', B));
  assert.ok(!('timing' in off.assumptions) && !('repeat_business' in off.assumptions), 'no timing or repeat assumptions when off');
  assert.ok(off.rows.every(r => !('loans_per_borrower' in r)), 'no loans per borrower when off');
  const offStress = text(await tool('rate_stress', { ...B, scenarios: [{ name: 'fuel', funding_cost_pct: { add: 2 } }] }));
  assert.deepStrictEqual(Object.keys(offStress.scenarios[1].applied), ['funding_cost_pct', 'pd_median_pct', 'lgd_pct', 'rho'], 'a scenario without the new keys answers as before');
  assert.ok(!('timing' in offStress.assumptions));
  const zero = text(await tool('rate_sweep', { ...B, discount_pct: 0, prepay_pct: 0 }));
  assert.deepStrictEqual(zero.rows, off.rows, 'zero rates change nothing');
  assert.ok(!('timing' in zero.assumptions), 'zero rates are not "on"');

  // ---- Discount and prepay: the numbers of the engine, assumptions repeated ----
  const on = text(await tool('rate_sweep', { ...B, discount_pct: 9, prepay_pct: 5 }));
  const eng = sweepRates(0.15, 0.7, { ...E, discountRate: 0.09, prepayRate: 0.05 });
  close(on.best_for_profit.profit_per_applicant, eng.optimalByProfit.profitPerApplicant, 0.01, 'best profit = engine');
  assert.strictEqual(on.best_for_profit.rate_pct, eng.optimalByProfit.rate * 100);
  assert.ok(on.best_for_profit.profit_per_applicant < off.best_for_profit.profit_per_applicant, 'discounting and prepaying lower the profit');
  assert.deepStrictEqual(on.assumptions.timing.discount_pct, 9); assert.deepStrictEqual(on.assumptions.timing.prepay_pct, 5);
  close(text(await tool('rate_sweep', { ...B, discount_pct: 9 })).best_for_profit.profit_per_applicant, sweepRates(0.15, 0.7, { ...E, discountRate: 0.09 }).optimalByProfit.profitPerApplicant, 0.01, 'discount alone');

  // ---- Repeat business ----
  const rep = text(await tool('rate_sweep', { ...B, repeat_prob: 0.7, cycles: 3, opex_repeat: 40, repeat_discount_pct: 2 }));
  const repEng = sweepRates(0.15, 0.7, { ...E, repeatProb: 0.7, repeatCycles: 3, repeatOpex: 40, repeatDiscount: 0.02 });
  close(rep.best_for_profit.profit_per_applicant, repEng.optimalByProfit.profitPerApplicant, 0.01, 'repeat best profit = engine');
  assert.ok(rep.rows.every(r => typeof r.loans_per_borrower === 'number'), 'loans per borrower are reported in every row');
assert.ok(rep.rows.some(r => r.loans_per_borrower > 1), 'and some borrowers take more than one loan');
close(rep.rows[0].loans_per_borrower, repEng.rows[0].loansPerBorrower, 0.01, 'loans per borrower = engine');
  assert.deepStrictEqual(rep.assumptions.repeat_business, { repeat_prob: 0.7, cycles: 3, opex_repeat: 40, repeat_discount_pct: 2 });
  const repOne = text(await tool('rate_sweep', { ...B, repeat_prob: 0.7 }));
  assert.ok(!('repeat_business' in repOne.assumptions), 'a single cycle is not repeat business');

  // ---- Refused where it cannot be honoured, and bad values ----
  const L = { ...B, default_correlation: 0.3, sim_runs: 20 };
  await refused('rate_losses', { ...L, discount_pct: 9 }, /not to rate_losses/, 'losses refuses discount');
  await refused('rate_losses', { ...L, repeat_prob: 0.5, cycles: 2 }, /not to rate_losses/, 'losses refuses repeat');
  await refused('rate_calibrate', { bands: [], pd_sigma: 0.8, pd_sensitivity: 0.15, prepay_pct: 5 }, /not to rate_calibrate/, 'calibrate refuses prepay');
  assert.strictEqual((await tool('rate_losses', L)).isError, undefined, 'losses still works without them');
  await refused('rate_sweep', { ...B, cycles: 3 }, /need "repeat_prob" above 0/, 'cycles alone');
  await refused('rate_sweep', { ...B, opex_repeat: 10 }, /need "repeat_prob" above 0/, 'opex_repeat alone');
  await refused('rate_sweep', { ...B, discount_pct: -1 }, /out of range/, 'negative discount');
  await refused('rate_sweep', { ...B, prepay_pct: 101 }, /out of range/, 'prepay above 100');
  await refused('rate_sweep', { ...B, discount_pct: 'a lot' }, /must be a number/, 'not a number');

  // ---- Stress: the extra keys, as in docs/credit.md ----
  const D = { agents: 1000, runs: 10 }; // docs/credit.md quotes 671 and 402 with 1000 applicants and 10 runs
const st = text(await tool('rate_stress', { ...B, ...D, scenarios: [{ name: 'weak', rmax: { add: -10 } }, { name: 'cost', pd_sensitivity: { mul: 2 }, opex: { add: 40 } }] }));
  const stEng = stressRates(0.15, 0.7, { ...E, numAgents: 1000, runs: 10 }, [{ name: 'weak', rmax: { add: -0.1 } }, { name: 'cost', pdSensitivity: { mul: 2 }, opexPerLoan: { add: 40 } }]);
  for (let i = 0; i < 3; i++) close(st.scenarios[i].best_for_profit.profit_per_applicant, stEng.scenarios[i].sweep.optimalByProfit.profitPerApplicant, 0.01, `scenario ${i}`);
  assert.strictEqual(st.scenarios[0].best_for_profit.rate_pct, 35); close(st.scenarios[0].best_for_profit.profit_per_applicant, 671, 0.5, 'base 671');
  assert.strictEqual(st.scenarios[1].best_for_profit.rate_pct, 30); close(st.scenarios[1].best_for_profit.profit_per_applicant, 402, 0.5, 'weak demand 402');
  assert.deepStrictEqual(st.scenarios[1].applied.rmax_range_pct, [10, 50]);
  assert.strictEqual(st.scenarios[2].applied.pd_sensitivity, 0.3); assert.strictEqual(st.scenarios[2].applied.opex_per_loan, 120);
  assert.ok(!('rmax_range_pct' in st.scenarios[0].applied) && !('rmax_range_pct' in st.scenarios[2].applied), 'only the scenarios that name it');
  assert.strictEqual(st.best_worst_case.rate_pct, 30); assert.strictEqual(st.least_regret.rate_pct, 35); close(st.least_regret.max_regret_per_applicant, 19, 0.5, 'least regret 19');
  await refused('rate_stress', { ...B, scenarios: [{ name: 'a', rmax: { set: 30 } }] }, /exactly one of add or mul/, 'rmax cannot be set');
  await refused('rate_stress', { ...B, scenarios: [{ name: 'a', repeat_prob: { add: -0.1 } }] }, /repeat business is off/, 'repeat_prob key needs repeat on');
  await refused('rate_stress', { ...B, scenarios: [{ name: 'a', rmax: { add: -80 } }] }, /empty range/, 'empty range');
  const rs = text(await tool('rate_stress', { ...B, repeat_prob: 0.7, cycles: 3, scenarios: [{ name: 'fewer', repeat_prob: { add: -0.4 } }] }));
  close(rs.scenarios[1].applied.repeat_prob, 0.3, 1e-9, 'repeat_prob shifted');

  // ---- Stress by ranges ----
  const R = { funding_cost_pct: [6, 12], pd_median_pct: [3, 9], rmax_add_pct: [-10, 10] };
  const sm = text(await tool('rate_stress', { ...B, agents: 500, sample: 20, ranges: R }));
  const smEng = sampleStress(0.15, 0.7, E, { fundingCost: [0.06, 0.12], pdMedian: [0.03, 0.09], rmaxAdd: [-0.1, 0.1] }, { samples: 20, seed: 1 });
  assert.strictEqual(sm.best_for_median.rate_pct, smEng.bestByMedian.rate * 100);
  close(sm.best_for_median.median_profit_per_applicant, smEng.bestByMedian.median, 0.01, 'median = engine');
  assert.strictEqual(sm.best_for_median.rate_pct, 40); close(sm.best_for_median.median_profit_per_applicant, 592, 0.5, 'best median 592');
  assert.strictEqual(sm.best_for_p10.rate_pct, 35); close(sm.best_for_p10.p10_profit_per_applicant, 413, 0.5, 'best P10 413');
  assert.strictEqual(sm.least_regret.rate_pct, 40); close(sm.least_regret.max_regret_per_applicant, 54, 0.5, 'least regret 54');
  assert.deepStrictEqual(sm.assumptions.ranges_given_by_user, R, 'the ranges are repeated');
  assert.strictEqual(sm.assumptions.combinations, 20);
  assert.ok(sm.by_rate.every(r => r.p10_profit_per_applicant <= r.median_profit_per_applicant && r.median_profit_per_applicant <= r.p90_profit_per_applicant));
  assert.deepStrictEqual(text(await tool('rate_stress', { ...B, sample: 20, ranges: R })), sm, 'reproducible');
  assert.ok(sm.warnings.some(w => /ranges are the user's/.test(w)), 'warns the ranges are the user\'s');
  const smT = text(await tool('rate_stress', { ...B, sample: 6, ranges: { funding_cost_pct: [6, 12] }, discount_pct: 9 }));
  assert.ok('timing' in smT.assumptions, 'timing goes through the ranges');
  await refused('rate_stress', { ...B, sample: 20 }, /go together/, 'sample without ranges');
  await refused('rate_stress', { ...B, ranges: R }, /go together/, 'ranges without sample');
  await refused('rate_stress', { ...B, sample: 20, ranges: R, presets: ['adverse'] }, /replace "presets" and "scenarios"/, 'with presets');
  await refused('rate_stress', { ...B, sample: 20, ranges: R, scenarios: [{ name: 'a', lgd_pct: { add: 5 } }] }, /replace "presets" and "scenarios"/, 'with scenarios');
  await refused('rate_stress', { ...B, sample: 0, ranges: R }, /out of range/, 'sample 0');
  await refused('rate_stress', { ...B, sample: 501, ranges: R }, /out of range/, 'sample 501');
  await refused('rate_stress', { ...B, sample: 5, ranges: {} }, /at least one range/, 'empty ranges');
  await refused('rate_stress', { ...B, sample: 5, ranges: { foo: [1, 2] } }, /unknown range "foo"/, 'unknown range');
  await refused('rate_stress', { ...B, sample: 5, ranges: { funding_cost_pct: [12, 6] } }, /low is above high/, 'low above high');
  await refused('rate_stress', { ...B, sample: 5, ranges: { funding_cost_pct: [6] } }, /two numbers/, 'one number');
  await refused('rate_stress', { ...B, sample: 5, ranges: { repeat_prob: [0.2, 0.8] } }, /repeat business is off/, 'repeat range needs repeat on');
  await refused('rate_stress', { ...B, step_pct: 0.01, agents: 20000, runs: 200, sample: 500, ranges: R }, /Too heavy/, 'too heavy');

  server.kill();
  console.log('OK (mcp credit timing and ranges)');
})().catch(e => { console.error(e); server.kill(); process.exit(1); });
