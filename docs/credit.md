# Crédito: elegir la tasa de un préstamo

Halla la tasa anual que maximiza la ganancia esperada de un producto de préstamo, y mira a quién pierdes y a quién conservas a medida que sube la tasa.

![Barras de ganancia por tasa: la aceptación cae y el riesgo de los préstamos otorgados sube al subir la tasa](credit.gif)

> **Herramienta de escenarios, no un modelo de crédito.** Cada valor por defecto de abajo (cuánta tasa toleran los solicitantes, qué tan riesgosos son, la pérdida en caso de impago) es un **supuesto**. Reemplázalos por los de tu propia cartera antes de leer algo en los números.

## Qué lo distingue de un precio

Una tasa no es un precio. Dos cosas cambian la respuesta:

1. **Selección adversa.** Los solicitantes con menos alternativas suelen ser los más riesgosos, y toleran las tasas más altas. Sube la tasa y los buenos pagadores se van primero. `--rho` fija qué tan fuerte es ese vínculo (0 = ninguno, 1 = fuerte).
2. **Pérdida por impago.** Cada préstamo puede fallar. El prestamista pierde `LGD × saldo pendiente` y deja de recibir interés. Una tasa más alta además hace más pesadas las cuotas, así que la probabilidad de impago sube con ella (`--pd-sensitivity`).

## `prezzio-credit`

```bash
node src/credit-cli.js 15 70 --step 5 --seed 1 --market-size 10000 --lang es
```

```
  tasa  acepta.  PD med    interés    fondeo   pérdida      opex     ganancia/solic.
 15.0%  100.0%    6.4%     779.99 -  418.26 -  203.50 -   80.00       78.23  <- máx. volumen
 ...
 35.0%   62.4%   10.8%    1159.26 -  267.46 -  223.97 -   49.94      617.89  <- máx. ganancia
 ...
 60.0%    0.0%    0.0%       0.00      0.00      0.00      0.00        0.00

Mejor tasa por ganancia: 35.0% -> 617.89 por solicitante, aceptación 62.4%, PD promedio de los préstamos otorgados 10.8%
```

Por solicitante (termine pidiendo el préstamo o no): `interés − costo de fondeo − pérdida esperada − costo operativo`. **acepta.** es la parte de todos los solicitantes que termina con un préstamo; **PD med** es el riesgo de los préstamos realmente otorgados, que es donde se ve la selección adversa.

Con `npm link` puedes escribir `prezzio-credit` directamente.

| Quiero… | Opción |
|---|---|
| Respetar una tasa máxima legal | `--cap 36` (el barrido se detiene ahí y avisa si el óptimo queda en el tope) |
| Rechazar solicitantes riesgosos | `--max-pd 8` (política de crédito: rechaza una PD por encima de 8%) |
| Usar mi propio costo de fondeo, pérdida y plazo | `--funding 9 --lgd 0.7 --term 36 --amount 8000 --opex 100` |
| Decir cuánta tasa toleran mis solicitantes | `--rmax 25,70` (% anual, uniforme entre los dos) |
| Decir qué tan riesgosos son | `--pd 5 --pd-sigma 0.8` |
| Apagar o subir la selección adversa | `--rho 0` / `--rho 0.8` |
| Resultados más estables | `--runs 50 --agents 5000` |
| Contar a los prestatarios que vuelven | `--repeat-prob 0.7 --cycles 4` (mira "Negocio repetido" más abajo) |
| Descontar los flujos, o dejar que los prestatarios paguen por adelantado | `--discount 9 --prepay 8` (mira "Calendario" más abajo) |
| Salida legible por máquina | `--format json` (o `--json`) |

Corre `prezzio-credit --help` para ver cada opción y su valor por defecto.

## Negocio repetido: el prestatario que vuelve

