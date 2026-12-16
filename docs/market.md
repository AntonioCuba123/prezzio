# El mercado: segmentos, competencia y funcionalidades

Haz el mercado menos simple: disposición a pagar sesgada, segmentos, un competidor al que debes ganarle, temporadas y funcionalidades que importan más o menos.

## Mercados realistas: lognormal y segmentos (`--distribution`, `--config`)

![Distribuciones de WTP uniforme, lognormal y por segmentos](markets.gif)

Un WTP uniforme dice que todos los precios del rango son igual de comunes. Los mercados reales son más irregulares: la mayoría de los clientes paga cerca de un precio típico y unos pocos pagan mucho más. Dos opciones hacen que el mercado simulado se parezca más al tuyo:

- **`--distribution lognormal`**: WTP con sesgo a la derecha. `--wtp MIN,MAX` se lee entonces como los **percentiles 5 y 95** (así el 90% de los clientes cae dentro del rango y unos pocos quedan muy por encima). Exige `MIN > 0`.
- **Segmentos** (`--distribution segmented`, definidos en un archivo JSON de `--config`): grupos con su propio tamaño y rango de WTP, por ejemplo *sensibles al precio*, *estándar* y *premium*. Cada segmento puede fijar además su propio `toleranceMultiplier`, `featuresNeeded` y `distribution`. Las proporciones se normalizan, así que no tienen que sumar 1.

`examples/market.json` (números inventados; reemplázalos por lo que sepas):

```json
{
  "_comment": "Mercado de ejemplo con tres segmentos de clientes. Los números son inventados: cámbialos por lo que sabes de tus clientes.",
  "cost": 20,
  "fixedCost": 5000,
  "marketSize": 1000,
  "sweep": { "min": 20, "max": 100, "step": 10 },
  "segments": [
    { "name": "price-sensitive", "share": 0.5,  "wtpRange": [10, 35] },
    { "name": "standard",        "share": 0.35, "wtpRange": [30, 70] },
    { "name": "premium",         "share": 0.15, "wtpRange": [60, 150], "toleranceMultiplier": 1.5 }
  ]
}
```

```bash
node src/cli.js 49 --config examples/market.json --seed 1 --lang es
```

```
Precio: $49
WTP simulado (cuánto pagarían): por segmentos (3 segmentos)
Puntaje PMF (quién compra): 30%
Compran: 9 de 30 clientes simulados (quizá: 10, no compran: 11)
Puntaje de calidad: 63.51%
Por segmento:
  price-sensitive       50% del mercado · compra el 0.0%
  standard              35% del mercado · compra el 36.4%
  premium               15% del mercado · compra el 100.0%
Ingreso esperado por cliente potencial: $14.70
Ganancia esperada por cliente potencial: $8.70 (margen por unidad $29.00)
Punto de equilibrio: 173 unidades (margen por unidad $29.00, costo fijo $5,000.00)
```

- **`--config ARCHIVO.json`** acepta las mismas opciones que las banderas (`price`, `tolerance`, `sweep: {min, max, step}`, `features`, `wtp`, `cost`, `fixedCost`, `marketSize`, `seed`, `runs`, `format`, `distribution`, ...). **Las banderas mandan sobre el archivo**, y las claves que empiezan con `_` se ignoran (úsalas para notas). Las claves desconocidas se rechazan para que los errores de tipeo no pasen en silencio.
- Los modos de un precio y de barrido imprimen un **desglose por segmento**, que suele ser la verdadera revelación: aquí el segmento premium sigue comprando a cualquier precio mientras el sensible al precio nunca compra, así que la curva de demanda tiene una meseta en lugar de caer suavemente.
- En código: `wtpDistribution: 'lognormal' | 'segmented'` y `segments: [...]` funcionan en `runAbsSimulation`, `quickValidate`, `runMonteCarlo` y `sweepPrices`; los resultados incluyen `segmentBreakdown`, y los puntos del barrido incluyen `segments`.
- Lo predeterminado sigue siendo `uniform`, así que los resultados existentes no cambian. Estas distribuciones siguen siendo **supuestos tuyos**: el análisis de sensibilidad también se aplica aquí.

## La competencia como costo de cambio (`--switching-cost`)

Pocos clientes parten de cero: muchos ya usan una alternativa (un competidor, una hoja de cálculo, un viejo hábito). Para pasarse a ti pagan tu precio **más** el costo de cambiar (tiempo, migración, reentrenamiento), y dejan de pagar la alternativa. Tres opciones lo describen:

