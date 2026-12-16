# Crédito: cómo encaja junto a un modelo de scoring

`prezzio-credit` y un modelo de scoring de crédito responden preguntas distintas. Esta página dice cuál responde cada uno, dónde se encuentran y qué no afirma esta herramienta. No pretende ser mejor que un modelo de scoring, y no predice quién caerá en impago.

## Para qué sirve cada uno

| | Modelo de scoring (estadístico, sobre historial por préstamo) | `prezzio-credit` (escenarios de cartera) |
|---|---|---|
| Pregunta | ¿Qué tan probable es que **este solicitante** caiga en impago? | ¿Qué **tasa** debo ofrecer, y qué pasa con la ganancia si las condiciones empeoran? |
| Unidad | El solicitante | La cartera y su tasa |
| Entrada | Historial por préstamo con resultados observados | Supuestos que tú declaras, opcionalmente ajustados a agregados por tramo de tasa |
| Salida | Un puntaje o una probabilidad por solicitante | Aceptación, riesgo de los préstamos otorgados y ganancia por solicitante, por tasa y por escenario |
| Se valida con | Desempeño fuera de tiempo (discriminación, calibración) | No se valida contra resultados reales; compara escenarios |

## Lo que hace esta herramienta

- **Elige entre tasas** bajo supuestos declarados: `prezzio-credit` recorre la tasa y muestra la aceptación, el riesgo de los préstamos realmente otorgados y la ganancia.
- **Somete la respuesta a un estrés**: `stress` corre el mismo barrido con peor fondeo, impago o pérdida en caso de impago, y dice qué tasa aguanta. Mira [qué riesgo duele más](credit-stress-example.md).
- **Muestra la dispersión del resultado**, no solo el promedio: `losses` simula impagos, que opcionalmente se mueven juntos, e informa un mal año además de la media. Mira [crédito](credit.md).
- **Se ajusta a agregados** por tramo de tasa con `calibrate`, y dice qué números los agregados no pueden identificar.

## Lo que esta herramienta no hace

- **No puntúa solicitantes.** No tiene un modelo por solicitante y sus solicitantes sintéticos no son tus clientes. No uses su salida para aprobar o rechazar a una persona.
- **No predice.** El efecto de una tasa sobre la aceptación y el impago es un supuesto, o un ajuste a los tramos que le das. Un ajuste que reproduce tus tramos dice que el modelo puede describirlos, no que pronostique los siguientes.
- **No tiene validación fuera de tiempo.** Nada de esto se ha contrastado con resultados ocurridos después de los datos usados para ajustarlo.
- **Un producto, un periodo.** Sin prepago, sin etapas de mora, sin trayectoria en el tiempo.

## Cómo pueden trabajar juntos

Un modelo de scoring y esta herramienta no compiten por el mismo trabajo, así que se pueden usar en secuencia. Son sugerencias de cómo combinarlos; ninguna se ha probado aquí.

1. **El puntaje decide a quién, los escenarios de tasa deciden a qué precio.** Toma los tramos de puntaje que produce tu modelo y corre el barrido de tasas por tramo, con el impago y la aceptación observados de ese tramo como supuestos. El barrido muestra entonces cómo se mueve la mejor tasa de cada tramo bajo estrés.
2. **Usa el propio error del puntaje como estrés.** Si el puntaje subestima el impago en un mal año, corre `stress` con la probabilidad de impago multiplicada (`--scenario "worse-scores:pd=x1.5"`) y mira qué tasas siguen ganando dinero.
3. **Pregunta cuánto cuesta el punto de corte del puntaje.** La herramienta puede mostrar cómo cambia la ganancia al rechazar a los solicitantes por encima de cierta probabilidad de impago (`--max-pd`). No dice si el puntaje ordena bien.

## Qué haría falta para ir más lejos

Pasar de una herramienta de escenarios a un modelo que se pueda comparar con un modelo de scoring exige datos que este repositorio no tiene:

- Historial por préstamo con resultados, para calibrar y para validar fuera de tiempo.
- Atributos de los solicitantes, para modelar el riesgo y el comportamiento por solicitante.
- Una comparación sobre los mismos préstamos reservados, contra el modelo de scoring, con métricas acordadas antes de mirar el resultado.

Hasta entonces, toma la salida como una forma de ver cuánto depende una respuesta de sus supuestos, como hacen las otras páginas. Mira los [límites](limitations.md).