Un préstamo corto suele valer más como el primero de varios. Por defecto cada préstamo va solo. Con `--repeat-prob` el barrido cuenta los préstamos que vienen después: quien termina el plazo **sin impago** vuelve a pedir con esa probabilidad, hasta `--cycles` préstamos en total (el primero incluido). El ciclo *k* pesa `(supervivencia x repeat-prob)^(k-1)`, donde *supervivencia* es la probabilidad de terminar el plazo sin impago a esa tasa, así que los prestatarios más riesgosos pesan menos en los ciclos posteriores.

```bash
node src/credit-cli.js 20 200 --step 5 --amount 1000 --term 3 --funding 12 --opex 20 --lgd 0.7 --pd 8 --rho 0.6 --rmax 40,200 --agents 1000 --runs 10 --seed 1 --repeat-prob 0.7 --cycles 4 --opex-repeat 5 --lang es
```

```
Se cuenta el negocio repetido: como máximo 4 préstamos por prestatario, el 70% de quienes terminan el plazo vuelve a pedir. La ganancia es por solicitante sobre todos sus préstamos, sin descontar en el tiempo.
Mejor tasa por ganancia: 100.0% -> 132.82 por solicitante, aceptación 62.5%, PD promedio de los préstamos otorgados 27.3%, 2.32 préstamos por prestatario
```

| Opción | Qué hace |
|---|---|
| `--repeat-prob N` | De 0 a 1, una fracción como `--lgd`. 0 (el valor por defecto) apaga toda la función: los resultados son idénticos a los de una corrida sin ella |
| `--cycles N` | Préstamos contados por prestatario, el primero incluido (por defecto 1). Exige `--repeat-prob` |
| `--opex-repeat N` | Costo de un préstamo repetido (por defecto: `--opex`). Suele ser menor: la identidad y el puntaje ya existen |
| `--repeat-discount N` | Puntos de tasa anual que se le quitan a un préstamo repetido, en porcentaje (por defecto 0) |

Qué leer de ahí: con un solo préstamo el mismo ejemplo gana 48.47 por solicitante; contando los préstamos repetidos gana 132.82. Ojo: `--repeat-prob` es **un número que tú supones**: no depende de la tasa ni de cómo fue el primer préstamo, así que un descuento para quien repite solo paga si sube esa probabilidad, y el modelo no puede decirte si lo hace. Mídelo con tus propias renovaciones. La ganancia no se descuenta en el tiempo, el riesgo de un prestatario no cambia entre préstamos, y `prezzio-credit losses` no modela el negocio repetido (rechaza las opciones).

## Calendario: descuento y pago anticipado

Por defecto la ganancia de un préstamo es la suma simple de sus flujos mensuales y cada préstamo llega al vencimiento. En préstamos largos (hipotecas, leasing, vehículos) las dos cosas sobrestiman el valor: un sol de interés en el año diez vale menos que uno de hoy, y muchos prestatarios pagan por adelantado. Dos opciones, apagadas por defecto:

```bash
node src/credit-cli.js 8 14 --step 0.5 --amount 160000 --term 120 --funding 8 --opex 2500 --lgd 0.35 --pd 3 --rho 0.5 --rmax 8,14 --agents 1000 --runs 10 --seed 1 --discount 9 --prepay 8 --lang es
```

```
Se cuenta el calendario: flujos descontados al 9% anual (el costo de originación se paga hoy); 8% anual de los prestatarios que no han incumplido paga todo el saldo por adelantado.
Mejor tasa por ganancia: 11.5% -> 3433.74 por solicitante, aceptación 42.0%, PD promedio de los préstamos otorgados 4.0%
```

| Opción | Qué hace |
|---|---|
| `--discount N` | Tasa anual, en porcentaje (como `--funding`), que trae a hoy el interés, el fondeo y la pérdida de cada mes. 0 (el valor por defecto) significa sin descontar. El costo de originación (`--opex`) se paga hoy y no se descuenta |
| `--prepay N` | Probabilidad anual, en porcentaje, de que un prestatario que no ha incumplido pague todo el saldo por adelantado. 0 (el valor por defecto) significa nunca. El interés de ese mes se paga igual; nada después |

