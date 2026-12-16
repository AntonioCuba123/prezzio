# Calibración: del supuesto a la evidencia

El resultado depende de lo que supongas sobre la disposición a pagar. Así se pone a prueba ese supuesto y se reemplaza por evidencia.

## El dato que más importa: el rango de WTP

El resultado depende sobre todo de **cuánto crees que tus clientes están dispuestos a pagar** (`--wtp MIN,MAX`). Una forma práctica de fijarlo: el precio por debajo del cual nadie dudaría y el precio por encima del cual casi nadie compraría (por ejemplo, a partir de lo que pagan hoy, lo que cobra tu competencia o lo que has oído de tus clientes).

Ejemplo real: una cafetería que vende un menú a $8, con un costo de $3 por menú.

```bash
node src/cli.js sweep 5 15 --step 1 --wtp 5,15 --cost 3 --lang es
```

```
  Precio     PMF   Ingreso  Ganancia  Barra: ganancia
      $7  80.2%     $5.61     $3.21  ██████████████████████   ◀ máx. ingreso
      $8  69.2%     $5.54     $3.46  ███████████████████████ 
      $9  58.9%     $5.30     $3.53  ████████████████████████ ◀ máx. ganancia
     $10  49.9%     $4.99     $3.49  ████████████████████████
(…)
Zona casi óptima (≥98% del máximo de ganancia): $9–$10
```

Cómo leerlo: pasar de $8 a $9 da **~2% más de ganancia** (3.46 → 3.53) pero baja la parte de clientes que compra de 69% a 59%. La ganancia es casi plana entre $8 y $10: **no hay una razón clara para subir el precio**, y perder clientes puede costarte una lealtad que el modelo no mide.

**Comprueba siempre con un análisis de sensibilidad**: repite con un rango de WTP más estrecho y uno más ancho y mira si cambia la conclusión.

| Supuesto de WTP | Precio que maximiza la ganancia |
|---|---|
| $6–$12 (clientes más sensibles al precio) | $7 |
| $5–$15 | $9 |
| $4–$18 (clientes que pagan más) | $11 |

Si el óptimo se mueve tanto, **no decidas con el simulador**: úsalo para elegir 2 o 3 precios y pruébalos con clientes reales (una semana a cada precio, o una oferta limitada).

## Cuadrícula de sensibilidad: qué precio sobrevive a un supuesto equivocado (`--wtp-grid`)

La tabla de arriba repite el barrido a mano. `--wtp-grid` lo hace en un solo comando: el mismo barrido de precios (misma semilla, así que los escenarios son comparables) con varios rangos de WTP, más el precio que **aguanta si te equivocas**:

```bash
node src/cli.js sweep 4 18 --step 1 --cost 3 --wtp-grid "6,12;5,15;4,18" --lang es
```

```
Sensibilidad del precio $4–$18 · 15 precios · 100 repeticiones × 30 clientes simulados · 3 escenarios de WTP · costo $3.00

  Precio   WTP $6–$12  WTP $5–$15  WTP $4–$18      Peor Máx. arrep.
      $6        $3.00       $2.71       $2.58     $2.58       $1.41
      $7        $3.33       $3.21       $3.13     $3.13       $0.86
      $8        $3.28       $3.46       $3.52     $3.28       $0.47  ◀ mejor peor caso
      $9        $2.99       $3.53       $3.79     $2.99       $0.33  ◀ menor arrepentimiento
     $10        $2.24       $3.49       $3.94     $2.24       $1.08
     $11        $1.29       $3.14       $3.99     $1.29       $2.04
     $12        $0.00       $2.63       $3.81     $0.00       $3.33
(…)

Mejor precio por ganancia en cada escenario (por cliente potencial):
  WTP $6–$12  $7  ($3.33) · casi óptimo $7–$8
  WTP $5–$15  $9  ($3.53) · casi óptimo $9–$10
  WTP $4–$18  $11  ($3.99) · casi óptimo $10–$11

Precio que aguanta si tu supuesto de WTP está equivocado:
  Mejor peor caso:       $8 (la ganancia es al menos $3.28 en todos los escenarios)
  Menor arrepentimiento: $9 (nunca más de $0.33 por debajo del mejor precio de cualquier escenario)
El mejor precio va de $7 a $11 según el rango de WTP: el supuesto importa, compruébalo con clientes reales.
```

