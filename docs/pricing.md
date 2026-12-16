# Precios: barridos, costos y punto de equilibrio

Halla el mejor precio por ingreso y por ganancia, incluye tus costos y mira cuánto varía la respuesta.

## Qué puedes hacer con esto

| Caso | Cómo | Qué te dice |
|---|---|---|
| **¿Subo o bajo el precio?** | `prezzio sweep MIN MAX --wtp … --cost …` | Cómo cambian los compradores, el ingreso y la ganancia, y dónde se aplana la ganancia |
| **¿Vale la pena un descuento?** | `prezzio sweep 40 50 --step 10 --cost 20` (precio normal contra precio con descuento) | Con un costo de $20 y un WTP de $30–$80, pasar de $50 a $40 sube los compradores de 59% a 80%, pero la ganancia baja de $17.67 a $16.03 por cliente potencial |
| **Servicios de ticket alto** | `prezzio sweep 80 320 --step 20 --wtp 100,300 --cost 60` | El ingreso llega a su máximo a $140 pero la ganancia lo hace a $180–$200: el costo empuja el precio hacia arriba |
| **¿Qué funcionalidades incluir?** | `prezzio 49 --features "Feature A,Feature B"` y compara añadiendo funcionalidades | Cuánto sube el PMF con cada funcionalidad que cubres (mira [el efecto de las funcionalidades](market.md#efecto-de-las-funcionalidades)) |
| **Segmentos distintos** | Una corrida por segmento con su propio `--wtp` | Qué segmento tolera un precio más alto (`persona.wtpRange` / `persona.featuresNeeded` en código) |
| **Un producto nuevo para tus clientes actuales** | `--wtp` con lo que ya pagan y las funcionalidades que usan | Si lo comprarían a ese precio |
| **Hablar o enseñar sobre precios** | Muestra el barrido en una reunión o taller | Una conversación con números en pantalla |

## Ingreso, ganancia y precio óptimo

El resultado incluye `expectedRevenue = price × buyers / agents` (por cliente potencial, compre o no). Si das tu costo por unidad (`unitCost` / `--cost`), añade `expectedProfit = (price − cost) × buyers / agents`.

Maximizar el ingreso y maximizar la ganancia dan **precios distintos**: cuanto mayor es el costo, más conviene subir el precio, porque cada venta que pierdes te quita más margen del que ahorras. Con los valores por defecto (WTP $30–$80), el precio que da más ganancia, medido en 200 corridas, es:

| Costo por unidad | Precio óptimo | Rango con ≥98% de la ganancia máxima | Ganancia por cliente potencial |
|---|---|---|---|
| $0 | ~$40 | $34–$44 | ~$32 |
| $10 | ~$44 | $40–$49 | ~$24 |
| $20 | ~$51 | $47–$54 | ~$18 |
| $30 | ~$54 | $53–$56 | ~$12.5 |

Con un costo de $20, vender a $15 pierde $5 por venta aunque compre el 100%: la línea de comandos lo advierte. Estos óptimos dependen del rango de WTP que supongas (para este rango uniforme equivalen a ≈ `(WTP máximo + costo) / 2`), así que úsalos para comparar escenarios, no como un precio garantizado.

## Barrido de precios: `prezzio sweep`

![Barras de ganancia por precio con el máximo de ingreso y el máximo de ganancia marcados](sweep.gif)

En vez de probar los precios uno por uno, recorre un rango, promedia varias corridas por precio y marca el óptimo:

```bash
node src/cli.js sweep 20 100 --step 10 --cost 20 --lang es
```

```
Barrido de precios $20–$100 · 9 precios · 100 repeticiones × 30 clientes simulados · WTP $30–$80 · costo $20.00

  Precio     PMF   Ingreso  Ganancia  Barra: ganancia
     $20  100.0%    $20.00     $0.00                          
     $30  100.0%    $30.00    $10.00  ██████████████          
     $40   80.2%    $32.07    $16.03  ██████████████████████   ◀ máx. ingreso
     $50   58.9%    $29.45    $17.67  ████████████████████████ ◀ máx. ganancia
     $60   39.2%    $23.54    $15.69  █████████████████████   
     $70   19.2%    $13.44     $9.60  █████████████           
     $80    0.0%     $0.00     $0.00                          
     $90    0.0%     $0.00     $0.00                          
    $100    0.0%     $0.00     $0.00                          

Precio que maximiza el ingreso:   $40  ($32.07 por cliente potencial)
Precio que maximiza la ganancia: $50  ($17.67 por cliente potencial)
Zona casi óptima (≥98% del máximo de ganancia): $50–$50
Dispersión a $50 (ganancia por cliente potencial): P10 $14.00 · P50 $18.00 · P90 $21.00
  ↳ varía entre 100 grupos simulados de 30 clientes; no incluye la incertidumbre de tu supuesto de WTP.
(Semilla base 1: el barrido se puede reproducir)
```

- Cada precio se simula con **las mismas semillas** (100 corridas por defecto, `--runs`), así que la curva es suave y comparable, y el resultado es reproducible (`--seed` cambia la semilla base).
- Acepta `--wtp`, `--features`, `--cost` y `--step` (por defecto el rango dividido en 20 pasos; máximo 500 precios).
- Sin `--cost` optimiza el ingreso; con `--cost`, la ganancia (y además muestra el precio que maximiza el ingreso para que veas la diferencia).
- Avisa si el óptimo cae en un **extremo** del rango (ensánchalo) o si **ningún precio** da una ganancia positiva.
- En código: `sweepPrices({ minPrice, maxPrice, step, runs, seed, unitCost, wtpRange, featuresOffered, persona })` devuelve `{ points, best, plateau }`.

## Costos fijos y punto de equilibrio (`--fixed-cost`, `--market-size`)

El costo por unidad te dice el margen por venta; un **costo fijo** (lanzamiento, alquiler, desarrollo) te dice cuántas ventas necesitas para recuperarlo:

- `--fixed-cost N` añade las **unidades de equilibrio** = `ceil(fixedCost / (price − unitCost))`. Si el precio no cubre el costo por unidad, imprime `nunca`.
- `--market-size N` (cuántos clientes potenciales tienes de verdad) convierte la *parte* de compradores en *personas*: **compradores esperados** = `marketSize × parte de compradores` y **ganancia neta esperada** = `compradores esperados × margen − fixedCost`.
- Así puedes responder "¿recuperaré mi inversión?": compradores esperados contra unidades de equilibrio. Con `--runs`, además obtienes la **probabilidad de cubrir el costo fijo** entre los grupos simulados.

```bash
node src/cli.js 49 --cost 20 --fixed-cost 5000 --market-size 1000 --seed 8 --lang es
```

```
Ganancia esperada por cliente potencial: $18.37 (margen por unidad $29.00)
Punto de equilibrio: 173 unidades (margen por unidad $29.00, costo fijo $5,000.00)
Compradores esperados: 633 de 1,000 clientes potenciales
Ganancia neta esperada: $13,366.67 → cubre el costo fijo
(Semilla 8: el resultado se puede reproducir)
```

En un barrido obtienes las mismas columnas para cada precio (`Equilib.` son las unidades de equilibrio y `P(eq.)` la probabilidad de cubrir el costo fijo):

```bash
node src/cli.js sweep 30 80 --step 10 --cost 20 --fixed-cost 5000 --market-size 1000 --lang es
```

```
Barrido de precios $30–$80 · 6 precios · 100 repeticiones × 30 clientes simulados · WTP $30–$80 · costo $20.00

  Precio     PMF   Ingreso  Ganancia  Equilib.    Gan. neta P(eq.)  Barra: ganancia
     $30  100.0%    $30.00    $10.00       500    $5,000.00   100%  ██████████████          
     $40   80.2%    $32.07    $16.03       250   $11,033.33   100%  ██████████████████████   ◀ máx. ingreso
     $50   58.9%    $29.45    $17.67       167   $12,670.00   100%  ████████████████████████ ◀ máx. ganancia
     $60   39.2%    $23.54    $15.69       125   $10,693.33   100%  █████████████████████   
     $70   19.2%    $13.44     $9.60       100    $4,600.00    96%  █████████████           
     $80    0.0%     $0.00     $0.00        84   -$5,000.00     0%                          

Precio que maximiza el ingreso:   $40  ($32.07 por cliente potencial)
Precio que maximiza la ganancia: $50  ($17.67 por cliente potencial)
Zona casi óptima (≥98% del máximo de ganancia): $50–$50
A $50: 589 compradores esperados de 1,000 → ganancia neta $12,670.00 (cubre el costo fijo en el 100% de los grupos simulados).
Dispersión a $50 (ganancia por cliente potencial): P10 $14.00 · P50 $18.00 · P90 $21.00
  ↳ varía entre 100 grupos simulados de 30 clientes; no incluye la incertidumbre de tu supuesto de WTP.
(Semilla base 1: el barrido se puede reproducir)
```

Conviene saber:

- **El costo fijo no cambia el precio que maximiza la ganancia** (desplaza la ganancia de todos los precios en la misma cantidad); cambia si *algún* precio vale la pena, y cuántas ventas necesitas. Lo mismo vale para `--market-size`, que solo escala el resultado.
- Sin `--market-size` la herramienta solo puede imprimir las unidades de equilibrio; no puede saber si tu mercado es suficientemente grande.
- `--market-size` es un número **tuyo**. Un tamaño de mercado optimista es la forma más fácil de engañarte: prueba también uno pesimista.
- En código: `fixedCost` y `marketSize` los aceptan `runAbsSimulation`, `quickValidate`, `runMonteCarlo` y `sweepPrices`; `computeEconomics()` se exporta.

## Dispersión: P10 / P50 / P90 (`--runs`)

Una sola corrida de 30 agentes es ruidosa. Con `--runs N` la herramienta simula N grupos independientes e informa la **media** más la banda **P10 / P50 / P90** (pesimista / mediana / optimista):

```bash
node src/cli.js 49 --runs 200 --cost 20 --seed 1 --lang es
```

```
Precio: $49
Repeticiones: 200 × 30 clientes simulados
Puntaje PMF: 61.5% de media (P10 50.0% · P50 61.7% · P90 73.3%)
Ingreso esperado por cliente potencial: $30.14 de media (P10 $24.50 · P50 $30.22 · P90 $35.93)
Ganancia esperada por cliente potencial: $17.84 de media (P10 $14.50 · P50 $17.88 · P90 $21.27)
  ↳ P10–P90 varía entre grupos simulados de clientes; no incluye la incertidumbre de tu supuesto de WTP.
(Semilla base 1: el resultado se puede reproducir)
```

**Más agentes, resultados más estables.** `--agents N` fija cuántos agentes tiene cada grupo (30 por defecto). Mismo precio, 200 grupos, semilla 1:

| `--agents` | PMF medio | P10 – P90 | Ancho de la banda |
|---|---|---|---|
| 30 | 61.5% | 50.0% – 73.3% | 23.3 pts |
| 100 | 61.9% | 56.0% – 68.0% | 12.0 pts |
| 1000 | 62.0% | 59.7% – 64.0% | 4.3 pts |

La media casi no se mueve; el ruido se reduce aproximadamente con la raíz cuadrada del número de agentes. Solo reduce el ruido de muestreo: no hace más cierto tu supuesto de WTP. Rango aceptado: de 1 a 1,000,000 (código: `numAgents`).

- **Qué significa la banda:** cuánto varía el resultado *entre grupos simulados* de agentes (ruido de muestreo). **No** incluye la incertidumbre de tus supuestos (el rango de WTP): para eso, repite con distintos valores de `--wtp`, como en el ejemplo de la cafetería.
- En `prezzio sweep` la tabla muestra la banda al precio óptimo, y `--format json|csv` incluyen P10/P50/P90 para cada precio.
- En código: `runMonteCarlo({ price, runs, seed, unitCost, ... })` devuelve `{ pmfScore, expectedRevenue, expectedProfit }`, cada uno con `{ mean, p10, p50, p90 }`; cada punto de `sweepPrices` tiene un `range` con las mismas bandas.

## ¿Cuánto tarda en hallarse el precio probándolo? (`prezzio experiment`)

![Tres formas de buscar el precio: la probabilidad de recomendar un precio casi óptimo crece con los visitantes, más rápido con el bandido](experiment.gif)

Todo lo anterior supone que puedes simular el mercado. En la vida real lo descubres **cobrando precios distintos a visitantes reales, uno a uno**, y cada visitante que ve un mal precio es ingreso perdido. `prezzio experiment` simula eso: los mismos visitantes pasan por tres formas de buscar el precio, y mide lo que cuesta cada una y qué tan rápido halla el correcto.

```bash
node src/cli.js experiment 30 80 --wtp 30,80 --seed 1 --visitors 2000 --runs 30 --lang es
```

```
Experimento de precios: 2,000 visitantes ven un precio cada uno, 6 precios candidatos ($30.00–$80.00), 30 experimentos simulados
La verdad (20,000 clientes simulados): mejor precio $40 → $31.99 de ingreso por visitante. A menos del 2% del mejor: $40.
  $30: $30.00 · $40: $31.99 ◀ · $50: $29.81 · $60: $23.77 · $70: $13.97 · $80: $0.00
  Método           Valor/visit.    Del mejor  Pérd./visit.      Cerca del óptimo    Lo halló al final
  thompson               $30.78        96.2%         $1.21                   73%  100%
  epsilon-greedy         $30.16        94.3%         $1.83                   60%  70%
  ab-test                $28.76        89.9%         $3.23                   49%  60%
Probabilidad de recomendar un precio casi óptimo tras N visitantes:
  visitas             25   100   300   750 1,500 2,000
  thompson           20%   50%   63%   87%   97%  100%
  epsilon-greedy     40%   57%   53%   67%   77%   70%
  ab-test            23%   43%   67%   60%   60%   60%
Visitantes necesarios para un 90% de confianza: thompson 1,000 · epsilon-greedy no se alcanza · ab-test no se alcanza
Costo de experimentar: thompson pierde $1.21 por visitante (3.8%) frente a cobrar siempre el mejor precio.
Esto mide cuánto cuesta y cuánto tarda hallar el precio probando, en el mercado que supusiste: el mercado real puede ser más fácil o más difícil.
```

Los tres métodos:
- **thompson**: un bandido. Sigue probando los precios que aún podrían ser los mejores, y cada vez menos los que parecen malos.
- **epsilon-greedy**: cobra el mejor precio hasta el momento, salvo `--epsilon` (10%) de las veces, cuando elige uno al azar.
- **ab-test**: la prueba clásica. El primer `--test-share` (25%) de los visitantes se reparte por igual entre todos los precios; luego todos reciben el ganador.

Cómo leerlo:
- **La verdad**: el ingreso esperado (la ganancia con `--cost`) por visitante de cada precio candidato, medido sobre 20,000 clientes simulados que ningún experimento ve. De aquí salen el mejor precio y los que están a menos del 2% de él.
- **Del mejor / Pérdida por visitante**: lo que el método ganó en promedio por visitante frente a cobrar siempre el mejor precio: el **costo de experimentar**.
- **Lo halló al final**: con qué frecuencia la recomendación final del método es un precio a menos del 2% del mejor.
- **Probabilidad tras N visitantes**: cómo crece esa probabilidad con el número de visitantes, y los visitantes necesarios para llegar al 90%. Si una fila dice `no se alcanza`, los precios están demasiado cerca para distinguirlos con tantos visitantes, o necesitas más.

- Opciones: `--visitors N` (de 10 a 100000, por defecto 2000), `--runs N` (experimentos simulados, por defecto 30), `--strategies a,b`, `--epsilon E`, `--test-share S`, `--step N` para fijar los precios candidatos (por defecto: 6 entre el mínimo y el máximo, como máximo 50), `--cost C` para puntuar por ganancia, `--format json|csv`, y en `--config`: `visitors`, `strategies`, `epsilon`, `testShare`. En código: `runPriceExperiment({ prices, visitors, runs, ... })`.
- Usa el mercado que supones (`--wtp`, `--distribution`, `--segments`...), así que mide **cuánto cuesta y cuánto tarda hallar el precio en ese mercado**, no cómo es el mercado real. Combínalo con `prezzio learn`: cuando tengas resultados reales, aprende de ellos; antes de eso, esto te dice cuántos visitantes necesita una prueba de precio.
- Una prueba de precio también tiene cosas que la simulación deja fuera: clientes que ven dos precios y los comparan, efectos de los días de la semana y el tiempo que tardan en llegar los visitantes.

## Formatos de salida (`--format`)

Después de la mayoría de los comandos, un **consejo** de una línea va a stderr (nunca a stdout ni a los datos): dice qué supuesto verificar con clientes reales (el rango de WTP incorporado, tu propio rango o las respuestas de una encuesta). Define `ABS_NO_TIPS=1`, o pasa `-q` (`--quiet`) en una corrida, para silenciarlo. Las advertencias y los errores nunca se ocultan.

`--format table` (por defecto), `json` o `csv`. En modo `json`/`csv`, stdout contiene solo datos (las notas y advertencias van a stderr), así que puedes encadenarlo: `node src/cli.js sweep 20 100 --cost 20 --format csv > sweep.csv`.