Qué leer de ahí: el mismo préstamo gana 6,473.18 por solicitante sin descontar, 4,607.24 con `--discount 9`, 4,696.02 con `--prepay 8` y 3,433.74 con ambos. La tasa que maximiza la ganancia no se movió aquí (11.5%); la ganancia sí. Los dos números son **supuestos que das tú**: el descuento es el rendimiento que le pides al capital (no es `--funding`), y el pago anticipado es la parte de tu propia cartera que paga por adelantado cada año (mira tus últimas cohortes).

- Con `--repeat-prob`, quien pagó por adelantado cuenta como alguien que terminó sin impago y puede volver a pedir; un préstamo repetido empieza al final del plazo anterior (el calendario del contrato), y con `--discount` sus flujos se traen de vuelta esa cantidad de meses.
- Se aplican a `prezzio-credit` y a `prezzio-credit stress`. `prezzio-credit losses`, `prezzio-credit calibrate` y la función de biblioteca `simulateSweep` las rechazan: sus impagos simulados usan el calendario sin descontar hasta el vencimiento.
- Cuidado con la unidad: aquí `--discount` es un **porcentaje anual**; en `prezzio` (precios) `--discount` es una fracción mensual.

## Desde Node.js

```js
const { sweepRates } = require('prezzio/src/credit');
const r = sweepRates(0.15, 0.70, { step: 0.01, runs: 20, seed: 1, fundingCost: 0.09, lgd: 0.7 });
r.optimalByProfit;   // { rate, takeUp, avgPd, profitPerApplicant, ... }
r.optimumAtEdge;     // true si la mejor tasa está en el borde del rango: ensánchalo
```

`createApplicants`, `evaluateRate` y `loanEconomics` también se exportan.

## Estrés: qué tasa aguanta

La mejor tasa con tus supuestos base puede perder dinero si las condiciones empeoran. `stress` corre el mismo barrido con peores supuestos y halla la tasa que sigue ganando dinero en todos:

```bash
node src/credit-cli.js stress 15 70 --step 1 --funding 8 --pd 4 --lgd 0.35 --rho 0.5 --seed 42
```

- Cada escenario es un **desplazamiento de tus propios supuestos**, no un conjunto de valores inventados. Los presets `adverse` y `severe` (`--scenarios adverse,severe`, el valor por defecto) son **ilustrativos**: fondeo +3 y +6 puntos, probabilidad de impago x2 y x3.75, LGD +0.15 y +0.30, rho +0.2 y +0.4. Reemplázalos por lo que de verdad temes:
  `--scenario "fuel:funding=+2,pd=x1.5"` (`+3` suma puntos, `x2` multiplica, `0.5` sin signo fija el valor; la opción se repite).
- Un escenario también puede desplazar cuatro supuestos más: `rmax` (`rmax=-10` baja 10 puntos los dos extremos del rango que aceptan los solicitantes, `rmax=x0.8` los escala; no se puede fijar a un valor simple), `pd-sensitivity=x2`, `opex=+40` y `repeat-prob=-0.3` (este exige `--repeat-prob` y `--cycles`). Aparecen en la salida bajo "Otros supuestos que cambia un escenario", y un escenario que no los nombra los deja como están. El lado de la demanda (`rmax`) es el supuesto más débil de la mayoría de los casos, así que es el primero que vale la pena estresar:

```bash
node src/credit-cli.js stress 15 70 --step 5 --amount 5000 --term 24 --funding 8 --opex 80 --lgd 0.6 --pd 5 --rmax 20,60 --agents 1000 --runs 10 --seed 1 --scenario "Demanda debil:rmax=-10" --scenario "Costo y riesgo:pd-sensitivity=x2,opex=+40"
```