- `--switching-cost N`: lo que le cuesta a un cliente pasarse al tuyo (en las mismas unidades que el precio).
- `--incumbent-share S`: la fracción (de 0 a 1) que hoy usa una alternativa; el resto decide solo por el precio. Por defecto vale 1 en cuanto defines `--switching-cost`.
- `--incumbent-price N`: lo que dejan de pagar por la alternativa; baja el precio que enfrentan (un precio por debajo de ese incluso puede atraerlos).

Sin ellas:

```bash
node src/cli.js 49 --seed 1 --agents 1000 --lang es
```

```
Precio: $49
Puntaje PMF (quién compra): 62.2%
Compran: 622 de 1000 clientes simulados (quizá: 353, no compran: 25)
```

Con el 60% de los clientes en una alternativa y un costo de $20 para cambiarse:

```bash
node src/cli.js 49 --seed 1 --agents 1000 --switching-cost 20 --incumbent-share 0.6 --lang es
```

```
Precio: $49
Puntaje PMF (quién compra): 37.3%
Compran: 373 de 1000 clientes simulados (quizá: 441, no compran: 186)
Puntaje de calidad: 77.46%
Alternativa: el 60% de los clientes usa una hoy; cambiarse cuesta $20.00 → enfrentan un precio efectivo de $69.00 (el resto enfrenta $49.00)
  Usan una alternativa: compra el 22.6% · los demás: compra el 61.5%
Ingreso esperado por cliente potencial: $18.28
```

Quienes usan una alternativa enfrentan un precio efectivo de $69, así que solo compra el 22.6% de ellos, contra el 61.5% de los demás. En un barrido, el mejor precio baja de $48 a $42 y la ganancia por cliente potencial de $21.1 a $14.0 (`prezzio sweep 20 80 --step 2 --cost 15 --agents 100` con y sin las banderas).

- Funciona en todos los comandos (precio, `--runs`, `sweep`, `--wtp-grid`, `check`) y en `--config` (`switchingCost`, `incumbentShare`, `incumbentPrice`). El resultado trae un `incumbentBreakdown` con los dos grupos.
- Los sorteos de WTP son los mismos con o sin estas opciones, y para una semilla dada las mismas personas están en una alternativa a cualquier costo, así que comparar costos es limpio.
- Un escenario de `sensitivitySweep` puede sobrescribirlas, lo que responde "¿y si cambiarse es más fácil de lo que creo?".
- En código: `runAbsSimulation({ price, switchingCost, incumbentShare, incumbentPrice, ... })`.
- Por sí sola es un **costo de moverse**: el precio de la alternativa se queda quieto cobres lo que cobres. Para que reaccione, mira la sección siguiente. No modela las funcionalidades de la alternativa ni a los clientes que comparan varias opciones. Si puedes medir cuántos clientes dejan una alternativa a un precio dado, `prezzio check` te dice si el modelo coincide.

### Un rival que reacciona (`--rival-reaction`, `--current-price`)

El precio de la alternativa (`--incumbent-price`) puede moverse con el tuyo, según una regla que tú declaras. Tú te mueves primero y el rival responde una vez; el barrido pregunta entonces "¿qué precio es mejor si responden así?". La respuesta depende de la regla más que de cualquier otra cosa, así que el resultado principal es el precio que aguanta con varias reglas.

- `--current-price N`: tu precio de hoy, desde el que el rival mide tu cambio. Darlo activa la reacción con la regla por defecto, `cuts`.
- `--rival-reaction REGLA`: `ignore` (el rival mantiene su precio), `cuts` o `cuts:K` (sigue K veces tus bajas e ignora tus subidas; K vale 1 por defecto), `follow:K` (sigue K veces cualquier cambio, hacia arriba o hacia abajo), `match` (`follow:1`). Varias reglas separadas por `;` corren la cuadrícula de robustez en `prezzio sweep`.
- `--rival-floor N`: el rival nunca baja de este precio (su costo). Por defecto 0.
- Las tres necesitan `--incumbent-price`, el precio de hoy del rival. En `--config`: `rivalReaction`, `currentPrice`, `rivalFloor`.

`examples/software-rival.json` es un SaaS inventado que cobra $29 frente a un rival de $19 usado por el 70% de los prospectos, con abandono, así que la cuadrícula compara la ganancia de vida por cliente potencial:

```bash
prezzio --config examples/software-rival.json --lang es
```

