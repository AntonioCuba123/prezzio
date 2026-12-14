// price_sweep and price_check with the lifetime value: same numbers as the engine, assumptions echoed, nothing changes when off.
const assert = require('assert');
const path = require('path');
const { spawn } = require('child_process');
const { sweepPrices, runMonteCarlo } = require('../src/simulation');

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
const close = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b}`);

(async () => {
  await call('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'test', version: '0' } });
  const base = { wtp_min: 20, wtp_max: 100, min_price: 30, max_price: 90, step: 10, unit_cost: 6, runs: 5, agents: 300, seed: 1 };
  const eng = { minPrice: 30, maxPrice: 90, step: 10, runs: 5, numAgents: 300, seed: 1, unitCost: 6, wtpRange: [20, 100] };

  // Off: no lifetime key anywhere, so the answer is what it always was
  const off = text(await tool('price_sweep', base));
  assert.ok(!('best_for_lifetime_profit' in off), 'no lifetime best when off');
  assert.ok(!('lifetime' in off.assumptions) && !('market_size' in off.assumptions), 'no lifetime assumptions when off');
  assert.ok(off.points.every(p => !('lifetime' in p)), 'no lifetime in the points when off');
  assert.deepStrictEqual(off.warnings, [], 'no new warnings when off');
  const offCheck = text(await tool('price_check', { price: 60, wtp_min: 20, wtp_max: 100 }));
  assert.ok(!('lifetime' in offCheck) && !('warnings' in offCheck) && !('unit_cost' in offCheck.assumptions), 'price_check unchanged when off');

  // On: the same numbers as the engine, with the assumptions repeated
  const life = { churn_monthly: 0.05, horizon_months: 24, discount_monthly: 0.01, cac_per_buyer: 40 };
  const lifeEng = { churn: 0.05, horizon: 24, discount: 0.01, cac: 40 };
  const on = text(await tool('price_sweep', { ...base, ...life, market_size: 5000, fixed_cost: 20000 }));
  const e = sweepPrices({ ...eng, ...lifeEng, marketSize: 5000, fixedCost: 20000 });
  assert.strictEqual(on.best_for_lifetime_profit.price, e.best.lifetime.price, 'same best lifetime price');
  close(on.best_for_lifetime_profit.ltv_per_buyer, e.best.lifetime.lifetime.ltv, 0.01, 'LTV');
  close(on.best_for_lifetime_profit.profit_per_potential_customer_over_horizon, e.best.lifetime.lifetime.profitPerCustomer, 0.01, 'profit per potential customer');
  assert.strictEqual(on.best_for_lifetime_profit.churn_monthly_used, 0.05, 'constant churn is reported');
  assert.deepStrictEqual(on.assumptions.lifetime, { churn_monthly: 0.05, horizon_months: 24, discount_monthly: 0.01, cac_per_buyer: 40, churn_vs_price: 'constant: the same churn at every price' });
  assert.strictEqual(on.assumptions.market_size, 5000); assert.strictEqual(on.assumptions.fixed_cost, 20000);
  assert.ok(on.best_for_profit.expected_buyers > 0 && on.best_for_profit.net_profit !== undefined, 'market size adds buyers and net profit');
  assert.strictEqual(on.points.length, e.points.length);
  assert.strictEqual(on.best_for_profit.price, off.best_for_profit.price, 'the first-month optimum does not depend on the lifetime inputs');

  // The slope of churn against price: the churn used moves with the price and the answer says so
  const sl = text(await tool('price_sweep', { ...base, ...life, churn_slope: 0.05, churn_ref_price: 30 }));
  const es = sweepPrices({ ...eng, ...lifeEng, churnSlope: 0.05, churnRefPrice: 30 });
  assert.strictEqual(sl.best_for_lifetime_profit.price, es.best.lifetime.price);
  const p90 = sl.points.find(p => p.price === 90);
  close(p90.lifetime.churn_monthly_used, 0.05 + 0.05 * (90 - 30) / 30, 1e-9, 'churn at price 90');
  assert.deepStrictEqual(sl.assumptions.lifetime.churn_vs_price, { churn_slope: 0.05, churn_ref_price: 30 });

  // Without a unit cost the LTV is on revenue and the answer warns
  const noCost = text(await tool('price_sweep', { ...base, unit_cost: undefined, ...life }));
  assert.ok(noCost.warnings.some(w => /unit_cost was not given/.test(w)), 'warns that LTV counts revenue');

  // price_check
  const ck = text(await tool('price_check', { price: 60, wtp_min: 20, wtp_max: 100, unit_cost: 6, runs: 20, agents: 300, seed: 1, ...life, market_size: 5000 }));
  const ce = runMonteCarlo({ price: 60, tolerance: 15, runs: 20, numAgents: 300, seed: 1, persona: { wtpRange: [20, 100] }, unitCost: 6, ...lifeEng, marketSize: 5000 });
  close(ck.lifetime.ltv_per_buyer, ce.lifetime.ltv, 0.01, 'check LTV');
  close(ck.lifetime.profit_per_potential_customer_over_horizon.mean, ce.lifetime.profitPerCustomer.mean, 0.01, 'check profit');
  assert.strictEqual(ck.assumptions.unit_cost, 6);
  assert.ok(!('warnings' in ck), 'no warning when the cost is given');

  // Inputs that need others, and bad values, are refused with a message
  for (const [name, bad, re] of [
    ['price_sweep', { ...base, horizon_months: 12 }, /needs "churn_monthly"/],
    ['price_sweep', { ...base, cac_per_buyer: 40 }, /needs "churn_monthly"/],
    ['price_sweep', { ...base, churn_slope: 0.01 }, /needs "churn_monthly"/],
    ['price_sweep', { ...base, ...life, churn_slope: 0.01 }, /go together/],
    ['price_sweep', { ...base, ...life, churn_ref_price: 30 }, /go together/],
    ['price_sweep', { ...base, churn_monthly: 1.5 }, /out of range/],
    ['price_sweep', { ...base, ...life, churn_ref_price: 0, churn_slope: 0.01 }, /out of range/],
    ['price_check', { price: 60, wtp_min: 20, wtp_max: 100, discount_monthly: 0.01 }, /needs "churn_monthly"/],
    ['price_check', { price: 60, wtp_min: 20, wtp_max: 100, ...life, horizon_months: 2.5 }, /integer/]
  ]) {
    const res = await tool(name, bad);
    assert.strictEqual(res.isError, true, `${name} ${JSON.stringify(bad).slice(0, 70)}`);
    assert.match(res.content[0].text, re);
  }
  const tools = (await call('tools/list')).result.tools;
  for (const n of ['price_sweep', 'price_check']) {
    const t = tools.find(x => x.name === n);
    assert.ok(t.inputSchema.properties.churn_monthly && t.inputSchema.properties.churn_slope, `${n} lists the lifetime inputs`);
    assert.ok(!t.inputSchema.required.includes('churn_monthly'), `${n}: the lifetime inputs are optional`);
  }
  // market_size is ONE cohort (computeLifetime multiplies one initial cohort), not a monthly inflow: the schema must not say otherwise
  const desc = require('../src/mcp-lifetime').PROPERTIES.market_size.description;
  assert.ok(/one cohort/i.test(desc) && !/per month/i.test(desc), desc);
  server.stdin.end();
  console.log('OK (mcp lifetime)');
})().catch(err => { server.kill(); console.error(err); process.exit(1); });
