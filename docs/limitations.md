# Límites

Dónde se detiene el modelo. Léelo antes de decidir algo con él.

![Tres límites: sin datos de ventas, sin competencia ni capacidad, resultados relativos](limits.gif)

## Lo que el simulador no hace

- **No se ajusta a un historial de ventas**: se puede calibrar con respuestas de encuesta (`--wtp-file`, `--survey`) y compararlo con una conversión real (`prezzio check`), pero no aprende de un historial de compras ni de experimentos.
- **No modela** un rival que responde por rondas, con retraso o recuperando a tus clientes (un rival puede reaccionar una vez a tu precio, con una regla que tú declaras: mira [el mercado](market.md#un-rival-que-reacciona---rival-reaction---current-price)), un límite de capacidad fuera de las temporadas (`supply` existe solo por temporada: mira [temporadas](market.md#temporadas-seasons-en---config)), ni la decisión entre guardar una cosecha y venderla ya. El abandono puede cambiar con el precio (`--churn-slope`, mira [suscripciones](subscriptions.md)), pero las temporadas todavía no se combinan con el abandono.
- **Es relativo**: compara escenarios entre sí; no predice ventas absolutas.

## Crédito (`prezzio-credit`)

El simulador de crédito es de un periodo y un producto, y cada valor por defecto (tasa tolerada, riesgo, pérdida en caso de impago) es un supuesto, no un dato. `prezzio-credit calibrate` lo ajusta solo a agregados por tramo de tasa, que dejan algunos números sin identificar, y nada de esto se ha validado contra resultados reales. Detalles: [Crédito](credit.md#lo-que-no-hace).

## Límites del modelo

- Los agentes son sintéticos e independientes; el WTP sigue la distribución que elijas (uniforme por defecto, lognormal, segmentos o las respuestas de tu encuesta).
- La tolerancia crece con el WTP del agente (quienes pagan más son más flexibles).
- Los agentes necesitan funcionalidades del catálogo `Feature A` … `Feature E` (o las de tu `persona`); no hay una semántica real de funcionalidades.
- Es una herramienta para explorar escenarios, no un sustituto de hablar con los clientes.
