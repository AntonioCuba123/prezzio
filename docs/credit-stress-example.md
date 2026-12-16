# Estrés de crédito: qué riesgo duele más

Un ejemplo resuelto de `prezzio-credit stress`: el mismo barrido de tasas de un préstamo con peores condiciones, un riesgo a la vez y luego todos juntos. Usa el caso de [préstamos de vehículos a empresas](credit-b2b-vehicle.md), así que los supuestos son los de esa página.

> **Herramienta de escenarios, no un modelo de crédito ni asesoría legal.** Cada número de abajo sale de supuestos ilustrativos, no de una cartera. Usa la página para aprender a leer una prueba de estrés y reemplaza los supuestos por los tuyos antes de sacar cualquier conclusión.

## La pregunta

¿Qué tasa sigue ganando dinero si el fondeo se encarece, si los prestatarios caen más en impago o si la garantía recupera menos? ¿Y cuál de esos tres riesgos cuesta más?

## Córrelo

```bash
node src/credit-cli.js stress 10 35 --step 1 --amount 160000 --term 48 \
  --funding 8 --pd 4 --lgd 0.35 --opex 2500 --rmax 12,35 --rho 0.5 --seed 42 \
  --scenario "funding_up:funding=+3" --scenario "default_x2:pd=x2" \
  --scenario "collateral_loses_value:lgd=+0.15" --scenario "all_three:funding=+3,pd=x2,lgd=+0.15"
```

Cada escenario desplaza tus supuestos base: `+3` suma tres puntos, `x2` multiplica por dos, `+0.15` suma quince puntos de pérdida en caso de impago. Los tres primeros desplazan una sola cosa, para ver cuál duele. El último desplaza las tres juntas. La selección adversa (`--rho`) no se desplaza aquí.

## Qué riesgo duele más

Ganancia por solicitante a la mejor tasa de cada escenario:

| Escenario | Fondeo | Prob. de impago | LGD | Mejor tasa | Aceptación | Ganancia por solicitante | Frente a la base |
|---|---|---|---|---|---|---|---|
| `base` | 8.0% | 4.0% | 0.35 | 23% | 52.5% | 21,440 | n/a |
| `funding_up` | 11.0% | 4.0% | 0.35 | 24% | 48.1% | 16,210 | -24% |
| `default_x2` | 8.0% | 8.0% | 0.35 | 23% | 52.5% | 15,754 | -27% |
| `collateral_loses_value` | 8.0% | 4.0% | 0.50 | 23% | 52.5% | 19,725 | -8% |
| `all_three` | 11.0% | 8.0% | 0.50 | 25% | 43.8% | 8,278 | -61% |

- **La mejor tasa casi no se mueve; la ganancia sí.** La mejor tasa pasa de 23% a 25%, mientras la ganancia cae hasta un 61%. El riesgo está en el nivel de la ganancia, no en la tasa que elegirías.
- **Con estos desplazamientos, duplicar los impagos cuesta más que perder recuperación.** Impagos x2 cuestan el 27% de la ganancia. Una garantía que recupera 15 puntos menos cuesta el 8%. El orden depende de qué tan grande sea cada desplazamiento, y eso lo eliges tú: escoge desplazamientos igual de probables, no igual de redondos.
- **Los tres juntos cuestan un poco más que la suma de cada uno.** Las pérdidas sueltas suman 59% y los tres juntos cuestan 61%: los riesgos se refuerzan entre sí. El prestamista sigue ganando dinero en `all_three`. El preset `severe` del [caso de vehículos](credit-b2b-vehicle.md) es más duro: desplaza las tres cosas más y también la selección adversa, y ninguna tasa es rentable allí.

## Qué tasa aguanta

Ganancia por solicitante de algunas tasas en cada escenario. `Peor` es el valor más bajo de la fila. `Arrepentimiento` es lo máximo que la tasa queda por debajo de la mejor tasa de cualquier escenario:

| Tasa | `base` | `funding_up` | `default_x2` | `collateral_loses_value` | `all_three` | Peor | Arrepentimiento |
|---|---|---|---|---|---|---|---|
| 15% | 13,459 | 4,678 | 8,054 | 11,450 | -3,949 | -3,949 | 12,227 |
| 17% | 17,122 | 9,161 | 11,488 | 15,144 | 377 | 377 | 7,901 |
| 20% | 20,564 | 13,864 | 14,761 | 18,684 | 5,097 | 5,097 | 3,180 |
| 23% | 21,440 | 16,045 | 15,754 | 19,725 | 7,689 | 7,689 | 589 |
| 24% | 21,163 | 16,210 | 15,597 | 19,522 | 8,097 | 8,097 | 276 |
| 25% | 20,607 | 16,096 | 15,199 | 19,045 | 8,278 | 8,278 | 833 |
| 28% | 17,034 | 13,896 | 12,432 | 15,779 | 7,389 | 7,389 | 4,406 |
| 32% | 8,507 | 7,190 | 5,880 | 7,829 | 3,567 | 3,567 | 12,933 |

- **El mejor peor caso es 25%.** A esa tasa la ganancia es de al menos 8,278 por solicitante en todos los escenarios. En el caso base gana 20,607, cerca de un 4% menos que la mejor tasa (23%), y otorga menos préstamos.
- **El menor arrepentimiento es 24%.** Nunca queda más de 276 por debajo de la mejor tasa de ningún escenario.
- **Las tasas bajas pierden dinero.** En `all_three`, toda tasa hasta 16% pierde dinero y 17% apenas llega al equilibrio.
- **No toda prueba de estrés tiene respuesta.** Si ninguna tasa gana dinero en todos los escenarios, el comando lo dice, y la tasa de menor arrepentimiento no es una recomendación de prestar.

## Úsalo con tus números

Reemplaza `--amount`, `--funding`, `--pd`, `--lgd`, `--opex`, `--rmax` y `--rho` por los tuyos, y escribe en `--scenario` los escenarios que temes. Unidades: `--funding` y `--pd` son porcentaje, `--lgd` es una fracción de 0 a 1, y en un escenario `funding=+3` y `pd=+2` son puntos porcentuales. Usa `--seed` para que todo el equipo vea los mismos números, y `--config` para guardar los supuestos en un archivo que se pueda revisar.

## Lo que no hace

- **No predice impagos ni pérdidas.** Muestra cuánto se mueve la respuesta cuando se mueven los supuestos.
- **Los golpes son independientes.** Una crisis sectorial que pega al fondeo, a los impagos y a la garantía por la misma causa no se modela; `all_three` solo aplica los tres a la vez.
- **La probabilidad de impago es a 12 meses** y la ganancia es sobre la vida del préstamo, sin descontar, como en el [caso de vehículos](credit-b2b-vehicle.md#lo-que-no-modela).
