# Crédito: un caso resuelto, préstamos de vehículos a empresas

Tres ejercicios sobre un caso sintético: un prestamista que financia vehículos a empresas. Muestran lo que el simulador de crédito puede responder hoy y dónde se detiene.

> **Herramienta de escenarios, no un modelo de crédito ni asesoría legal.** Todo lo de abajo es un supuesto ilustrativo: los solicitantes, el riesgo, la pérdida en caso de impago y las tasas que aceptarían no están medidos. Nada de esto es un límite regulatorio, y esta página no da reglas legales (la última sección dice qué cubren las fuentes oficiales y qué se leyó): las reglas, los topes legales y las provisiones dependen del tipo de prestamista y de operación, y necesitan el texto oficial y una revisión legal. Si a tu operación le aplica una tasa máxima legal, verifícala y pásala con `--cap`.

## El caso

| Supuesto | Valor | De dónde sale |
|---|---|---|
| Préstamo | 160,000 (vehículo de 200,000, 20% de cuota inicial) a 48 meses | ilustrativo |
| Costo de fondeo | 8% al año | `--funding 8` |
| Probabilidad mediana de impago | 4% **a 12 meses** (el motor la convierte al plazo de 48 meses) | `--pd 4` |
| Pérdida en caso de impago | 35% del saldo pendiente | `--lgd 0.35`: un número que **tú** eliges, no se deriva de la relación préstamo-valor |
| Costo por préstamo otorgado | 2,500 | `--opex 2500` |
| La tasa más alta que cada solicitante aceptaría | entre 12% y 35% | `--rmax 12,35`: un supuesto, no un dato |
| Selección adversa | 0.5 (0 = ninguna, 1 = los solicitantes riesgosos toleran tasas mucho más altas) | `--rho 0.5` |

La ganancia es la ganancia esperada durante la vida del préstamo, por solicitante (quienes no toman el préstamo cuentan como cero), **sin descontar**. "Ganancia / monto" la divide por el monto prestado, para poder comparar préstamos de distinto tamaño.

## Ejercicio 1: la tasa y la selección adversa

```bash
node src/credit-cli.js 10 35 --step 1 --amount 160000 --term 48 --funding 8 --pd 4 --lgd 0.35 --opex 2500 --rmax 12,35 --rho 0.5 --seed 42
```

Repite con `--rho 0` y `--rho 0.8`:

| Escenario | Mejor tasa | Aprobados | Aceptación | PD de lo otorgado | Ganancia por solicitante | Ganancia / monto |
|---|---|---|---|---|---|---|
| `--rho 0` (sin selección adversa) | 23% | 100.0% | 52.5% | 5.0% | 22,931 | 14.3% |
| `--rho 0.5` (base) | 23% | 100.0% | 52.5% | 6.4% | 21,440 | 13.4% |
| `--rho 0.8` (fuerte) | 22% | 100.0% | 56.5% | 6.8% | 20,582 | 12.9% |

- La mejor tasa casi no se mueve con `--rho` (de 23% a 22%), pero cuánto **ganas** sí: 22,931 sin selección adversa contra 20,582 con selección adversa fuerte. La selección adversa cambia tu ganancia más que tu precio.
- **18% contra 22%** (caso base):

| Tasa | Aceptación | PD de lo otorgado | Ganancia por solicitante |
|---|---|---|---|
| 18% | 74.1% | 5.2% | 18,537 |
| 22% | 56.6% | 6.2% | 21,357 |

  Cobrar 22% pierde a una cuarta parte de los prestatarios que aceptarían 18% (aceptación de 56.6% contra 74.1%), pero los que se quedan pagan lo suficiente para ganar más por solicitante. La cartera también es más riesgosa (6.2% contra 5.2%).

## Ejercicio 2: tamaño del préstamo y pérdida en caso de impago

```bash
node src/credit-cli.js 10 35 --step 1 --amount 180000 --term 48 --funding 8 --pd 4 --lgd 0.45 --opex 2500 --rmax 12,35 --rho 0.5 --seed 42
```

Repite con `--amount 160000 --lgd 0.35` y `--amount 140000 --lgd 0.25`:

| Escenario | Mejor tasa | Aprobados | Aceptación | PD de lo otorgado | Ganancia por solicitante | Ganancia / monto |
|---|---|---|---|---|---|---|
| 180,000 y LGD 0.45 | 23% | 100.0% | 52.5% | 6.4% | 22,997 | 12.8% |
| 160,000 y LGD 0.35 (base) | 23% | 100.0% | 52.5% | 6.4% | 21,440 | 13.4% |
| 140,000 y LGD 0.25 | 23% | 100.0% | 52.5% | 6.4% | 19,596 | 14.0% |