- **Mejor en cada escenario**: el precio que maximiza la ganancia para cada rango de WTP (aquí de $7 a $11).
- **Mejor peor caso** (maximin): el precio cuyo resultado *más bajo* entre los escenarios es el más alto.
- **Menor arrepentimiento** (minimax del arrepentimiento): el precio que nunca queda lejos del mejor precio de ningún escenario. En el ejemplo, $9 nunca queda más de $0.33 de ganancia por cliente por debajo del mejor precio de cualquier rango, mientras que $8 protege el piso (al menos $3.28 en todas partes). Los dos criterios pueden discrepar: elige el que corresponda a cuánto te duele un mal resultado.
- Si los mejores precios casi no se mueven, tu rango de WTP importa poco; si se mueven mucho (como aquí), usa el simulador para elegir 2 o 3 candidatos y pruébalos con clientes reales.
- Hasta 20 rangos, como `"MIN,MAX;MIN,MAX;..."`. En un archivo `--config`: `"wtpGrid": [[6, 12], [5, 15], [4, 18]]`. `--format json|csv` dan cada número. Reemplaza a `--wtp`, a los segmentos y a `--wtp-file` (los escenarios son el supuesto).
- En código: `sensitivitySweep({ minPrice, maxPrice, step, unitCost, scenarios: [{ wtpRange: [6, 12] }, ...] })` devuelve `scenarios`, una `table` de precio por escenario y `robust: { maximin, minRegret }`. Un escenario puede sobrescribir cualquier opción (`wtpRange`, `tolerance`, `wtpDistribution`...) salvo la rejilla de precios, las corridas, la semilla y los agentes.

## Calibra con tus datos reales (`--wtp-file`)

Si preguntaste a tus clientes "¿cuál es lo máximo que pagarías por esto?", usa las respuestas en lugar de un rango supuesto. Basta un archivo CSV con un número por línea (o una columna):

```bash
node src/cli.js sweep 5 15 --step 1 --wtp-file examples/wtp-survey.csv --cost 3 --lang es
```

```
Datos de WTP: examples/wtp-survey.csv · columna "wtp" · n=40 · mediana $7.50 · percentil 10–90 $5.50–$11.55
  Precio     PMF   Ingreso  Ganancia
      $6   85.4%     $5.12     $2.56   ◀ máx. ingreso
      $7   72.2%     $5.06     $2.89   ◀ máx. ganancia
      $8   47.6%     $3.81     $2.38
(…)
```

- `--wtp-col NOMBRE|N` elige la columna si el CSV tiene varias (por defecto usa la que se llama `wtp`).
- `--smooth` suaviza la distribución para una muestra pequeña (con 5 respuestas la curva queda muy escalonada).
- No se puede combinar con `--wtp`: o datos observados, o un rango supuesto.
- Con menos de 20 respuestas la línea de comandos avisa que la curva es burda; con menos de 5, se niega.
- **`examples/wtp-survey.csv` es sintético** (40 respuestas inventadas); reemplázalo por tus datos.
- Ojo: lo que la gente *dice* que pagaría suele superar lo que de verdad paga. Úsalo para comparar precios entre sí, no como un pronóstico de ventas.

## Importa una encuesta de precios: Gabor-Granger y Van Westendorp (`prezzio survey`, `--survey`)

Si hiciste una encuesta de precios, no necesitas convertirla a mano en respuestas de WTP. Se entienden dos formatos clásicos (fila de encabezado obligatoria; `examples/gabor-granger.csv` y `examples/van-westendorp.csv` son muestras sintéticas):

- **Gabor-Granger**: cada persona dijo sí o no a varios precios. Una fila por persona con una columna por precio (`id,20,30,40,...`, celdas `1/0` o `sí/no`), o una fila por respuesta (`respondent,price,answer`). Su WTP es el precio más alto que aceptó.
- **Van Westendorp**: cada persona dio cuatro precios: demasiado barato, barato, caro, demasiado caro (columnas halladas por nombre). Las personas cuyas respuestas no siguen ese orden se excluyen y se cuentan.

**1. Lee la encuesta por sí sola** (`prezzio survey <tipo> <archivo>`; se aceptan `gg` y `vw` como nombres cortos):