```
Mejor precio por ganancia en toda la vida del cliente en cada escenario (por cliente potencial):
  ignore      $34  ($193.57) · casi óptimo $34–$39
  cuts        $34  ($193.57) · casi óptimo $34–$39
  follow:0.5  $49  ($224.63) · casi óptimo $44–$49
  match       $59  ($341.24)

Precio que aguanta reaccione como reaccione el rival:
  Mejor peor caso:       $34 (la ganancia en toda la vida del cliente es al menos $193.57 en todos los escenarios)
  Menor arrepentimiento: $49 (nunca más de $46.44 por debajo del mejor precio de cualquier escenario)
```

Cómo leerlo:

- Con `cuts` el mejor precio es el mismo que con `ignore`, pero bajar cuesta más: a $24 el rival baja a $14 y la ganancia de vida es de $133.52 en lugar de $144.01.
- Con `follow` o `match`, subir parece gratis, porque la distancia entre tú y el rival nunca cambia, y el mejor precio corre hasta el tope del rango. Los rivales reales rara vez siguen cada subida; toma `match` como un techo, no como un pronóstico. Un barrido con una sola regla `follow` o `match` avisa cuando ocurre esto.
- Con una sola regla (`--rival-reaction cuts`), el barrido imprime el precio del rival a cada precio tuyo en una columna `Rival` (`rivalPrice` en JSON, `rival_price` en CSV).
- Solo los clientes que usan al rival ven que su precio se mueve; el resto decide solo con tu precio. El rival responde de inmediato (sin retraso en meses), y tus clientes no vuelven a él cuando baja. No hay rondas hasta un equilibrio: eso exigiría la demanda y los costos propios del rival.
- En código: `runAbsSimulation({ price, incumbentPrice, currentPrice, rivalReaction: 'cuts', ... })`; la cuadrícula es `sensitivitySweep` con un escenario por regla y `metric: 'lifetime'` cuando hay abandono.

## Temporadas (`"seasons"` en `--config`)

Una temporada cambia el mejor precio solo si cambia **quién compra o cuánto pagaría**, o **cuánto puedes vender**. Más clientes por sí solos no lo mueven: la parte que compra a cada precio se mantiene, así que el mejor precio también. Declara las temporadas en el archivo de `--config` (una lista no cabe en una bandera) y corre un barrido:

```bash
prezzio --config examples/hotel-seasons.json --lang es
```

```
Barrido de precios por temporada $120–$400 · 29 precios · 200 repeticiones × 30 clientes simulados · WTP por segmentos (3 segmentos) · costo $100.00
3 temporadas · 12 meses

  Temporada Meses Demanda    Precio  Compra  gan. / cliente
  high          3    x1.6      $200   75.4%          $75.42
  mid           5      x1      $160   67.9%          $40.75
  low           4    x0.5      $150   39.1%          $19.57

Mejor precio único para todo el año: $190  (ganancia $555.93 en el año, por cliente potencial de un mes de demanda 1)
Cobrando el mejor precio en cada temporada: $604.88 en el año, por cliente potencial de un mes de demanda 1 (+8.8%)
```

Cada temporada recibe:

