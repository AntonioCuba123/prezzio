// Con --lang es los resultados, las lecciones y los errores salen en castellano; el ingles y los formatos json/csv no cambian.
const assert = require('assert');
const path = require('path');
const { spawnSync } = require('child_process');
const { LESSONS } = require('../src/cli/lessons');
const ES = require('../src/cli/lessons-es');

const root = path.join(__dirname, '..', 'src');
const run = (file, args) => spawnSync(process.execPath, [path.join(root, file), ...args, '--no-color'], {
  encoding: 'utf8',
  env: { PATH: process.env.PATH, SystemRoot: process.env.SystemRoot, ABS_NO_TIPS: '1' }
});
const ok = (file, args) => { const r = run(file, args); assert.strictEqual(r.status, 0, `${args.join(' ')}: ${r.stderr}`); return r.stdout; };

// Palabras que delatan una linea sin traducir (los nombres que escribe el usuario, como "Feature A", no cuentan)
const INGLES = /\b(per potential customer|Price that|Bottom line|simulated cohorts|Expected (revenue|profit|buyers)|Best (worst|profit|revenue|rate)|reproducible|Spread at|your WTP assumption|Break-even|Lifetime)\b/;
const sinIngles = (texto, que) => texto.split('\n').forEach(l => assert.ok(!INGLES.test(l), `${que}: queda ingles en "${l}"`));

// ---- Las lecciones: mismos comandos, textos en castellano ----
assert.strictEqual(ES.TEXTS.length, LESSONS.length);
LESSONS.forEach((l, i) => {
  assert.strictEqual(ES.TEXTS[i].tryIt.length, l.tryIt.length, `la leccion ${i + 1} explica cada variacion`);
  assert.ok(ES.TEXTS[i].read.length > 0 && ES.TEXTS[i].title && ES.TEXTS[i].goal && ES.TEXTS[i].trap);
  const out = ok('cli.js', ['practice', String(i + 1), '--lang', 'es']);
  for (const parte of [`LECCIÓN ${i + 1} DE 8`, 'CÓMO LEERLO', 'AHORA PRUEBA TÚ', 'LA TRAMPA']) assert.ok(out.includes(parte), `leccion ${i + 1}: ${parte}`);
  assert.ok(!out.includes('HOW TO READ IT'), 'ningun encabezado en ingles');
  sinIngles(out, `leccion ${i + 1}`);
});
const indice = ok('cli.js', ['practice', '--lang', 'es']);
assert.ok(indice.includes('PRÁCTICA: APRENDE HACIENDO'));
ES.TEXTS.forEach((t, i) => assert.ok(indice.includes(`${i + 1}. ${t.title}`)));

// ---- Los resultados ----
const casos = [
  [['5', '--wtp', '3,8', '--seed', '1'], ['Puntaje PMF', 'Compran: 18 de 30']],
  [['49', '--wtp', '30,80', '--cost', '20', '--runs', '100', '--seed', '1'], ['de media', 'Ganancia esperada']],
  [['sweep', '3', '8', '--step', '1', '--wtp', '3,8', '--cost', '1.5', '--seed', '1', '--runs', '10'], ['Precio que maximiza la ganancia', 'Barra: ganancia', 'máx. ingreso']],
  [['sweep', '4', '18', '--step', '2', '--cost', '3', '--seed', '1', '--runs', '5', '--wtp-grid', '6,12;5,15;4,18'], ['Mejor peor caso', 'Menor arrepentimiento', 'mejor peor caso']],
  [['impact', '40', '--features', 'Feature A,Feature B', '--wtp', '30,80', '--seed', '1'], ['Impacto de funcionalidades', 'quitar', 'añadir', 'Mayor ganancia']],
  [['29', '--cost', '6', '--churn', '0.05', '--cac', '80', '--market-size', '5000', '--fixed-cost', '20000', '--seed', '1'], ['Vida del cliente', 'se recupera en 4 meses', 'En resumen']],
  [['check', '49', '--buyers', '31', '--total', '200', '--wtp', '30,80', '--seed', '1'], ['No coincide', 'Para reproducirla']]
];
for (const [args, marcas] of casos) {
  const out = ok('cli.js', [...args, '--lang', 'es']);
  for (const m of marcas) assert.ok(out.includes(m), `${args.join(' ')}: falta "${m}"\n${out}`);
  sinIngles(out, args.join(' '));
}
const credito = ok('credit-cli.js', ['15', '70', '--step', '5', '--agents', '500', '--runs', '3', '--seed', '1', '--lang', 'es']);
assert.ok(credito.includes('Mejor tasa por ganancia') && credito.includes('ganancia/solic.') && credito.includes('<- máx. ganancia'));

// ---- Los errores salen en castellano, con el mismo codigo de salida ----
const e = run('cli.js', ['sweep', '10', '5', '--lang', 'es']);
assert.strictEqual(e.status, 2);
assert.ok(e.stderr.includes('<máx> debe ser mayor que <mín>') && e.stderr.includes("Ejecuta 'prezzio --help' para ver las opciones."));
const d = run('cli.js', ['--wtp,', '--lang', 'es']);
assert.strictEqual(d.status, 2);

// ---- json y csv no se tocan, y el ingles sigue igual ----
for (const f of ['json', 'csv']) {
  const a = ok('cli.js', ['sweep', '3', '8', '--wtp', '3,8', '--seed', '1', '--runs', '3', '--format', f, '--lang', 'es']);
  const b = ok('cli.js', ['sweep', '3', '8', '--wtp', '3,8', '--seed', '1', '--runs', '3', '--format', f, '--lang', 'en']);
  assert.strictEqual(a, b, `${f} es igual en los dos idiomas`);
}
assert.ok(ok('cli.js', ['5', '--wtp', '3,8', '--seed', '1', '--lang', 'en']).includes('PMF Score: 60%'));
console.log('OK (castellano)');