```bash
node src/cli.js survey van-westendorp examples/van-westendorp.csv --lang es
```

```
Encuesta Van Westendorp · 60 encuestados

  Punto de baratura marginal (PMC):   $20.60     por debajo de esto muchos dudan de la calidad
  Precio óptimo (OPP):                $33.00     es el precio que menos gente rechaza
  Precio de indiferencia (IPP):       $33.25     tantos lo ven barato como caro
  Punto de carestía marginal (PME):   $51.25     por encima de esto es demasiado caro para la mayoría

Rango de precios aceptables: $20.60–$51.25
Aquí es donde la gente objeta menos, no lo que maximiza la ganancia: para ver ingreso y ganancia, simúlalo:
  prezzio sweep MÍN MÁX --wtp-file ARCHIVO --survey van-westendorp --cost N
```

```bash
node src/cli.js survey gabor-granger examples/gabor-granger.csv --cost 10 --lang es
```

```
Encuesta Gabor-Granger · 60 encuestados · 7 niveles de precio · costo $10.00

  Precio  Compraría   Ingreso  Ganancia
  $20.00    100.0%    $20.00    $10.00
  $30.00     90.0%    $27.00    $18.00   ◀ máx. ganancia
  $40.00     50.0%    $20.00    $15.00
  $50.00     36.7%    $18.33    $14.67
  $60.00     20.0%    $12.00    $10.00
  $70.00      6.7%     $4.67     $4.00
  $80.00      1.7%     $1.33     $1.17

Mejor precio probado por ganancia: $30.00. Solo se conocen los precios probados; para probar precios intermedios: prezzio sweep MÍN MÁX --wtp-file ARCHIVO --survey gabor-granger
```

**2. Simula a partir de ella**: añade `--survey TIPO` a `--wtp-file` y cada comando funciona con la encuesta como mercado (precio, `sweep`, `--runs`, `check`, `--fixed-cost`...). El simulador responde entonces también lo que la encuesta no puede: precios por los que no preguntaste, la ganancia con tu costo, el punto de equilibrio.

```bash
node src/cli.js sweep 20 70 --step 10 --wtp-file examples/van-westendorp.csv --survey van-westendorp --cost 10 --lang es
```

```
Barrido de precios $20–$70 · 6 precios · 100 repeticiones × 30 clientes simulados · WTP observado · costo $10.00
Datos de WTP: examples/van-westendorp.csv · encuesta Van Westendorp · n=60 · mediana $47.50 · percentil 10–90 $35.00–$80.00

  Precio     PMF   Ingreso  Ganancia  Barra: ganancia
     $20  100.0%    $20.00    $10.00  ██████████              
     $30   98.4%    $29.51    $19.67  ████████████████████    
     $40   77.3%    $30.92    $23.19  ████████████████████████ ◀ máx. ingreso, máx. ganancia
     $50   48.3%    $24.13    $19.31  ████████████████████    
     $60   37.6%    $22.56    $18.80  ███████████████████     
     $70   21.5%    $15.05    $12.90  █████████████           

Precio que maximiza el ingreso:   $40  ($30.92 por cliente potencial)
Precio que maximiza la ganancia: $40  ($23.19 por cliente potencial)
(…)
```

- En Gabor-Granger, la demanda simulada a cada precio probado **es igual a la parte que dijo sí** (está probado): la encuesta se reproduce exactamente donde la mediste, y se interpola entre medio.
- En Van Westendorp, el WTP de una persona se toma como el punto medio entre sus respuestas "caro" y "demasiado caro": por debajo compra, por encima duda y luego se va. Es un supuesto, no una medición; los cuatro puntos clásicos se informan tal cual.
- Van Westendorp te dice dónde la gente deja de objetar, no qué precio gana más: el barrido simulado añade el costo y el ingreso, y los dos suelen no coincidir.
- Las dos encuestas miden lo que la gente *dice*. Después de una corrida real, `prezzio check` te dice si las respuestas coincidieron con lo que hicieron.
- En código: `parseGaborGranger(text)` y `parseVanWestendorp(text)` (en `src/data.js`) devuelven `values` (respuestas de WTP para `wtpSamples`), `n`, `skipped`, `inconsistent` y la tabla de demanda o los puntos de precio. `--config` acepta `"survey"`.