La mejor tasa es 35% en la base (671 por solicitante) y 30% cuando los solicitantes aceptan 10 puntos menos (402). El mejor peor caso es 30% (al menos 402 en todos los escenarios) y el menor arrepentimiento es 35% (nunca más de 19 por debajo de la mejor tasa de cualquier escenario). Aquí una tasa por encima de 50% no gana nada si la demanda es débil.
- La tabla muestra la ganancia por solicitante de cada tasa en cada escenario, el **mejor peor caso** y el **menor arrepentimiento**, como hace `--wtp-grid` con un precio.
- Si ninguna tasa gana dinero en todos los escenarios, lo dice: "no hay una tasa que aguante". La tasa de menor arrepentimiento no es entonces una recomendación de prestar. Una tasa con una peor ganancia de 0 es solo la tasa que nadie acepta.
- Una prueba de estrés muestra cuánto se mueve la respuesta, no qué va a pasar. Cambia a la vez el fondeo, el riesgo, la pérdida y la selección adversa; no modela sectores ni los ingresos de los clientes, y sus impagos son valores esperados: para impagos que se mueven juntos, mira la sección siguiente.

### Rangos en lugar de escenarios

Un escenario es una conjetura. Cuando lo que no sabes es un rango (un fondeo entre 6% y 12%, la demanda 10 puntos para cada lado), `--sample N --range R` sortea N combinaciones dentro de **tus** rangos (uniformes, reproducibles con `--seed`) y muestra, para cada tasa, el P10, la mediana y el P90 de su ganancia por solicitante, la parte de combinaciones en que pierde dinero, y la tasa con la mejor mediana, el mejor P10 y el menor arrepentimiento:

```bash
node src/credit-cli.js stress 15 70 --step 5 --amount 5000 --term 24 --funding 8 --opex 80 --lgd 0.6 --pd 5 --rmax 20,60 --agents 500 --runs 3 --seed 1 --sample 20 --range "funding=6:12,pd=3:9,rmax_add=-10:10"
```

La mejor mediana es 40% (mediana 592 por solicitante, 372 en el P10 y 901 en el P90); el mejor P10 es 35% (413 en el P10, mediana 582); el menor arrepentimiento es 40% (nunca más de 54 por debajo de la mejor tasa de cualquier combinación). Leyéndolo: 40% gana más en el medio, pero 35% es más seguro en las malas combinaciones, y las dos superan a 15% hasta 25%.

| Rango | Unidad | Qué hace |
|---|---|---|
| `funding`, `pd` | porcentaje | Reemplaza el valor base por un sorteo del rango |
| `lgd`, `rho`, `pd-sensitivity`, `opex`, `repeat-prob` | como las opciones | Lo mismo (`repeat-prob` exige `--repeat-prob` y `--cycles`) |
| `rmax_add` | puntos porcentuales | Se suma a los dos extremos de `--rmax`, como `rmax=-10` en un escenario |

- **Ningún rango tiene un valor por defecto**: un rango es una afirmación sobre lo que no sabes, y eso solo lo sabes tú. La salida los repite.
- P10 y P90 son percentiles de las combinaciones sorteadas, no de resultados reales: ensancha o estrecha los rangos y se mueven. `--sample` acepta de 1 a 500 combinaciones (cada una corre un barrido completo: `--agents` y `--runs` fijan el tiempo), y reemplaza a `--scenarios` y `--scenario`.
- Cada combinación enfrenta a los mismos solicitantes, así que las diferencias vienen solo de los supuestos (sin `--seed` se sortea una semilla para toda la corrida, así que igual los comparten; la corrida deja de ser reproducible). Un rango con los extremos iguales es el barrido simple con ese valor.

## Impagos simulados: ¿qué tan ancha es la ganancia?

Los barridos de arriba devuelven valores **esperados**: a cada préstamo se le carga su probabilidad de impago, así que una cartera siempre gana exactamente el promedio. Una cartera real no: los préstamos caen o no en impago, y en un mal año muchos caen juntos. `losses` simula eso. Arma muchas carteras, deja que cada préstamo caiga o no en impago, e informa la **dispersión** de la ganancia y no solo la media:

```bash
node src/credit-cli.js losses 15 45 --step 5 --seed 1 --default-corr 0.3 --sim-runs 400
```

