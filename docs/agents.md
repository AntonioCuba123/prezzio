# Usar prezzio desde un agente de IA

Dos caminos, según lo que pueda hacer tu agente:

- **Servidor MCP** (`src/mcp.js`): el agente recibe seis herramientas y tú le hablas en lenguaje natural. Funciona con cualquier cliente que ejecute servidores MCP locales por stdio.
- **Terminal**: un agente que puede ejecutar comandos lee [`AGENTS.md`](../AGENTS.md) y llama a la línea de comandos con `--format json`.

## Las herramientas

| Herramienta | Qué responde | Qué exige (pregúntaselo al usuario) |
|---|---|---|
| `price_sweep` | Qué precio maximiza el ingreso y cuál maximiza la ganancia | `wtp_min`, `wtp_max`, `min_price`, `max_price` |
| `price_check` | Qué parte de los clientes compra a un precio | `price`, `wtp_min`, `wtp_max` |
| `rate_sweep` | Qué tasa anual de un préstamo gana más por solicitante | `min_rate_pct`, `max_rate_pct`, `funding_cost_pct`, `lgd_pct`, `rmax_min_pct`, `rmax_max_pct` |
| `rate_stress` | Qué tasa de un préstamo sigue ganando dinero con peores condiciones | lo mismo que `rate_sweep`, más tus propios `scenarios` (o los `presets` ilustrativos) |
| `rate_losses` | Qué tan ancha es la ganancia con impagos simulados, y qué tasa aguanta un mal año | lo mismo que `rate_sweep`, más `default_correlation` |
| `rate_calibrate` | Ajusta el modelo de préstamos a tu cartera a partir de agregados por tramo de tasa | `bands` (tasa, solicitantes, otorgados, impagos), `pd_sigma`, `pd_sensitivity` |

**Valor de vida (opcional, `price_sweep` y `price_check`).** Para una suscripción o cualquier oferta que el cliente paga cada mes, añade `churn_monthly` (de 0 a 1) y las herramientas devuelven además el LTV por comprador, la ganancia de vida por cliente potencial y, con `cac_per_buyer`, el LTV/CAC y el periodo de recuperación; `price_sweep` añade `best_for_lifetime_profit`, que suele ser un precio más alto que el mejor del primer mes. `horizon_months` (por defecto 12), `discount_monthly` (por defecto 0), `cac_per_buyer`, `market_size` y `fixed_cost` lo afinan. `churn_slope` con `churn_ref_price` hacen que el abandono dependa del precio (`churn_monthly + churn_slope x (price - churn_ref_price) / churn_ref_price`). Todos son supuestos del usuario: el agente debe pedirlos, la respuesta los repite en `assumptions`, y sin `churn_monthly` las respuestas son exactamente las de antes. `price_check` también acepta `unit_cost`; sin él, el LTV cuenta ingreso y la respuesta lo advierte.

**Calendario, negocio repetido y rangos (opcional, `rate_sweep` y `rate_stress`).** `discount_pct` trae a hoy el interés, el fondeo y la pérdida de cada mes (% anual, el rendimiento que le pides al capital; el costo por préstamo se paga hoy), `prepay_pct` es el % anual de los prestatarios que no han incumplido y pagan todo el saldo por adelantado, y `repeat_prob` (con `cycles`, `opex_repeat` y `repeat_discount_pct`) cuenta a los prestatarios que vuelven. Todos son supuestos tuyos y ninguno tiene valor por defecto: sin ellos las respuestas son exactamente las de antes, y cuando se dan se repiten en `assumptions` (`timing`, `repeat_business`). `rate_losses` y `rate_calibrate` los rechazan, igual que la línea de comandos: sus impagos simulados usan el calendario hasta el vencimiento. En `rate_stress` un escenario también puede desplazar `rmax` (`{"add": -10}` baja 10 puntos los dos extremos del rango de tasas aceptadas; `mul` los escala; no hay `set`), `pd_sensitivity`, `opex` y `repeat_prob`. Y en lugar de escenarios, `sample` (de 1 a 500) con `ranges` (`{"funding_cost_pct": [6, 12], "pd_median_pct": [3, 9], "rmax_add_pct": [-10, 10]}`) sortea esa cantidad de combinaciones dentro de **tus** rangos y devuelve, por tasa, el P10, la mediana y el P90 de la ganancia, y la mejor tasa por mediana, por P10 y por menor arrepentimiento. Los rangos no tienen valores por defecto: el agente debe pedírtelos.

