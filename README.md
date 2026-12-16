# prezzio: ensaya un precio o la tasa de un préstamo antes de lanzarlo

[![CI](https://github.com/AntonioCuba123/prezzio/actions/workflows/ci.yml/badge.svg)](https://github.com/AntonioCuba123/prezzio/actions/workflows/ci.yml)

<table>
<tr>
<td width="50%" valign="top" align="center">
<b>Un precio</b><br>
<img src="docs/story-2-agents.gif" alt="999 clientes sintéticos se ponen verdes, ámbar o rojos al mover el precio; los compradores mandan monedas a la caja" width="100%"><br>
<sub>¿Qué precio gana más?<br><code>node src/cli.js sweep 20 100 --cost 20</code></sub>
</td>
<td width="50%" valign="top" align="center">
<b>La tasa de interés de un préstamo</b><br>
<img src="docs/credit.gif" alt="Barras de ganancia por tasa: la aceptación cae y el riesgo de los préstamos otorgados sube al subir la tasa" width="100%"><br>
<sub>¿Qué tasa anual gana más?<br><code>node src/credit-cli.js 15 70 --step 1</code></sub>
</td>
</tr>
</table>

Un precio, o la tasa de interés de un préstamo, es barato de cambiar en teoría y caro de equivocar en la práctica. Las encuestas tardan semanas y las pruebas reales necesitan clientes (o una cartera) que quizá todavía no tienes. **prezzio** te deja ensayar primero: crea clientes o solicitantes sintéticos, recorre la variable que controlas y muestra cuánto se mueve la respuesta si tus supuestos están equivocados.

| | Precio | Tasa de un préstamo |
|---|---|---|
| La pregunta | ¿Qué precio gana más? | ¿Qué tasa anual gana más? |
| Qué sale mal | Muy bajo y todos compran mientras dejas dinero sobre la mesa. Muy alto y nadie compra, y lo descubres *después* de construir el producto | Muy baja y prestas a pérdida una vez contados el costo de fondeo y los impagos. Muy alta y **los buenos pagadores se van primero** (selección adversa): lo descubres meses después, en la cartera |
| Quién se simula | Clientes con una **disposición a pagar**, las funcionalidades que necesitan y una tolerancia | Solicitantes con la **tasa más alta que aceptarían** y una **probabilidad de impago** |
| Comando | `prezzio` | `prezzio-credit` |
| Qué obtienes | Los precios que maximizan el **ingreso** y la **ganancia**, qué tan segura es la respuesta, qué precio aguanta un supuesto equivocado | Aceptación, el riesgo de los préstamos realmente otorgados y la **ganancia** por tasa; qué tasa aguanta un estrés; qué tan ancha es la ganancia si los impagos se mueven juntos; un ajuste a tu cartera |
| Empieza aquí | [Precio](#precio-la-primera-corrida) | [Tasa de un préstamo](#tasa-de-un-préstamo-la-primera-corrida) |

En los dos casos te dice qué verificar con datos reales. Línea de comandos y biblioteca, sin dependencias, solo Node.js.

Sirve para una **idea nueva**, para un **negocio en marcha** que quiere subir, bajar o lanzar algo, y para **pequeños negocios** (un café, un taller, un servicio profesional).

> **Es una herramienta para explorar escenarios, no un estudio de mercado ni un modelo de crédito.** Los clientes y los solicitantes son sintéticos. La disposición a pagar (WTP) es **tu supuesto** (o tu encuesta), no un comportamiento medido: por defecto va de $30 a $80; defínela con `--wtp`. En los préstamos, la tasa que toleran los solicitantes, su probabilidad de impago y la pérdida en caso de impago también son **supuestos**: los valores por defecto son ilustrativos y hay que reemplazarlos por los de tu cartera. Toma cada resultado como una hipótesis que verificar con datos reales.

## Contenido

[Pruébalo](#pruébalo) · [Instalación](#instalación-y-requisitos) · [Míralo en acción](#míralo-en-acción) · [Precio en cinco pasos](#cómo-usarlo-para-un-precio-en-cinco-pasos) · [Tu cliente ideal](#define-a-quién-le-vendes-tu-cliente-ideal-icp) · [Tasa de un préstamo paso a paso](#cómo-usarlo-para-la-tasa-de-un-préstamo) · [Desde código](#úsalo-desde-código) · [Agentes de IA](#úsalo-con-agentes-de-ia) · [Qué comando uso](#qué-comando-uso) · [Límites](#lo-que-no-hace) · [Estructura](#estructura-del-proyecto) · [Pruebas](#pruebas) · [Documentación](#documentación)

## Pruébalo

Instálalo desde npm (Node.js 18 o más nuevo) o ejecútalo sin instalar. Elige la pregunta que tienes; cada una tarda segundos.

```bash
npm i -g prezzio
# o, sin instalar:
npx prezzio 49 --seed 8
```

**En castellano.** La ayuda, los resultados, los errores y las lecciones salen en castellano con `--lang es` o con `PREZZIO_LANG=es` (también si el idioma de tu computadora es el español). Con `--lang en` salen en inglés. Los formatos `--format json` y `--format csv` nunca se traducen. Los ejemplos de esta sección usan `--lang es`.

### Precio: la primera corrida

```bash
node src/cli.js 49 --seed 8 --lang es
```

```
Precio: $49
Puntaje PMF (quién compra): 63.33%
Compran: 19 de 30 clientes simulados (quizá: 10, no compran: 1)
Puntaje de calidad: 77.83%
Ingreso esperado por cliente potencial: $31.03
(Semilla 8: el resultado se puede reproducir)
```

El **Puntaje PMF** es la parte de los clientes simulados que compra. Multiplícalo por el precio y obtienes el ingreso; añade `--cost 20` y obtienes la ganancia. La misma semilla da siempre el mismo resultado. (Con `npm link` puedes escribir `prezzio 49` directamente.)

### Tasa de un préstamo: la primera corrida

```bash
node src/credit-cli.js 15 60 --step 5 --seed 1 --cap 45 --lang es
```

```
  tasa  acepta.  PD med    interés    fondeo   pérdida      opex     ganancia/solic.
 15.0%  100.0%    6.4%     779.99 -  418.26 -  203.50 -   80.00       78.23  <- máx. volumen
 ...
 35.0%   62.4%   10.8%    1159.26 -  267.46 -  223.97 -   49.94      617.89  <- máx. ganancia
 ...
Mejor tasa por ganancia: 35.0% -> 617.89 por solicitante, aceptación 62.4%, PD promedio de los préstamos otorgados 10.8%
```

Al subir la tasa, la aceptación cae **y** sube la probabilidad media de impago de los préstamos realmente otorgados (6.4% a 15%, 14.2% a 45%): es la selección adversa. Estos números salen de valores por defecto ilustrativos, no de una cartera real. → [Crédito](docs/credit.md)

### Aprende haciendo (precio y tasas de préstamo)

```bash
node src/cli.js practice --lang es      # la lista de lecciones
node src/cli.js practice 1 --lang es    # empieza aquí
```

Ocho lecciones cortas: un precio, una curva de precios, un supuesto equivocado, qué tan seguro es un número, funcionalidades, suscripciones, tasas de préstamo y compararlo con la realidad. Cada una ejecuta un comando real con una semilla fija (tu salida coincide con el texto), explica cómo leerlo, sugiere variaciones para probar y nombra el error que evita. No hay nada que instalar ni archivos que preparar.

## Instalación y requisitos

- **Node.js 18 o más nuevo.** No hay dependencias que instalar: el paquete no tiene ninguna.
- **Instala desde npm.** `npm i -g prezzio` instala `prezzio` (precio), `prezzio-credit` (tasa de un préstamo) y `prezzio-mcp` (servidor para agentes). Para ejecutarlo sin instalar, usa `npx prezzio 49 --seed 8`.
- **Para desarrollar, clona el repositorio.** Puedes ejecutar los scripts directamente: `node src/cli.js` (precio), `node src/credit-cli.js` (tasa de un préstamo) y `node src/mcp.js` (agentes). `npm link` dentro del clon instala los mismos comandos que una instalación global.
- **PowerShell.** Con los comandos de `npm link`, una lista sin comillas como `--wtp 100,300` llega al programa separada por un espacio. Los rangos (`--wtp`, `--rmax`) y las listas `--observed`, `--strategies` y `--scenarios` aceptan una coma o un espacio. Para `--features`, `--must-have`, `--feature-weights`, `--scenario` y `--wtp-grid`, cuyos elementos pueden contener espacios o un `;`, pon el valor entre comillas: `prezzio 5 --features "a,b,c"`.
- **Corre en tu máquina.** El motor no hace llamadas de red y tus supuestos nunca salen de tu computadora. Una corrida con 5 escenarios, 26 tasas y 20 réplicas cada una tarda unos segundos en una laptop.

![Terminal: instalar prezzio desde npm y correr una verificación de precio](docs/install.gif)

## Míralo en acción

Las animaciones se construyen con la salida real del motor y de la línea de comandos (`tools/gifs` las genera), no están dibujadas a mano. La animación del estrés de crédito también muestra la salida de una corrida real; su generador no está en este repositorio.

### El precio

**Cómo funciona.** Cada cliente sintético decide por su cuenta: compra si el precio está dentro de su disposición a pagar, duda ("quizá") cuando el precio se pasa un poco o falta una funcionalidad, y se va más allá de eso. Guía: [Conceptos](docs/concepts.md).

![Cada agente decide por su cuenta si compra, duda o se va](docs/how-it-works.gif)

**Cómo leer el Puntaje PMF.** Un Puntaje PMF alto a un precio bajo no es un buen negocio: lo que decide es el ingreso y la ganancia. Guía: [Conceptos](docs/concepts.md).

![Leer el Puntaje PMF a distintos precios](docs/pmf.gif)

**Barrido de precios.** Prueba cada precio de un rango y quédate con el mejor por ingreso y por ganancia. Guía: [Precios](docs/pricing.md).

![Un barrido de precios que marca el óptimo](docs/sweep.gif)

**Ingreso, ganancia y precio óptimo.** Un costo por unidad más alto empuja hacia arriba el precio que maximiza la ganancia; el que maximiza el ingreso no se mueve. Guía: [Precios](docs/pricing.md).

![El costo por unidad mueve el mejor precio por ganancia](docs/profit.gif)

**Costos fijos y punto de equilibrio.** ¿El lanzamiento se paga solo? `--fixed-cost` y `--market-size` añaden las unidades de equilibrio y la ganancia neta. Guía: [Precios](docs/pricing.md).

![Unidades de equilibrio a cada precio](docs/fixed-cost.gif)

**Qué tan segura es la respuesta.** Más clientes simulados y más corridas dan una respuesta más estable; P10, P50 y P90 muestran la dispersión. Guía: [Precios](docs/pricing.md).

![La dispersión del Puntaje PMF con pocos y muchos clientes simulados](docs/spread.gif)

**El dato que más importa.** Un rango de disposición a pagar distinto da un mejor precio distinto. Describe a tus clientes con `--wtp`. Guía: [Calibración](docs/calibration.md).

![Tres rangos de WTP, tres mejores precios distintos](docs/wtp-range.gif)

**Qué precio sobrevive a un error.** `--wtp-grid` corre el barrido con varios rangos de WTP y halla el precio que aguanta en todos. Guía: [Calibración](docs/calibration.md).

![Una cuadrícula de sensibilidad entre rangos de WTP](docs/sensitivity.gif)

**Calibra con tus propios datos.** Las respuestas de una encuesta se convierten en el mercado (`--wtp-file`), con una opción de suavizado para muestras pequeñas. Guía: [Calibración](docs/calibration.md).

![Cuarenta respuestas de encuesta se convierten en el mercado simulado](docs/calibrate.gif)

**Compáralo con la realidad.** `prezzio check` te dice si la simulación coincide con una conversión real. Guía: [Calibración](docs/calibration.md).

![Comparar la simulación con una conversión observada](docs/check.gif)

**Los resultados reales corrigen tu supuesto.** `prezzio learn` aprende una corrección de tu escala de WTP a partir de resultados observados; x1 significa que tu supuesto era correcto. Guía: [Calibración](docs/calibration.md).

![Aprender la escala de WTP a partir de resultados reales](docs/learn.gif)

**Importa una encuesta de precios.** Encuestas Gabor-Granger y Van Westendorp: dónde la gente deja de objetar. Guía: [Calibración](docs/calibration.md).

![Importar una encuesta Van Westendorp](docs/survey.gif)

**Qué funcionalidad mueve más compradores.** `prezzio impact` ordena las funcionalidades que podrías añadir (o perder) según los compradores que traen. Guía: [El mercado](docs/market.md).

![Ordenar funcionalidades por su impacto en los compradores](docs/impact.gif)

**La competencia como costo de cambio.** Los clientes que ya usan una alternativa necesitan una razón para moverse. Guía: [El mercado](docs/market.md).

![Un costo de cambio y una cuota de la alternativa](docs/switching.gif)

**Un cliente vale más que un pago.** Con abandono (churn), el simulador informa el valor de vida del cliente y la recuperación frente a tu costo de adquisición. Guía: [Suscripciones](docs/subscriptions.md).

![Valor de vida, abandono y recuperación](docs/ltv.gif)

**Cuántos visitantes necesita una prueba de precio.** `prezzio experiment` muestra quién halla el mejor precio probándolo, y qué tan rápido. Guía: [Precios](docs/pricing.md).

![Pruebas de precio simuladas y los visitantes que necesitan](docs/experiment.gif)

### La tasa de un préstamo

![Barras de ganancia por tasa: la aceptación cae y el riesgo de los préstamos otorgados sube al subir la tasa](docs/credit.gif)

`prezzio-credit` recorre la tasa anual y muestra la aceptación, el riesgo de los préstamos realmente otorgados y la ganancia por solicitante. La siguiente animación es una corrida real de la prueba de estrés, con subtítulos en castellano: [qué riesgo duele más](docs/credit-stress-example.md).

![Corrida real de prezzio-credit stress: un comando, cuatro escenarios, la ganancia por tasa y la tasa que aguanta](docs/credit-stress.gif)

## Cómo usarlo para un precio en cinco pasos

1. **Ensaya un precio.** Di cuánto crees que pagan tus clientes: `prezzio 49 --wtp 30,80`.
2. **Halla el mejor precio.** `prezzio sweep 20 100 --cost 20` dibuja la curva de precios y marca el óptimo por ingreso y por ganancia. → [Precios](docs/pricing.md)
3. **Pon a prueba tu supuesto.** `prezzio sweep 20 100 --cost 20 --wtp-grid "20,70;30,80;40,100"` muestra qué precio sobrevive si el rango de WTP está equivocado. → [Calibración](docs/calibration.md)
4. **Trae evidencia.** Reemplaza el supuesto por respuestas de una encuesta (`--wtp-file`, `prezzio survey`) y compara el modelo con una conversión real (`prezzio check`), o aprende de los resultados reales cuánto te equivocaste (`prezzio learn`). → [Calibración](docs/calibration.md)
5. **Decide y luego verifica.** Usa el simulador para elegir dos o tres precios y pruébalos con clientes reales.

Cuando el mercado es menos simple: WTP sesgada y segmentos, un competidor que tus clientes usan hoy, funcionalidades que importan más o menos, o una suscripción con abandono. → [El mercado](docs/market.md) · [Suscripciones](docs/subscriptions.md)

## Define a quién le vendes: tu cliente ideal (ICP)

Por defecto el simulador usa un mercado genérico (clientes que pagarían de $30 a $80). Eso no dice nada de *tus* clientes: un producto de $99 muestra 0% ahí. Describe tu **perfil de cliente ideal** con los tres parámetros de la persona y simula solo a ese cliente.

| Parámetro | Qué es | Qué hace en el modelo |
|---|---|---|
| `wtpRange` | `[mín, máx]` que pagaría tu ICP | El que más mueve el resultado. En la línea de comandos: `--wtp 50,150` |
| `featuresNeeded` | Funcionalidades que este cliente necesita | Solo cuentan si también declaras `featuresOffered`. Los clientes simulados compran si cubres al menos el 50% de lo que necesitan |
| `toleranceMultiplier` | Escala la tolerancia al precio de este cliente | Cambia cuántos de los que no compran caen en "quizá" en lugar de "no compra". **No** cambia quién compra, así que el Puntaje PMF no se mueve |

```js
const { runMonteCarlo } = require('./src/simulation');

const features = ['Gestión de inventario', 'Optimización de rutas', 'Pedidos a proveedores', 'Reporte de mermas'];

// SaaS para restaurantes a $99 al mes: dueños que pagarían de $50 a $150 y necesitan esas cuatro funcionalidades
const r = runMonteCarlo({
  price: 99, tolerance: 12, runs: 200, seed: 1, numAgents: 30,
  persona: { wtpRange: [50, 150], featuresNeeded: features },
  featuresOffered: features
});
console.log(r.pmfScore); // { mean: 51.75, p10: 40, p50: 50, p90: 63.66 }
```

Qué cambia cuando describes al cliente (todo con `seed: 1`, 200 corridas de 30 clientes simulados; el mismo fragmento reproduce cada fila):

| A quién simulas, a $99 | Puntaje PMF (media) |
|---|---|
| El mercado por defecto ($30–$80) | 0% |
| Tu ICP, WTP $50–$150 (solo precio, sin declarar funcionalidades) | 51% |
| Tu ICP, WTP $50–$150, y cubres las 4 funcionalidades que necesita | 52% |
| ...y cubres solo 2 de las 4 | 52% (con la mitad de las funcionalidades basta para comprar) |
| ...y cubres solo 1 de las 4 | 0% |

El mismo ICP a distintos precios (con las cuatro funcionalidades): **$79 → 71%**, **$99 → 52%**, **$129 → 21%**. Para hallar el mejor precio para ese cliente: `node src/cli.js sweep 60 160 --wtp 50,150 --cost 30`.

> **Sigue siendo tu supuesto.** La disposición a pagar y las necesidades del ICP son lo que *tú* crees de esos clientes, no datos sobre restaurantes. El Puntaje PMF compara escenarios; no es una probabilidad de éxito. Contrasta el rango con clientes reales (`prezzio check`, `prezzio learn`). Para simular varios grupos a la vez (uno sensible al precio y uno premium), usa `segments`: mira [El mercado](docs/market.md).

## Cómo usarlo para la tasa de un préstamo

El camino de los préstamos va de un primer barrido a una prueba de estrés, una mirada a los peores años y un ajuste a tu cartera. Cada paso responde una pregunta distinta y cada valor por defecto es un supuesto que debes reemplazar por el tuyo.

1. **Recorre la tasa.** `prezzio-credit 15 70` muestra la aceptación, el riesgo de los préstamos otorgados y la ganancia por solicitante a cada tasa, y marca la mejor.
2. **Pon tu economía.** `--funding 9 --lgd 0.7 --term 36 --amount 8000 --opex 100`: costo de fondeo, pérdida en caso de impago, plazo, capital y costo por préstamo.
3. **Di quiénes son tus solicitantes.** `--rmax 25,70` (tasas que aceptarían), `--pd 5` (probabilidad mediana de impago) y `--rho 0.5` (qué tanto los solicitantes más riesgosos toleran tasas más altas; `0` apaga la selección adversa).
4. **Añade las restricciones.** `--cap 36` para una tasa máxima legal y `--max-pd 8` para rechazar solicitantes con más de cierta probabilidad de impago.
5. **Estréssalo.** `prezzio-credit stress` corre el mismo barrido con supuestos peores y halla la tasa que aguanta (abajo).
6. **Mira los malos años.** `prezzio-credit losses` simula impagos que pueden moverse juntos y muestra la dispersión de la ganancia, no solo el promedio (abajo).
7. **Ajústalo a tu cartera.** `prezzio-credit calibrate portfolio.csv` estima el rango de aceptación, el impago mediano y `rho` a partir de tus números por tramo de tasa, y dice lo que no pueden decir (abajo).
8. **Revisa los supuestos y luego verifica.** La pendiente del impago frente a la tasa es lo que más mueve el óptimo y una sola foto de una cartera no la puede medir. Usa el resultado para elegir tasas que probar con solicitantes reales. → [Crédito](docs/credit.md)

### Prueba de estrés: qué tasa aguanta

`prezzio-credit stress` corre el mismo barrido con supuestos peores y muestra qué tasa sigue ganando dinero en todos.

```bash
node src/credit-cli.js stress 10 35 --step 1 --amount 160000 --term 48 \
  --funding 8 --pd 4 --lgd 0.35 --opex 2500 --rmax 12,35 --rho 0.5 --seed 42 \
  --scenario "funding_up:funding=+3" --scenario "default_x2:pd=x2" \
  --scenario "collateral_loses_value:lgd=+0.15" --scenario "all_three:funding=+3,pd=x2,lgd=+0.15"
```

Con esos supuestos ilustrativos la mejor tasa casi no se mueve (de 23% a 25%) mientras la ganancia cae hasta un 61%; la tasa que mejor sobrevive al peor caso es 25% y la de menor arrepentimiento es 24%. Que ninguna tasa aguante también es una respuesta válida, y el comando lo dice. Lectura completa, con cada número y lo que no hace: [Estrés de crédito: qué riesgo duele más](docs/credit-stress-example.md). Un segundo caso, préstamos de vehículos a empresas: [caso resuelto](docs/credit-b2b-vehicle.md).

### Impagos simulados: qué tan ancha es la ganancia

Los barridos devuelven valores esperados, así que una cartera siempre gana el promedio. `prezzio-credit losses` arma muchas carteras en las que cada préstamo cae o no en impago, y `--default-corr` fija cuánto se mueven juntos los impagos por un golpe común.

```bash
node src/credit-cli.js losses 15 45 --step 5 --seed 1 --default-corr 0.3 --sim-runs 400
```

La correlación no cambia la pérdida esperada, solo su dispersión. Con los valores ilustrativos por defecto, a una tasa de 30% la ganancia media se mantiene cerca de 585 por solicitante mientras el percentil 5 cae de 556 (impagos independientes) a 133 (correlación 0.3), y la mejor tasa en un mal año pasa de 35% a 45%. La correlación es un supuesto: una foto de una cartera no la mide. → [Crédito](docs/credit.md#impagos-simulados-qué-tan-ancha-es-la-ganancia)

### Calibra con tu cartera

```bash
node src/credit-cli.js calibrate examples/credit-portfolio-synthetic.csv
```

Da una fila por cada tramo de tasa que ofreciste de verdad (tasa en %, solicitantes, otorgados, impagos en 12 meses). Estima el rango de aceptación, la probabilidad mediana de impago y `rho` con errores estándar, te dice si el modelo reproduce tus tramos e imprime el comando que debes correr con esos números. Los agregados no pueden separar la dispersión del riesgo, la pendiente del impago frente a la tasa y `rho`, así que las dos primeras son supuestos que tú pones y la salida muestra cuánto se mueven las estimaciones al cambiarlos. El archivo de ejemplo es sintético. → [Crédito](docs/credit.md#calibra-con-tu-cartera)

Cómo encaja junto a un modelo de scoring y lo que no afirma: [junto a un modelo de scoring](docs/credit-hybrid.md).

## Úsalo desde código

```js
const { quickValidate, sweepPrices } = require('./src/simulation');

quickValidate(49, 15, {}, { unitCost: 20, seed: 8 }).expectedProfit;                 // ganancia por cliente potencial
sweepPrices({ minPrice: 20, maxPrice: 100, step: 10, unitCost: 20 }).best.profit.price; // mejor precio por ganancia
```

El motor de préstamos está en `src/credit.js` (`sweepRates`, `stressRates`, `simulateSweep`) y la calibración en `src/credit-calibrate.js` (`calibrate`). Guía completa, con la persona, las opciones y la forma del resultado: [Biblioteca](docs/library.md).

## Úsalo con agentes de IA

`prezzio-mcp` es un servidor MCP por stdio. El agente recibe seis herramientas y tú preguntas en lenguaje natural:

| Herramienta | Qué responde |
|---|---|
| `price_sweep` | Qué precio maximiza el ingreso y cuál maximiza la ganancia |
| `price_check` | Qué parte de los clientes compra a un precio |
| `rate_sweep` | Qué tasa anual de un préstamo gana más por solicitante |
| `rate_stress` | Qué tasa de un préstamo sigue ganando dinero con peores condiciones |
| `rate_losses` | Qué tan ancha es la ganancia con impagos simulados que pueden moverse juntos |
| `rate_calibrate` | Ajusta el modelo de préstamos a tu cartera por tramo de tasa |

Los supuestos son obligatorios: sin ellos la herramienta devuelve un error que le dice al agente que te pregunte en lugar de adivinar.

```bash
claude mcp add prezzio -- node /ruta/a/prezzio/src/mcp.js
```

Configuración para Claude Desktop, Cursor y opencode, y cómo usa `AGENTS.md` un agente de terminal: [Agentes de IA](docs/agents.md).

## ¿Qué comando uso?

| Quiero saber… | Comando | Guía |
|---|---|---|
| ¿Qué parte compraría a este precio? | `prezzio 49 --wtp 30,80` | [Conceptos](docs/concepts.md) |
| ¿Qué precio gana más? | `prezzio sweep 20 100 --cost 20` | [Precios](docs/pricing.md) |
| ¿Cubro mis costos fijos? | `prezzio 49 --cost 20 --fixed-cost 5000 --market-size 1000` | [Precios](docs/pricing.md) |
| ¿Qué tan segura es esa respuesta? | `prezzio 49 --runs 200 --cost 20` (P10 / P50 / P90) | [Precios](docs/pricing.md) |
| ¿Qué precio sobrevive a un supuesto equivocado? | `prezzio sweep … --wtp-grid "…"` | [Calibración](docs/calibration.md) |
| ¿Qué dicen las respuestas de mi encuesta? | `prezzio sweep … --wtp-file respuestas.csv`, `prezzio survey …` | [Calibración](docs/calibration.md) |
| ¿El modelo coincide con lo que pasó de verdad? | `prezzio check 49 --buyers 31 --total 200` | [Calibración](docs/calibration.md) |
| ¿Cuántos visitantes necesita una prueba de precio? | `prezzio experiment 30 80 --wtp 30,80 --visitors 2000` | [Precios](docs/pricing.md) |
| ¿Qué dicen los resultados reales sobre el WTP y el mejor precio? | `prezzio learn 30 100 --observed "49:31/200,59:22/190"` | [Calibración](docs/calibration.md) |
| ¿Qué funcionalidad debo construir después? | `prezzio impact 40 --features "A,B"` | [El mercado](docs/market.md) |
| ¿Y si los clientes usan hoy una alternativa? | `prezzio 49 --switching-cost 20 --incumbent-share 0.6` | [El mercado](docs/market.md) |
| ¿Cuánto vale un suscriptor? | `prezzio 29 --cost 6 --churn 0.05 --cac 80` | [Suscripciones](docs/subscriptions.md) |
| ¿Qué tasa anual gana más en un préstamo? | `prezzio-credit 15 70 --cap 36` | [Crédito](docs/credit.md) |
| ¿Qué tasa de un préstamo sobrevive a peores condiciones? | `prezzio-credit stress 15 70` | [Crédito](docs/credit.md) |
| ¿Qué pierdo si mis solicitantes más riesgosos toleran las tasas más altas? | `prezzio-credit 15 70 --rho 0.8` (contra `--rho 0`) | [Crédito](docs/credit.md) |
| ¿Y si rechazo solicitantes riesgosos o hay un tope legal? | `prezzio-credit 15 70 --max-pd 8 --cap 36` | [Crédito](docs/credit.md) |
| ¿Qué tan ancha es la ganancia si los impagos se mueven juntos? | `prezzio-credit losses 15 45 --default-corr 0.3` | [Crédito](docs/credit.md) |
| ¿Puedo ajustar el modelo a mi cartera? | `prezzio-credit calibrate portfolio.csv` | [Crédito](docs/credit.md) |
| Usarlo desde Node.js | `quickValidate`, `sweepPrices`, … | [Biblioteca](docs/library.md) |
| Preguntar en lenguaje natural desde Claude, Cursor, opencode… | `prezzio-mcp` (servidor MCP) | [Agentes de IA](docs/agents.md) |

Todas las opciones: [Referencia](docs/reference.md) o `prezzio --help`. Para cada comando, qué estás suponiendo y qué verificar con clientes reales: [Supuestos](docs/assumptions.md).

## Lo que no hace

- **No predice ventas**: compara escenarios entre sí, y la respuesta depende de tu supuesto sobre la disposición a pagar.
- **No se ajusta a un historial de compras**; se puede calibrar con encuestas y aprender una corrección de tu supuesto de WTP a partir de resultados reales (`prezzio learn`).
- **No modela** un rival que responde por rondas, con retraso o recuperando a tus clientes (un rival solo reacciona una vez a tu precio, con una regla que tú declaras), un límite de capacidad fuera de las temporadas, ni la decisión entre guardar una cosecha y venderla ya. El abandono sí puede cambiar con el precio (`--churn-slope`), pero las temporadas todavía no se combinan con el abandono.
- En los préstamos, `prezzio-credit` es **un periodo y un producto** (sin prepago, refinanciación ni etapas de mora), sus impagos son **supuestos ilustrativos**, y `prezzio-credit calibrate` lo ajusta solo a **agregados por tramo de tasa**, que dejan algunos números sin identificar. La tasa del banco central es una entrada mediante `--funding`, no algo que el modelo explique.

Más en [Límites](docs/limitations.md).

## Estructura del proyecto

```
src/
  simulation.js     motor de precios: agentes, Monte Carlo, barridos, experimentos, aprendizaje
  credit.js         motor de tasas de préstamo: selección adversa, pérdida por impago, escenarios de estrés, impagos simulados
  credit-calibrate.js  ajuste del modelo de préstamos a una cartera por tramo de tasa
  stats.js          utilidades de la distribución normal
  data.js           encuestas y archivos de WTP (CSV, Gabor-Granger, Van Westendorp)
  cli.js            entrada de prezzio              cli/  sus comandos (price, sweep, check, impact, learn, survey, experiment, practice)
  credit-cli.js     entrada de prezzio-credit
  mcp.js            servidor MCP (seis herramientas)
  style.js          colores de la terminal
docs/               guías, referencia y las animaciones
examples/           scripts ejecutables y archivos CSV de ejemplo
test/               las pruebas (las corre npm test)
tools/              herramientas del mantenimiento: gifs, video y anclas (no van en el paquete)
site/               página de presentación
```

## Pruebas

```bash
npm test
```

Las pruebas corren una tras otra: el motor de precios, el motor de préstamos, la sección del cliente ideal de este README, las reglas del modelo, el servidor MCP, el estilo de la terminal, las lecciones de práctica, la estructura del repositorio, y los números y comandos citados por las páginas de crédito. La documentación también se prueba: cada enlace e imagen debe existir, `docs/reference.md` debe contener la salida actual de `prezzio --help`, y las cifras citadas en las páginas de crédito se recalculan con el motor. Más en [Desarrollo](docs/development.md).

## Documentación

Las guías de `docs/`, la ayuda y los resultados de la herramienta, y el servidor MCP están en castellano; el inglés se elige con `--lang en` (o `PREZZIO_LANG=en`).

- [Conceptos](docs/concepts.md): cómo deciden los agentes y cómo leer un resultado
- [Precios](docs/pricing.md): barridos, ingreso y ganancia, costos fijos, dispersión
- [Calibración](docs/calibration.md): del supuesto a la evidencia
- [El mercado](docs/market.md): segmentos, competencia, funcionalidades
- [Suscripciones](docs/subscriptions.md): retención y valor de vida
- [Crédito](docs/credit.md): elegir la tasa de un préstamo (selección adversa y pérdida por impago)
- [Biblioteca](docs/library.md) · [Referencia](docs/reference.md) · [Supuestos](docs/assumptions.md) · [Límites](docs/limitations.md) · [Desarrollo](docs/development.md)

[Historial de cambios](CHANGELOG.md) · [Licencia MIT](LICENSE) · [Código de conducta](CODE_OF_CONDUCT.md)