- `--default-corr` (de 0 a 0.99) dice cuánto se mueven juntos los impagos. Cada cartera simulada sortea un golpe común, un buen año o un mal año, y cada préstamo cae en impago con la probabilidad condicionada a él (un modelo de un factor). En 0 los impagos son independientes.
- `--sim-runs` es el número de carteras simuladas (por defecto 300, como máximo 2000). Se usan los mismos sorteos en cada tasa, así que las curvas son comparables.
- La tabla muestra, por tasa: el valor esperado del barrido simple, la **media**, los percentiles 5 y 95 (**P5**, **P95**) de la ganancia por solicitante, la parte de carteras que **pierden dinero** y la parte de préstamos que caen en impago (media y P95).
- Marca la mejor tasa **por media** y la mejor tasa **por P5**, la que mejor aguanta un mal año.

La correlación no cambia la pérdida esperada, solo su dispersión. Mismos solicitantes y mismo préstamo (los impagos de la página de arriba), a una tasa de 30%:

| Correlación de impagos | Esperada | Media | Desv. estándar | P5 | P95 | Carteras que pierden | Mejor tasa por media | Mejor tasa por P5 |
|---|---|---|---|---|---|---|---|---|
| 0 | 585 | 585 | 19 | 556 | 617 | 0.0% | 35.0% | 35.0% |
| 0.1 | 585 | 587 | 120 | 351 | 761 | 0.3% | 35.0% | 40.0% |
| 0.3 | 585 | 591 | 213 | 133 | 840 | 1.5% | 35.0% | 45.0% |

- La media se queda en el valor esperado (las pequeñas diferencias son ruido de muestreo) mientras la dispersión crece mucho: a 0.3 el percentil 5 es cerca de una quinta parte de la media y el 1.5% de las carteras pierde dinero, mientras que con impagos independientes ninguna lo hace.
- La cola cambia la elección. A una correlación de 0.3 la mejor tasa por media sigue siendo 35%, pero la tasa que mejor aguanta un mal año pasa a 45%: renuncias a algo de ganancia promedio para estar menos expuesto.
- La correlación es un **supuesto**. Una foto de una cartera no la mide; necesitas el historial de impagos de cohortes a lo largo de los años. Elige algunos valores y mira cómo se mueve la respuesta, como con los demás supuestos.
- El momento en que un préstamo cae en impago dentro de su plazo sigue el mismo patrón mensual que el barrido simple; no está atado al golpe común, lo que es una simplificación. Con un grupo pequeño (`--agents`), también pesa la suerte de cada préstamo.

## Calibra con tu cartera

Los barridos de arriba necesitan números que rara vez conoces: la tasa más alta que aceptan los solicitantes, la probabilidad mediana de impago, y qué tan fuerte toleran las tasas más altas los solicitantes más riesgosos (`--rho`). `calibrate` los estima a partir de **agregados que ya tienes**: para cada tramo de tasa que de verdad ofreciste, cuántos solicitaron, cuántos tomaron el préstamo y cuántos de esos cayeron en impago en 12 meses. Sin datos por préstamo.

```bash
node src/credit-cli.js calibrate examples/credit-portfolio-synthetic.csv
```

El archivo tiene una fila por tramo: `rate` (en %), `applicants`, `booked`, `defaulted` (el encabezado es opcional, con `,` o `;`). El archivo de ejemplo es **sintético**: se generó a partir de números conocidos (rango de aceptación de 12% a 45%, impago mediano de 5%, rho 0.5) con una semilla fija, para mostrar que el método los recupera. No es una cartera real.

Con ese archivo imprime, entre otras cosas:

- El rango de aceptación: 12.2% - 45.1%, con un error estándar de cerca de 0.1 puntos.
- La probabilidad mediana de impago: 4.83% (valor verdadero 5%).
- rho 0.57, con un error estándar de 0.09 (valor verdadero 0.5).
- La aceptación y el impago observados y ajustados en cada tramo, y la deviancia, para ver si el modelo reproduce tus tramos.
- Un comando de `prezzio-credit` listo para correr con los números estimados.

### Qué pueden y qué no pueden decirte los agregados