## Contrástalo con la realidad: ¿la simulación coincide con lo que pasó? (`prezzio check`)

![Una conversión real de 15.5% frente al 58-66% simulado, y el WTP que la explicaría](check.gif)

Cuando ya corriste una oferta, cuéntale al simulador qué pasó de verdad: cuántas de las personas que **vieron el precio** compraron. Simula muchos grupos de ese mismo tamaño con tu supuesto de WTP y ubica tu resultado real entre ellos.

```bash
node src/cli.js check 49 --buyers 31 --total 200 --lang es
```

```
Verificación a $49: compraron 31 de 200 (15.5%, intervalo al 95% de 11.1% a 21.2%)
Simulado: 61.8% en promedio; 200 grupos de 200 personas van de 58.0% a 66.5% (P10–P90) · WTP $30–$80

✘ No coincide: tu conversión real está por debajo de casi todos los grupos simulados (percentil 0, p < 0.01).
  Para reproducirla, lo que pagan tus clientes tendría que ser cerca de 0.68× tu supuesto (plausible de 0.66 a 0.71×).
  Por ejemplo --wtp 20.39,54.37 en lugar de 30,80.
  También puede ser la audiencia (no todos eran clientes reales), la confianza, el momento o las funcionalidades.

Qué verificar con personas reales: el rango de WTP (cuánto pagarían) y quién vio realmente la oferta.
```

Si el resultado real encaja, obtienes luz verde (no prueba el modelo, solo que tu supuesto no contradice lo que viste):

```
Verificación a $49: compraron 120 de 200 (60.0%, intervalo al 95% de 53.1% a 66.5%)
Simulado: 61.8% en promedio; 200 grupos de 200 personas van de 58.0% a 66.5% (P10–P90) · WTP $30–$80

✔ Coherente: tu conversión real cae dentro de lo que produce la simulación (percentil 28).
  Esto no prueba que el modelo acierte, solo que tu supuesto de WTP no contradice lo que viste.
```

- **Veredicto**: *coherente* (p ≥ 0.10), *en el límite* (p < 0.10) o *no coincide* (p < 0.01), según dónde queda la conversión real entre los grupos simulados (de dos colas). Los grupos simulados tienen el mismo tamaño que `--total`, así que una muestra pequeña se juzga con el ruido que le corresponde.
- **Calibración**: cuánto más alto o más bajo tendría que ser el WTP para reproducir la conversión real (un multiplicador de tu supuesto, con un intervalo al 95% a partir de la muestra real, y el rango `--wtp` equivalente). Funciona con `--wtp`, `--distribution`, segmentos (`--config`) y datos de encuesta (`--wtp-file`, reescalados).
- Con una conversión real de 0% o 100% ningún WTP único la reproduce; la salida dice que es un piso o un techo en lugar de inventar un número.
- Usa como `--total` a las personas que de verdad vieron la oferta. El simulador solo cuenta "puede pagarlo y obtiene las funcionalidades"; la conversión real además pierde gente por la calidad del tráfico, la confianza y el momento, así que un desajuste es una razón para mirar, no una prueba de que el WTP esté mal.
- En código: `checkObserved({ price, buyers, total, wtpRange, ... })` devuelve `observed`, `simulated`, `percentile`, `pValue`, `verdict`, `direction` y `calibration`. `--format json|csv` dan cada número.

## Aprende de resultados reales (`prezzio learn`)

![El supuesto inicial sobre la escala de WTP es ancho; dos resultados reales lo reducen a un intervalo pequeño](learn.gif)

`prezzio check` te dice si la simulación coincide con una conversión real. `prezzio learn` da un paso más: usa **uno o varios** resultados reales para corregir tu supuesto de WTP, dice qué tan seguro está y predice los demás precios.

La incógnita es un solo número: un **multiplicador sobre cada disposición a pagar** (×1 es tu supuesto tal como lo escribiste, ×1.4 significa que los clientes lo valoran un 40% más). Tu supuesto es el punto de partida (el *a priori*): una curva normal sobre el logaritmo de ese multiplicador, centrada en ×1, con `--prior-sd` como ancho (por defecto 0.5, de cerca de ×0.4 a ×2.7 con un 95% de probabilidad). Cada resultado real, `PRECIO:COMPRADORES/TOTAL`, lo actualiza mediante la verosimilitud binomial de la tasa de compra simulada a ese precio.