Los supuestos son **obligatorios**: sin ellos la herramienta devuelve un error que le dice al agente que te pregunte en lugar de adivinar. Cada respuesta repite los supuestos usados (en la tasa de un préstamo, separando lo que diste de los valores por defecto vigentes) y termina con una advertencia. Avisa cuando el mejor punto está en el extremo del rango probado.

`rate_stress` recibe escenarios que **desplazan** tus supuestos (`{"name": "fuel", "funding_cost_pct": {"add": 2}, "pd_median_pct": {"mul": 1.5}}`). Si no das ninguno, usa los presets `adverse` y `severe`, que son ilustrativos y se marcan como tales en la respuesta: el agente debe preguntarte qué condiciones temes. Si ninguna tasa gana dinero en todos los escenarios, la respuesta lo dice.

`rate_losses` necesita `default_correlation` (0 = independientes), que una foto de una cartera no puede medir: si no tienes una cifra, el agente debe probar varios valores y decir que son ilustrativos. `rate_calibrate` necesita `pd_sigma` y `pd_sensitivity` porque los agregados no pueden identificarlos: la respuesta muestra cómo se mueven las estimaciones al cambiarlos, dice si el modelo reproduce tus tramos (`fit_ok`) y devuelve `inputs_for_rate_tools`, listo para las otras herramientas de préstamos. Mira [Crédito](credit.md).

Pruébalo a mano, sin ningún agente:

```bash
printf '%s\n' '{"jsonrpc":"2.0","id":1,"method":"tools/list"}' | node src/mcp.js
```

Las descripciones de las herramientas y los mensajes de error salen en castellano cuando el idioma es el español (`PREZZIO_LANG=es`, o una computadora en español); los nombres de las herramientas y de los parámetros no cambian nunca.

## Conéctalo

Usa la ruta absoluta de tu clon. Estas son las formas habituales; la configuración de los clientes cambia entre versiones, así que consulta la documentación MCP de tu cliente si alguno no carga.

**Claude Code**

```bash
claude mcp add prezzio -- node /ruta/a/prezzio/src/mcp.js
```

**Claude Desktop** (`claude_desktop_config.json`), **Cursor** (`.cursor/mcp.json`)

```json
{ "mcpServers": { "prezzio": { "command": "node", "args": ["/ruta/a/prezzio/src/mcp.js"] } } }
```

**opencode** (`opencode.json`)

```json
{ "mcp": { "prezzio": { "type": "local", "command": ["node", "/ruta/a/prezzio/src/mcp.js"] } } }
```

## Agentes que no pueden ejecutar un servidor local

- **Devin y otros agentes en la nube** trabajan en su propia máquina: apúntalos al repositorio y a `AGENTS.md`, y ejecutan la línea de comandos allí. No pueden llegar a un servidor de tu computadora.
- **ChatGPT** se conecta a servidores remotos (HTTPS), no a un proceso de tu máquina. Usar prezzio ahí exige alojar el servidor en un lugar accesible, algo que este repositorio todavía no hace.

## Una conversación

> **Tú:** ¿Cuánto debo cobrar por mi café? El costo es $1.50; creo que la gente paga entre $3 y $8.
>
> **Agente** (llama a `price_sweep` con esos supuestos): *Con tus supuestos ($3-$8, costo $1.50), el ingreso tiene su máximo a $4.00 y la ganancia a $4.75, donde compra cerca del 65% de los clientes. El mejor precio por ganancia se mueve con el rango que supongas, así que probaría $4 y $5 con clientes reales antes de elegir.*

Si no le hubieras dado el rango, el agente debería haberlo preguntado primero.