- Compara la **ganancia / monto**, no la ganancia absoluta: la cifra absoluta sube con el tamaño del préstamo y no dice cuál préstamo es mejor.
- La mejor tasa es la misma en los tres casos, porque en este modelo la aceptación de los solicitantes no depende del monto ni de la LGD.
- **La LGD es una entrada.** Una cuota inicial mayor no la baja por sí sola: tú eliges una LGD menor, y la tabla muestra cuánto vale esa elección (14.0% contra 12.8%). El motor no modela el valor del vehículo, su depreciación ni el costo de recuperarlo.

## Ejercicio 3: estrés

| | Fondeo | PD | LGD | Rho |
|---|---|---|---|---|
| Base | 8% | 4% | 0.35 | 0.5 |
| Adverso | 11% | 8% | 0.50 | 0.7 |
| Severo | 14% | 15% | 0.65 | 0.9 |

```bash
node src/credit-cli.js 10 35 --step 1 --amount 160000 --term 48 --funding 14 --pd 15 --lgd 0.65 --opex 2500 --rmax 12,35 --rho 0.9 --seed 42
```

Los tres escenarios en un solo comando, con la tasa que aguanta en todos (los presets `adverse` y `severe` son exactamente estos desplazamientos):

```bash
node src/credit-cli.js stress 10 35 --step 1 --amount 160000 --term 48 --funding 8 --pd 4 --lgd 0.35 --opex 2500 --rmax 12,35 --rho 0.5 --seed 42
```

Una respuesta defensiva al caso severo: un préstamo menor, una pérdida supuesta más baja (una mejor garantía) y un tope al riesgo que aceptas: `--amount 140000 --lgd 0.55 --max-pd 8`.

| Escenario | Mejor tasa | Aprobados | Aceptación | PD de lo otorgado | Ganancia por solicitante | Ganancia / monto |
|---|---|---|---|---|---|---|
| Base | 23% | 100.0% | 52.5% | 6.4% | 21,440 | 13.4% |
| Adverso: fondeo 11, PD 8, LGD 0.50, rho 0.7 | 25% | 100.0% | 43.7% | 15.4% | 6,932 | 4.3% |
| Severo: fondeo 14, PD 15, LGD 0.65, rho 0.9 | ninguna es rentable | | | | |
| Defensivo (severo, monto 140,000, LGD 0.55, `--max-pd 8`) | 20% | 21.6% | 1.6% | 5.9% | 84 | 0.1% |

- En el caso severo **ninguna tasa del rango es rentable**: el simulador lo dice (`WARNING`, y `profitable: false` en el json). Léelo como "con estos supuestos no existe una región viable", no como "la mejor tasa es 35%".
- La respuesta defensiva solo llega al equilibrio: aprueba al 21.6% de los solicitantes, el 1.6% termina otorgado y la ganancia es de 84 por solicitante. Es un resultado sobre **no prestar**, no sobre fijar precios.
- El estrés es paramétrico. Cambia a la vez el fondeo, el riesgo, la pérdida y la selección adversa; no modela el precio del combustible, los ingresos de los clientes ni la correlación entre impagos en una cartera.

## Dónde revisar las normas (revisado el 2026-12-11, no es asesoría legal)

Esta página no resume la regulación en su conjunto. Las fuentes de abajo se leyeron en los sitios de los organismos que las emiten, y la tabla dice **lo que se leyó y lo que no**: algunas se leyeron completas, otras solo en parte, y una solo a través de su listado oficial. Las normas se modifican; confirma el texto vigente para tu tipo de prestamista y de operación con una revisión legal.

