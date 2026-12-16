# Conceptos: agentes, decisiones y resultados

Cómo deciden los clientes sintéticos, qué contiene un resultado y cómo leer el Puntaje PMF.

## Conoce a los agentes

La simulación crea **clientes sintéticos**. Cada uno tiene una **disposición a pagar (WTP)**, algunas **funcionalidades que necesita** y una **tolerancia** a pagar un poco más de lo que quisiera. Cuando propones un precio (y, opcionalmente, funcionalidades), cada agente decide:

- **Compra** (verde): tu precio es igual o menor que su WTP y cubres suficientes funcionalidades de las que necesita.
- **Quizá** (ámbar): está un poco por encima de su presupuesto, o le faltan algunas funcionalidades, pero está cerca.
- **No compra** (rojo): es demasiado caro, o le faltan demasiadas funcionalidades.

La parte de los agentes que compra es el **Puntaje PMF**. Multiplícalo por el precio y obtienes el **ingreso**; resta tus costos y obtienes la **ganancia**. Mueve el precio y mira cómo reacciona el mercado: esa es la animación del inicio del [README](../README.md) (999 agentes, una corrida real del motor, cada uno evaluado a cada precio; las tres tarjetas siguen a agentes individuales). Un solo grupo de agentes es ruidoso, por eso la herramienta promedia muchos grupos y te muestra la dispersión (P10/P50/P90).

## Cómo funciona

![Flujo de los supuestos al mejor precio, y una tabla de agentes decidiendo](how-it-works.gif)

Cada agente tiene un WTP, una lista de funcionalidades que necesita y una tolerancia. Los compara con tu propuesta:

- **Precio**: el agente puede pagarlo si `price ≤ WTP`. Un precio por debajo de su WTP nunca le quita ganas de comprar. El **sobrepago** es `max(0, price − WTP)`.
- **Cobertura de funcionalidades** = fracción de las funcionalidades que el agente necesita y que tú ofreces (0–1).
- **Decisión**:
  - `buy`: puede pagar el precio **y** la cobertura es ≥ `minFeatureCoverage` (0.5 por defecto; sin `featuresOffered` no se evalúa).
  - `maybe`: no cumple del todo pero está cerca: sobrepago ≤ 2× su tolerancia **y** cobertura ≥ la mitad de la exigida.
  - `no-buy`: el precio está muy por encima de su WTP, o faltan demasiadas funcionalidades.

## Resultados reproducibles

Sin `seed`, cada corrida usa `Math.random()` y el resultado cambia. Con `seed` (un entero) se usa un generador con semilla: la misma semilla da exactamente el mismo resultado, útil para comparar escenarios o documentar un caso.

---

## Qué devuelve

| Campo | Significado |
|---|---|
| `pmfScore` | % de agentes que compra (0–100) |
| `qualityScore` | **0–100**: qué tan cerca está tu propuesta de lo que el cliente espera. Promedia el ajuste del precio (`1 − \|WTP − price\| / max(WTP, price)`) y, si declaraste funcionalidades, la cobertura. 100 = precio igual al WTP y todo cubierto. Un precio muy bajo también lo reduce: dejas dinero sobre la mesa |
| `targetingEfficiency` | compradores / total, en escala **0–1** |
| `avgPriceDeviation`, `avgFeaturesDeviation` | desviaciones promedio (en dólares y en número de funcionalidades; informativas) |
| `buyCount`, `maybeCount`, `noBuyCount`, `totalAgents` | conteos |
| `agentDetails` | detalle de los primeros 10 agentes |

## Cómo leer el Puntaje PMF

El Puntaje PMF es el **% de agentes que puede pagar tu precio** (y no se queda sin funcionalidades). Cae al subir el precio, así que un PMF alto a un precio muy bajo **no** significa un buen negocio: compara también el **ingreso esperado** (`price × PMF`).

Referencia aproximada a tu precio objetivo:

- **≥ 60%**: la mayor parte de tu segmento puede pagarlo
- **40–59%**: zona intermedia; prueba otro precio
- **< 40%**: pocos pueden pagarlo; revisa el precio o el segmento

Con los valores por defecto (`quickValidate`, WTP $30–$80, tolerancia 15), el PMF promedio medido en 300 corridas es:

| Precio | PMF promedio | Rango observado | Ingreso esperado por agente |
|---|---|---|---|
| $5 – $29 | 100% | 100% | = el precio |
| $44 | ~72% | 53–93% | ~$32 |
| $49 | ~62% | 40–90% | ~$30 |
| $50 | ~60% | 33–80% | ~$30 |
| $79 | ~2% | 0–10% | ~$2 |
| $99 | 0% | 0% | $0 |

Con estos valores por defecto, el ingreso esperado por agente llega a su máximo (y es casi plano) entre **$38 y $44** (≈ $32), aunque a $30 todos compran. Es un efecto del modelo (WTP uniforme de $30 a $80), no una predicción de mercado.
