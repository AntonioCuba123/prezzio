# Usar prezzio como biblioteca

Todo lo que hace la línea de comandos está disponible desde Node.js.

## Desde código

![Terminal: llamar a quickValidate desde Node y leer el resultado](quickstart-code.gif)

```js
const { quickValidate, runAbsSimulation } = require('./src/simulation');

// Validación rápida: 30 agentes. quickValidate(price, tolerance, persona, options)
const r = quickValidate(49);
console.log(r.pmfScore, r.buyCount, r.qualityScore);

// Con tus funcionalidades y una semilla para resultados reproducibles
quickValidate(49, 15, {}, { featuresOffered: ['Feature A', 'Feature B'], seed: 42 });

// Con el rango de WTP de tus clientes (por defecto $30–$80)
quickValidate(150, 15, { wtpRange: [100, 300] });

// Con tu costo por unidad: añade expectedProfit (ganancia por cliente potencial)
quickValidate(49, 15, {}, { unitCost: 20, seed: 8 }).expectedProfit; // 18.37

// Barrido de precios: curva promedio y precio óptimo por ingreso y por ganancia
const { sweepPrices } = require('./src/simulation');
const { points, best, plateau } = sweepPrices({ minPrice: 20, maxPrice: 100, step: 10, unitCost: 20 });
best.profit.price; // 50

// Control total: tamaño de muestra y perfil de cliente ideal (ICP)
runAbsSimulation({
  price: 49,
  featuresOffered: ['Feature A', 'Feature B'],
  numAgents: 100,
  tolerance: 15,
  seed: 42,                       // opcional
  persona: {
    wtpRange: [30, 80],
    featuresNeeded: ['Feature A'],
    toleranceMultiplier: 1.0
  }
});
```

> **Funcionalidades:** si no pasas `featuresOffered`, solo se evalúa el precio. Si las pasas, cuentan: un agente solo compra si, además de poder pagar, tu producto **cubre al menos el 50%** de las funcionalidades que necesita (`minFeatureCoverage`, entre 0 y 1). Los agentes necesitan funcionalidades llamadas `Feature A` … `Feature E` (o las de `persona.featuresNeeded`), así que usa esos nombres para que coincidan. `featuresOffered: []` significa que no ofreces ninguna: con la cobertura mínima por defecto (0.5) el PMF es 0 (con `minFeatureCoverage: 0` las funcionalidades se ignoran y vuelve a depender solo del precio).