- `months` (obligatorio): cuánto dura; pondera la temporada en el año.
- `demand` (por defecto 1): multiplica los clientes potenciales de un mes.
- `wtpScale` (por defecto 1): multiplica lo que pagaría cada cliente (se conserva la forma de tu supuesto de WTP).
- `segmentShares`: una mezcla distinta, por nombre de segmento, por ejemplo `{ "premium": 0.4 }`.
- `cost`: el costo por unidad de esa temporada (insumos, flete). Dalo en todas las temporadas o fija un `cost` base.
- `supply`: lo que puedes vender en un mes de esa temporada (una cosecha, habitaciones, asientos). Exige `marketSize`: los compradores por encima de la oferta no se atienden, y el precio se busca con el tope activo.
- `incumbentPrice`: lo que cuesta la alternativa esa temporada (el precio mayorista del mes, la tarifa de temporada alta de un rival). Reemplaza a `incumbentPrice` para esa temporada; mira [la competencia](#la-competencia-como-costo-de-cambio---switching-cost).

### Cosechas y oferta que se agota

En la agricultura la temporada viene de la oferta: la cosecha fija cuánto tienes. Sin el tope, una temporada escasa recibe un precio demasiado bajo y cuenta con vender lo que no tienes. `examples/agro-seasons.json` es una cooperativa de paltas inventada (precios por kilo, compradores y oferta en toneladas, así que las ganancias van en miles):

```
  Temporada   Meses Demanda    Precio  Compra      gan. / mes   Vend. / oferta
  harvest         4      x1        $4   67.8%         $203.31        136 / 180
  transition      3      x1        $6   61.6%         $360.00        120 / 120 se agota
  off-season      5      x1     $10.5   26.6%         $325.00          50 / 50 se agota

Mejor precio único para todo el año: $6  (ganancia $1,951.84 en el año)
Cobrando el mejor precio en cada temporada: $3,518.24 en el año (+80.3%)
```

Quita la `supply` de la temporada baja y su mejor precio cae a $8, con más toneladas vendidas que cosechadas.

- Cada temporada corre los mismos precios y las mismas semillas, así que las temporadas se comparan sobre los mismos clientes simulados.
- Con `marketSize` los valores son dinero por mes de la temporada; sin él, ganancia (o ingreso) por cliente potencial por `demand`. Con `--fixed-cost` y `marketSize`, el costo fijo se lee como anual.
- `--format json` devuelve cada temporada (`best`, `atAnnualPrice`), la `table` de valores por precio, `annual`, `seasonal` y `seasonalGain`; `--format csv` una fila por precio.
- Todavía no: temporadas con `--churn` (en una suscripción una temporada cambia cuándo llegan los clientes, no lo que pagan cada mes), con `--wtp-grid`, ni en el servidor MCP. Tampoco se modela decidir si guardar una cosecha o venderla ya.
- En código: `require('prezzio/src/seasons').seasonalSweep({ ...sweepOptions, seasons })`.

## Efecto de las funcionalidades

PMF promedio a **$49** (WTP $30–$80, 300 corridas) según las funcionalidades que ofreces, con 50% de cobertura mínima:

| Funcionalidades ofrecidas | PMF promedio |
|---|---|
| Solo A | ~9% |
| A, B | ~33% |
| A, B, C | ~54% |
| A–D | ~62% |
| A–E, o sin declarar funcionalidades | ~62% (techo: solo el precio) |

Como el resultado es aleatorio, **córrelo varias veces**, usa `--seed` o sube `numAgents` antes de sacar conclusiones. Estos números dependen del rango de WTP por defecto ($30–$80): si vendes algo más caro o más barato, ajústalo con `--wtp MIN,MAX` (línea de comandos) o `persona.wtpRange` / `wtpRange` (código). Un rango inválido (`min >= max`, negativo) lanza `RangeError`.

## Funcionalidades con peso e indispensables (`--feature-weights`, `--must-have`)

Por defecto cada funcionalidad que necesita un agente cuenta igual. Los clientes reales no son así: una funcionalidad decide la compra y otra es un extra. Dos opciones (las dos exigen `--features`) lo describen:

- `--feature-weights "Feature A=3,Feature B=1"`: cuánto importa cada funcionalidad (por defecto 1; 0 significa irrelevante). La cobertura que ve un agente es ponderada: si necesita A (3) y B (1) y tú ofreces solo A, su cobertura es 3/4, no 1/2.
- `--must-have "Feature D"`: un **indispensable**. Un agente que necesita un indispensable que no ofreces nunca compra, sea cual sea el precio.

```bash
node src/cli.js 40 --seed 1 --agents 2000 --features "Feature A,Feature B,Feature C" --lang es
```

```
Precio: $40
Funcionalidades: Feature A, Feature B, Feature C
Puntaje PMF (quién compra): 70.2%
Compran: 1404 de 2000 clientes simulados (quizá: 542, no compran: 54)
```

Si la mayoría de los clientes ni te mira sin D:

```bash
node src/cli.js 40 --seed 1 --agents 2000 --features "Feature A,Feature B,Feature C" --must-have "Feature D" --lang es
```

```
Precio: $40
Funcionalidades: Feature A, Feature B, Feature C
Puntaje PMF (quién compra): 32.85%
Compran: 657 de 2000 clientes simulados (quizá: 167, no compran: 1176)
Puntaje de calidad: 66.92%
Indispensables: Feature D (NO lo ofreces)
  1176 de 2000 clientes simulados (58.8%) necesitan un indispensable que no ofreces: nunca compran
```

- El resultado lista los indispensables (ofrecidos o no) y cuántos agentes se pierden por ellos (`featureBreakdown` en el json). Ofrecer D elimina los casos de rechazo.
- Los pesos también alimentan el Puntaje de calidad. Sin las opciones, los resultados son idénticos a los de antes.
- Los nombres deben ser funcionalidades que existan en el mercado (las cinco incorporadas, las `featuresNeeded` de tu persona o de tus segmentos, o las que ofreces); un error de tipeo es un error, no un cero silencioso.
- Funciona en todos los comandos (precio, `--runs`, `sweep`, `--wtp-grid`, `check`) y en `--config` (`"featureWeights": { "Feature A": 3 }`, `"mustHave": ["Feature A"]`). En código: `runAbsSimulation({ featuresOffered, featureWeights, mustHave, ... })`.
- **Dos reglas de decisión opcionales** (las dos apagadas por defecto; sin ellas nada cambia):
  - `--wtp-by-coverage` (`coverageScalesWtp: true`): el producto vale `WTP x cobertura` para cada cliente, así que cubrir la mitad de lo que necesita lo hace valer la mitad. Sin ella, la cobertura solo debe alcanzar el mínimo (50%) y luego decide el precio. Exige `--features`. En el ejemplo de arriba (WTP $40-$120, cuatro funcionalidades necesarias, precio $80): cubrir 4 de 4 da 50.4%, 3 de 4 da 16.4% y 2 de 4 da 0%; sin la bandera, 2, 3 y 4 de 4 dan todos 50.4%.
  - `--tolerance-pct N` (`tolerancePct: N`): la banda de "quizá" como porcentaje sobre el WTP de cada cliente, en lugar de la `[tolerance]` en dólares. A precio $130 con un WTP de $40-$120, `--tolerance-pct 30` marca como "quizá" a los clientes que pagarían al menos $100 (cerca de una cuarta parte del mercado). No cambia quién compra, solo quién cae en "quizá" y quién en "no compra".
- Los pesos y los indispensables son **tu supuesto** sobre lo que valoran los clientes. Si puedes preguntarles (¿qué funcionalidad haría que no compraras?), ponlo; si no, es otra cosa más que verificar.

## Qué funcionalidad construir después (`prezzio impact`)

`prezzio impact <precio> --features "A,B,C"` toma las funcionalidades que ofreces hoy y mide qué le haría a la parte de compradores **añadir cada una de las que faltan** o **quitar cada una de las que tienes**, para que ordenes la hoja de ruta. Cada variante corre sobre los mismos clientes simulados que la base (mismas semillas), así que las diferencias son pareadas y el intervalo de 95% es estrecho.

```bash
node src/cli.js impact 40 --features "Feature A,Feature B,Feature C" --wtp 30,80 --seed 3 --lang es
```

```
Impacto de funcionalidades a $40 (30 repeticiones de 1,000 clientes simulados sobre los mismos clientes)
Punto de partida: Feature A, Feature B, Feature C → PMF 68.8%
  Función    Cambio  Compr. (pts)  intervalo 95%      Ingreso/cliente
  Feature A  quitar         -26.7  -27.2 a -26.2     -$10.67
  Feature B  quitar         -26.6  -27.1 a -26.0     -$10.63
  Feature C  quitar         -26.4  -26.9 a -25.9     -$10.57
  Feature D  añadir         +11.1  +10.8 a +11.4     +$4.43
  Feature E  añadir         +11.1  +10.8 a +11.4     +$4.43
Mayor ganancia: añade Feature D (+11.1 puntos de compradores, PMF 79.8%).
Cada funcionalidad se cambia sola, sobre los mismos clientes simulados; los efectos de varios cambios no se suman sin más.
```

Los candidatos son las cinco funcionalidades incorporadas más las `featuresNeeded` de tu persona y de tus segmentos. Respeta `--feature-weights` y `--must-have`: si a los clientes les importa más D, o no pueden vivir sin ella, sube al primer lugar (aquí con `--feature-weights "Feature D=3"`):

```
Impacto de funcionalidades a $40 (30 repeticiones de 1,000 clientes simulados sobre los mismos clientes)
Punto de partida: Feature A, Feature B, Feature C → PMF 37.2%
  Función    Cambio  Compr. (pts)  intervalo 95%      Ingreso/cliente
  Feature D  añadir         +42.6  +42.0 a +43.2     +$17.05
  Feature E  añadir         +16.1  +15.7 a +16.4     +$6.43
  Feature B  quitar         -13.4  -13.7 a -13.1     -$5.36
  Feature A  quitar         -13.2  -13.6 a -12.8     -$5.28
  Feature C  quitar         -13.2  -13.5 a -12.9     -$5.27
Mayor ganancia: añade Feature D (+42.6 puntos de compradores, PMF 79.8%).
```

- `--runs N` (por defecto 30) y `--agents N` (por defecto 1000) fijan la precisión; `--format json|csv` para scripts. Un cambio dentro del ruido se marca `≈ 0`.
- Cada funcionalidad se cambia **sola**: añadir dos no suma sus efectos individuales.
- El orden usa los pesos y los indispensables que **tú** supusiste. Si puedes preguntar a clientes reales qué funcionalidad haría que no compraran, ponlo antes de fiarte del orden.
- En código: `featureImpact({ price, featuresOffered, ... })`.
