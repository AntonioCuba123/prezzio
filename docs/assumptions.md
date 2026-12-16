# Supuestos

Los clientes son sintéticos: cada resultado descansa en supuestos que tú haces. Esta tabla dice, para cada comando, cuál importa más y cómo contrastarlo con el mundo real.

| Comando | Qué estás suponiendo | Cómo verificarlo con clientes reales |
|---|---|---|
| `prezzio 49`, `prezzio sweep` | Cuánto están dispuestos a pagar los clientes (`--wtp`, $30–$80 por defecto) | Pregunta qué pagan hoy y qué pagarían; o compáralo con una conversión real (`prezzio check`) |
| `--wtp-grid` | Que uno de tus escenarios contiene el rango real de WTP | Mira qué precio aguanta en todos los escenarios y prueba ese precio |
| `prezzio experiment` | Que tu supuesto de WTP es el mercado real: mide el costo y la velocidad de probar precios en ese mercado | Córrelo con un `--wtp` más estrecho y uno más ancho y mira si cambia la conclusión (visitantes necesarios, mejor método) |
| `prezzio learn` | Que un solo multiplicador sobre todo el WTP explica tus resultados reales, y que el ancho del supuesto inicial (`--prior-sd`) dice qué tan inseguro estabas | La verificación de ajuste por resultado; añade resultados a otros precios y mira si la forma sigue encajando |
| `--wtp-file`, `prezzio survey` | Que la gente responde una encuesta como compraría | Compara la conversión simulada con una real (`prezzio check`) |
| `--distribution`, segmentos | La forma del WTP (sesgada) y el peso de cada segmento | Tamaños de segmento a partir de tus propios clientes; compara por segmento |
| `--features`, `--feature-weights`, `--must-have` | Qué funcionalidades necesitan los clientes, cuánto pesa cada una y cuáles son indispensables | Pregunta qué funcionalidad haría que no compren; mira qué funcionalidades usan de verdad las pruebas |
| `prezzio impact` | Los mismos pesos e indispensables, aplicados a un cambio a la vez | Construye la versión más barata de la funcionalidad principal y mídela |
| `--switching-cost`, `--incumbent-share`, `--incumbent-price` | Cuántos usan una alternativa, cuánto les cuesta cambiarse y cuánto le pagan | Pregunta a los usuarios actuales; lee el precio real de la alternativa |
| `--churn`, `--horizon`, `--discount`, `--cac` (y, opcionalmente, `--churn-slope` con `--churn-ref-price`) | Un abandono mensual, constante salvo que des una pendiente, los meses que cuentas y lo que cuesta ganar a un comprador | Tus propios datos de retención o un piloto temprano; tu gasto real de marketing por comprador |
| `tools/anchors` | Que los precios de góndola de productos comparables son un ancla razonable | Son lo que cobran los vendedores, no lo que los compradores están dispuestos a pagar: confírmalo con clientes |
| Cualquier comando | Que las simplificaciones del modelo no importan ([Límites](limitations.md)) | Una pequeña prueba real de precio |

Una regla útil: si el mejor precio cambia mucho al cambiar un supuesto, no decidas con el simulador. Úsalo para elegir dos o tres precios y pruébalos.
