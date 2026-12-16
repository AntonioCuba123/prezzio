# Suscripciones: retención y valor de vida

Cuando los clientes siguen pagando mes tras mes, una venta no es toda la historia.

## Retención y valor de vida (`--churn`, `--horizon`, `--discount`, `--cac`)

![LTV a $29 con abandono mensual de 2%, 5%, 10% y 20%](ltv.gif)

En una suscripción, una venta no es toda la historia: el cliente paga cada mes mientras se queda. `--churn` (la parte de los clientes que se pierde cada mes, de 0 a 1) activa un modelo de vida del cliente; el precio se paga al inicio de cada mes, así que un comprador nuevo paga el mes 0 y cada mes sobrevive con probabilidad `1 - churn`.

- `--horizon MESES`: meses que se cuentan (por defecto 12, hasta 600).
- `--discount R`: tasa de descuento mensual para el dinero futuro (por defecto 0).
- `--cac N`: lo que cuesta ganar a un comprador. Añade el LTV/CAC y el periodo de recuperación (el primer mes en que el margen acumulado lo cubre).
- `--cost` es el costo mensual por cliente; el LTV es margen, o ingreso si no das costo.

```bash
node src/cli.js 29 --seed 1 --agents 2000 --wtp 20,60 --cost 6 --churn 0.05 --cac 80 --lang es
```

```
Precio: $29
Puntaje PMF (quién compra): 78.2%
Ganancia esperada por cliente potencial: $17.99 (margen por unidad $23.00)
Vida del cliente (abandono 5% al mes, 12 meses): $211.43 por comprador, 9.19 meses en promedio
  CAC $80.00: LTV/CAC 2.6, se recupera en 4 meses
Ganancia por cliente potencial en el horizonte: $102.78
```

Las mismas opciones funcionan con `--runs` (P10-P90 de la ganancia por cliente potencial) y con `sweep`, que además informa el precio que maximiza la ganancia **de vida**; suele ser más alto que el precio que maximiza la ganancia del primer mes una vez que cuentas el CAC:

```
Precio que maximiza el ingreso:   $30  ($22.66 por cliente potencial)
Precio que maximiza la ganancia: $30  ($18.12 por cliente potencial)
Precio que maximiza la ganancia en toda la vida del cliente: $40  ($117.01 por cliente potencial en 12 meses; LTV $312.56 por comprador)
```

- Con `--market-size` (y `--fixed-cost`) también obtienes la ganancia neta en el horizonte.
- En `--config`: `"churn": 0.05, "horizon": 12, "discount": 0.01, "cac": 80`. En código: `runAbsSimulation({ churn, horizon, discount, cac, ... })` devuelve `lifetime`, y `computeLifetime()` se exporta.
- **Abandono que depende del precio.** Por defecto el abandono es el mismo a cualquier precio, lo que favorece los precios altos. Con `--churn-slope K --churn-ref-price P`, el abandono a un precio `p` es `churn + K x (p - P) / P` (entre 0 y 1): `K = 0.015` suma 1.5 puntos de abandono mensual por cada +100% de precio sobre `P`, el precio al que observaste `--churn`. Se permite una `K` negativa (productos premium que retienen mejor). Los dos números son supuestos tuyos: dos precios observados con su abandono dan `K` directamente. Las líneas de vida del cliente muestran el abandono usado a ese precio. En `--config`: `"churnSlope"`, `"churnRefPrice"`.
- Sin `--churn` no cambia nada. El abandono y el CAC son **supuestos tuyos**: tómalos de tus propios datos de retención o de un piloto temprano, y verifícalos en cuanto tengas clientes reales.