```bash
node src/cli.js learn 30 100 --step 10 --wtp 30,80 --cost 10 --seed 1 \
  --observed "49:184/200,69:116/200" --lang es
```

(Resultados ilustrativos, generados a partir de un mercado cuyo WTP es en realidad 1.4 veces el rango supuesto.)

```
Aprendiendo la escala de WTP con 2 observaciones: $49: 184/200 · $69: 116/200
A priori:     WTP ×1.00 (rango al 95% de ×0.38–×2.66; --prior-sd 0.5)
A posteriori: WTP ×1.39 (intervalo creíble al 95% de ×1.33–×1.45)
  tu rango de WTP $30–$80 pasa a ser cerca de $41.64–$111.04 (95%: $39.78–$106.08 a $43.62–$116.32)
Ajuste (lo que dice el modelo, ya aprendido, de cada resultado real):
  $49: observado 92.0% · modelo 89.9% (95% 84.5%–94.5%)  ✔ coherente
  $69: observado 58.0% · modelo 61.0% (95% 52.5%–69.0%)  ✔ coherente
Predicción (ganancia por cliente potencial, intervalo creíble al 95%):
    Precio  Compran  interv. 95%     Ganancia  interv. 95%            P(mejor)
    $30.00   100.0%  100–100%          $20.00  $20.00 – $20.00           0%
    $40.00   100.0%  100–100%          $29.99  $29.92 – $30.00           0%
    $50.00    88.5%  85–92%            $35.42  $34.03 – $36.61           0%
    $60.00    74.3%  70–78%            $37.13  $35.12 – $39.07         100% ◀
    $70.00    59.5%  55–64%            $35.69  $32.94 – $38.60           0%
    $80.00    45.2%  40–51%            $31.65  $28.03 – $35.45           0%
    $90.00    31.0%  25–37%            $24.83  $19.80 – $29.74           0%
   $100.00    16.4%  9–23%             $14.80  $8.49 – $20.78            0%
Mejor precio probado según la ganancia esperada: $60.00 (es el mejor en el 100% de la distribución a posteriori). Solo se conocen los precios probados.
Esto aprende un solo número (qué tan lejos está el WTP de tu supuesto) y deja el resto de tu mercado como lo escribiste.
```

Cómo leerlo:
- **A posteriori**: el multiplicador aprendido con su intervalo creíble al 95%, y lo que eso hace con tu rango `--wtp`. Más personas y más precios lo estrechan; con un puñado de personas se queda cerca de tu supuesto inicial.
- **Ajuste**: para cada resultado real, lo que dice el modelo después de aprender. `✘ no encaja` significa que **la forma** de tu distribución de WTP supuesta contradice los datos a ese precio: un multiplicador no lo arregla, así que revisa `--wtp` / `--distribution`. Un solo precio no puede poner a prueba la forma; añade resultados a otros precios.
- **Predicción** (con `MIN MAX`): parte de compradores e ingreso (ganancia con `--cost`) por precio con intervalos creíbles, y la probabilidad de que cada precio sea el mejor. Solo se conocen los precios probados.
- Si los datos empujan el multiplicador al borde de lo explorado (×0.1 a ×10), avisa que tu supuesto está lejos de lo que pasó.

Con un solo precio obtienes el multiplicador pero no una prueba de la forma:

```
Aprendiendo la escala de WTP con 1 observación: $49: 31/200
A priori:     WTP ×1.00 (rango al 95% de ×0.38–×2.66; --prior-sd 0.5)
A posteriori: WTP ×0.68 (intervalo creíble al 95% de ×0.66–×0.70)
  tu rango de WTP $30–$80 pasa a ser cerca de $20.34–$54.24 (95%: $19.74–$52.64 a $21.09–$56.24)
```