- **La aceptación por tasa** identifica muy bien el rango de aceptación.
- **El impago por tasa** identifica solo dos cosas: el nivel promedio de impago y cómo sube con la tasa. La mediana, la dispersión del riesgo (`--pd-sigma`) y `rho` **no se pueden separar**: combinaciones distintas reproducen los mismos tramos igual de bien. Por eso `calibrate` toma `--pd-sigma` y `--pd-sensitivity` como **supuestos que tú das** y estima la mediana y rho a partir de ellos. Imprime cuánto se mueven al cambiar los supuestos. Con el archivo de ejemplo (el ajuste se mantiene casi igual de bueno en cada fila):

| pd-sigma | pd-sensitivity | PD mediana | rho |
|---|---|---|---|
| 0.8 | 0 | 3.90% | 1.00 |
| 0.8 | 0.3 | 6.69% | 0.08 |
| 0.5 | 0.15 | 5.87% | 0.91 |
| 1.1 | 0.15 | 3.65% | 0.43 |

- Lee esa tabla antes de fiarte de un solo rho. Los mismos datos dan un rho en cualquier punto entre casi 0 y 1 según supuestos que los datos no pueden comprobar. Para fijarlos necesitas historial por préstamo (impago por puntaje y por tasa a lo largo del tiempo).
- Supone que los solicitantes de cada tramo son **comparables**: tasas asignadas al azar, o la misma población. Si fijas el precio según el riesgo, los solicitantes riesgosos reciben igual las tasas altas, los tramos no son comparables y rho no es confiable.
- Muestra un ajuste, no un pronóstico: dice que el modelo reproduce los tramos que le das, no que prediga los siguientes.

## Qué estás suponiendo y qué verificar

| Supuesto | Verifícalo con |
|---|---|
| Los solicitantes aceptan tasas hasta un rango uniforme (`--rmax`) | La aceptación a las tasas que ya ofreces, por segmento |
| Probabilidad mediana de impago y su dispersión (`--pd`, `--pd-sigma`) | Tu impago observado por cohorte y por tramo de puntaje |
| El riesgo y la tolerancia van juntos (`--rho`) | Si el impago es más alto entre quienes aceptaron tus tasas más altas |
| El impago sube con la tasa (`--pd-sensitivity`) | El impago por tramo de tasa, controlando por puntaje: esta pendiente es la que más mueve el óptimo y una sola foto de la cartera no puede medirla |
| Pérdida en caso de impago (`--lgd`) | Las recuperaciones de los préstamos en impago |
| Parte de los prestatarios que vuelven (`--repeat-prob`) | Las renovaciones de tus últimas cohortes: de quienes terminaron el plazo sin impago, cuántos volvieron a pedir y qué tan pronto |
| Tasa de descuento y pago anticipado (`--discount`, `--prepay`) | El rendimiento que pide tu capital; la parte de cada cohorte que paga todo el saldo antes del vencimiento, por año |
| Los impagos se mueven juntos (`--default-corr`, solo en `losses`) | El historial de impagos de cohortes a lo largo de los años: cuánto oscila la tasa de impago de un año a otro |

## Lo que no hace

- Es **un periodo, un producto**: sin refinanciación, pago anticipado parcial, etapas de mora ni dinámica de cartera. Los impagos simulados añaden un golpe común para un periodo, no una trayectoria en el tiempo.
- Se ajusta a tu cartera solo mediante **agregados por tramo de tasa** (`calibrate`, arriba), que dejan algunos números sin identificar; no hay un ajuste por préstamo.
- Los competidores no reaccionan, y la tasa macro (del banco central) es una entrada mediante `--funding`, no algo que el modelo explique.

Un caso resuelto con números, una prueba de estrés y los límites: [préstamos de vehículos a empresas](credit-b2b-vehicle.md).

Una prueba de estrés resuelta, un riesgo a la vez: [qué riesgo duele más](credit-stress-example.md).

Cómo se relaciona con un modelo de scoring de crédito, y lo que no afirma: [junto a un modelo de scoring](credit-hybrid.md).