| Fuente | Lo que se leyó | Lo que dice (alcance, no límites) | No leído |
|---|---|---|---|
| SBS, Resolución 3780-2011 | El texto original, en una copia del sitio de la SBS que ya lleva una nota posterior sobre un capítulo | [Reglamento de gestión del riesgo de crédito](https://intranet2.sbs.gob.pe/dv_int_cn/774/v3.0/Adjuntos/3780-2011.r.pdf), del 31 de marzo de 2011. Su alcance enumera las empresas del sistema financiero, los bancos y fondos estatales de desarrollo, y algunas cooperativas y fondos de beneficios. Las empresas de préstamos inscritas solo para la prevención del lavado de activos no figuran en esa lista | Las modificaciones posteriores a esa copia: usa la versión consolidada del sitio de la SBS |
| SBS, Resolución 00053-2023 | El texto completo | [Reglamento de gestión del riesgo de modelo](https://intranet2.sbs.gob.pe/dv_int_cn/2240/v1.0/Adjuntos/0053-2023.R.pdf), del 6 de enero de 2023. Se aplica a las empresas de su alcance que usan modelos para gestionar el riesgo. Define un modelo en sentido amplio: un método cuantitativo que convierte supuestos y datos en estimaciones usadas para decidir. Tiene fechas de cumplimiento escalonadas | Las modificaciones posteriores |
| SBS, Resolución 00650-2024 | El inicio del texto en El Peruano: considerandos, alcance y definiciones | [Norma de registro](https://busquedas.elperuano.pe/dispositivo/NL/2264383-1), del 22 de febrero de 2024. Cubre a las casas de cambio y a las empresas de préstamos o de empeño, y su título dice que se supervisan por la prevención del lavado de activos y del financiamiento del terrorismo | El resto del texto (requisitos de inscripción, cancelación) |
| Ley 31143 | El texto completo en El Peruano | [Ley](https://busquedas.elperuano.pe/dispositivo/NL/1936151-1), publicada el 18 de marzo de 2021. Hace que las tasas máximas del BCRP se apliquen **exclusivamente** al crédito de consumo, al crédito de consumo de monto bajo y al crédito a la pequeña y microempresa | Las modificaciones posteriores |
| BCRP, tasa máxima de interés compensatorio | La [página del BCRP con las tasas vigentes](https://www.bcrp.gob.pe/sistema-financiero/tasas-maximas-de-interes-compensatorio.html), consultada el 10 de diciembre de 2026 | El BCRP la publica para soles y para dólares y la recalcula cada seis meses. Aquí no se copia ninguna cifra | La propia Circular 0008-2021-BCRP: no se pudo leer el PDF |
| SUNARP, Resolución 013-2025-SUNARP/SN | La [página de la resolución](https://www.gob.pe/institucion/sunarp/normas-legales/6400970-013-2025-sunarp-sn) y la [colección de normas](https://www.gob.pe/institucion/sunarp/colecciones/66905-marco-normativo-del-sistema-informativo-de-garantias-mobiliarias-sigm) | Aprueba, el 22 de enero de 2025, la directiva de acceso al sistema de información de garantías mobiliarias (SIGM). La colección enumera una resolución aparte que pone en marcha el sistema el 2 de marzo de 2025, y otras posteriores | El texto de la directiva |

Qué significa esto para el caso, a confirmar con asesoría legal:

- **La tasa máxima puede no aplicar a tus prestatarios.** Según la ley, cubre el crédito de consumo y el crédito a la pequeña y microempresa. Un préstamo de vehículos a una empresa mediana o grande queda fuera de esas categorías, salvo que el prestatario caiga en una de ellas. No pases `--cap` solo porque la opción exista: pásala únicamente si el tope aplica a la operación.
- **El régimen en que está tu prestamista decide qué reglas aplican.** El reglamento de riesgo de crédito enumera las empresas financieras supervisadas; una empresa de préstamos inscrita solo para la prevención del lavado de activos está bajo otra norma.
- **Un simulador usado para gestionar el riesgo puede ser un "modelo".** Si una empresa supervisada usara una herramienta como esta para tomar decisiones de riesgo, la definición amplia del reglamento de riesgo de modelo podría alcanzarla, con sus deberes de validación y seguimiento. Esta página no dice que así sea: pregunta a tu equipo de cumplimiento.

Aquí no se copia ningún límite ni cifra de estas fuentes: cambian, y deben salir del texto oficial vigente.

## Lo que no modela

- La garantía: su valor, su depreciación, la relación préstamo-valor y el costo de recuperarla. La LGD se digita.
- La concentración por empresa, grupo o sector, y los impagos que se mueven juntos.
- El costo del capital y cualquier medida de rendimiento ajustada por riesgo.
- El descuento: las sumas no se descuentan.
- Las provisiones contables, las medidas de pérdida crediticia esperada y la regulación de cualquier tipo.
- Cualquier cosa medida: calibrar la aceptación, el riesgo y la pérdida con la cartera propia del prestamista es el siguiente paso antes de que algo de esto informe una decisión. Mira [Crédito](credit.md) para los supuestos que hace el motor.