- También `--format json|csv`, `--agents N` (clientes simulados por evaluación, de 500 a 100000, por defecto 8000), y en `--config`: `"observed": [{"price": 49, "buyers": 184, "total": 200}]` y `"priorSd": 0.5`. En código: `learnWtpScale({ observations, priorSd, predictPrices, ... })`.
- Aprende **un solo número** y deja el resto de tu mercado (funcionalidades, segmentos, costo de cambio) como lo escribiste. El supuesto inicial es tu incertidumbre sobre el supuesto, no un hecho: estréchalo solo si tienes una razón.

## Una pasada completa: verificar, aprender y luego barrer con segmentos

Usa este orden cuando tengas un resultado real y quieras que la simulación diga menos cosas equivocadas. Los números del hotel de abajo son una **demostración**: cada proporción, rango, costo y resultado es inventado, así que reemplázalos por los tuyos.

1. **Verifica una conversión real** contra tu supuesto de WTP. Da siempre `--wtp`: sin él se usa el rango por defecto (30 a 80), y la comparación no significa nada para una habitación de $188.

   ```bash
   prezzio check 188 --buyers 73 --total 100 --wtp 120,300 --seed 1
   ```

   Si informa un desajuste, el WTP es el primer sospechoso (la audiencia, la confianza y el momento son los otros). Un solo precio no te dice la forma de la demanda.

2. **Aprende de resultados a varios precios** cuando los tengas, para que la escala de WTP se corrija con más de un punto:

   ```bash
   prezzio learn 120 300 --wtp 120,300 --observed "188:73/100,230:52/100" --cost 100
   ```

3. **Barre con segmentos.** Los segmentos no son una opción de la línea de comandos: viven en un archivo JSON que se lee con `--config` (las banderas lo sobrescriben). `examples/hotel.json` tiene tres segmentos con proporciones y rangos inventados:

   ```bash
   prezzio sweep 120 300 --config examples/hotel.json --seed 1
   ```

4. **Pondera las funcionalidades** solo si sabes cuáles valoran los huéspedes: `--features "WiFi,Breakfast,Pool" --feature-weights "WiFi=3,Breakfast=2,Pool=1.5"`. Cambian quién cuenta como comprador, no el WTP.

Contrasta el resultado con reservas reales antes de fiarte de cualquier parte: la simulación compara escenarios, no predice la ocupación.

## Anclas desde precios de góndola (`tools/anchors`)

Los precios de góndola observados (digamos, una exportación de un rastreador de precios) pueden anclar dos de tus supuestos. `tools/anchors/anchors.js` lee un archivo JSON o CSV sin conexión (sin red, sin dependencias), conserva los productos comparables, los normaliza a un precio por 100 g, por 100 ml o por unidad, y escribe un archivo para `prezzio --config`:

```bash
node tools/anchors/anchors.js prices.json --unit g --use incumbent --match "leche evaporada" --exclude coco \
  --currency PEN --max-age-days 60 --out anchor.json
node src/cli.js 1.2 --config anchor.json --switching-cost 0.2 --incumbent-share 0.7
```

- Columnas usadas: `name`, `price` (y opcionalmente `list_price`, `store`, `currency`, `category`, `line`, `product_id`, `queried_at`). Los tamaños se leen del nombre ("410g", "1 L", "6 x 200 ml"); un pack sin un multiplicador legible ("Sixpack 410 g") se descarta por ambiguo en lugar de leerse como una unidad.
- Solo cuenta la última captura de cada producto en cada tienda. Informa cuántas filas se leyeron, coincidieron, se descartaron y se usaron, y avisa por debajo de 20 productos.
- `--use incumbent` escribe `incumbentPrice` (la mediana). `--use wtp-grid` escribe escenarios `wtpGrid` (P10–P90, P25–P75, P50–P90) para `prezzio sweep --wtp-grid`.
- **Elige uno, no los dos.** `incumbentPrice` resta lo que el cliente paga hoy a tu precio, así que solo encaja cuando tu WTP significa "lo que pagarían por encima de lo que pagan ahora"; un `wtp-grid` de precios de góndola los trata como precios absolutos de tu producto. Usar los dos cuenta la alternativa dos veces.
- **Lo que no es.** Los precios de góndola son lo que cobran los vendedores donde los productos se venden, no lo que los compradores están dispuestos a pagar, y no hay cantidades: anclan tus supuestos, no calibran el modelo (eso exige tu propio embudo, con `prezzio check`). Solo encajan con productos comparables a los que filtras.
