// El servidor MCP habla castellano con PREZZIO_LANG=es: descripciones, avisos y errores. Los nombres de las herramientas,
// los parametros y las claves del JSON no cambian, y el ingles sale identico.
const assert = require('assert');
const path = require('path');
const { spawnSync } = require('child_process');

const server = path.join(__dirname, '..', 'src', 'mcp.js');
const RATE = { min_rate_pct: 15, max_rate_pct: 70, step_pct: 5, funding_cost_pct: 8, lgd_pct: 60, rmax_min_pct: 20, rmax_max_pct: 60, agents: 200, runs: 3 };
const call = (id, name, args) => ({ jsonrpc: '2.0', id, method: 'tools/call', params: { name, arguments: args } });
const requests = [
  { jsonrpc: '2.0', id: 1, method: 'initialize', params: {} },
  { jsonrpc: '2.0', id: 2, method: 'tools/list' },
  call(3, 'price_sweep', { wtp_min: 8, wtp_max: 3, min_price: 3, max_price: 10 }),
  call(4, 'rate_stress', RATE),
  call(5, 'rate_sweep', { ...RATE, rho: 5 }),
  call(6, 'rate_losses', { ...RATE, default_correlation: 0.2, sim_runs: 20 }),
  { jsonrpc: '2.0', id: 7, method: 'nada' }
];
const input = requests.map(r => JSON.stringify(r)).join('\n') + '\n';
const run = lang => {
  const env = { PATH: process.env.PATH, SystemRoot: process.env.SystemRoot, PREZZIO_LANG: lang };
  const r = spawnSync(process.execPath, [server], { input, encoding: 'utf8', env });
  assert.strictEqual(r.status, 0, r.stderr);
  const byId = {};
  for (const line of r.stdout.trim().split('\n')) { const m = JSON.parse(line); byId[m.id] = m; }
  return { byId, raw: r.stdout };
};
const body = m => JSON.parse(m.result.content[0].text);

const es = run('es'), en = run('en');
assert.notStrictEqual(es.raw, en.raw, 'el castellano no es el ingles');
assert.strictEqual(run('en').raw, en.raw, 'el ingles es estable');

// Las herramientas conservan el nombre, los parametros y su orden
const names = r => r.byId[2].result.tools.map(t => t.name);
assert.deepStrictEqual(names(es), names(en));
const props = r => r.byId[2].result.tools.map(t => Object.keys(t.inputSchema.properties || {}));
assert.deepStrictEqual(props(es), props(en));
const types = r => JSON.stringify(r.byId[2].result.tools.map(t => t.inputSchema), (k, v) => (k === 'description' ? undefined : v));
assert.strictEqual(types(es), types(en), 'solo cambian las descripciones, no el esquema');

// Cada descripcion de herramienta y de parametro tiene su version en castellano
const descriptions = r => {
  const out = [];
  for (const t of r.byId[2].result.tools) {
    out.push(t.description);
    (function walk(v) { if (v && typeof v === 'object') { if (typeof v.description === 'string') out.push(v.description); Object.values(v).forEach(walk); } })(t.inputSchema);
  }
  return out;
};
const dEs = descriptions(es), dEn = descriptions(en);
assert.strictEqual(dEs.length, dEn.length);
dEn.forEach((d, i) => assert.notStrictEqual(dEs[i], d, `sin traducir: ${d.slice(0, 80)}`));
assert.ok(/^Simula un precio/.test(es.byId[1].result.instructions));
assert.ok(/Recorre un rango de precios/.test(es.byId[2].result.tools.find(t => t.name === 'price_sweep').description));

// Errores de uso y avisos
assert.strictEqual(es.byId[3].result.content[0].text, '"wtp_max" debe ser mayor que "wtp_min"');
assert.strictEqual(en.byId[3].result.content[0].text, '"wtp_max" must be greater than "wtp_min"');
assert.strictEqual(es.byId[5].result.content[0].text, '"rho" fuera de rango: 5 (permitido >= -1 y <= 1)');
assert.strictEqual(es.byId[7].error.message, 'Método no encontrado: nada');

// Los resultados traen los avisos y el aviso final en castellano, con las mismas claves
const stressEs = body(es.byId[4]), stressEn = body(en.byId[4]);
assert.deepStrictEqual(Object.keys(stressEs), Object.keys(stressEn));
assert.ok(/^Simulación con clientes sintéticos/.test(stressEs.caveat));
assert.ok(/Una prueba de estrés muestra cuánto se mueve la respuesta/.test(stressEs.caveat));
assert.ok(stressEs.warnings.some(w => /illustrative|ilustrativos/.test(w)));
for (const w of stressEs.warnings) assert.ok(!/\b(the|are|not|user)\b/.test(w), `aviso sin traducir: ${w}`);
const lossesEs = body(es.byId[6]);
assert.ok(/Los impagos se mueven juntos por UN choque compartido/.test(lossesEs.caveat));

console.log('OK (mcp castellano)');
