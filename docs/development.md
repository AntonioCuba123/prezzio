# Desarrollo

# Ejemplos

```bash
node examples/price-validation.js   # validación de un precio
node examples/features-test.js      # comparación de funcionalidades
node examples/quick-validation.js   # varios precios con quickValidate
node examples/retention-model.js    # satisfacción y retención
node test-heterogeneous.js          # tipos de usuario heterogéneos (script aparte)
```

# Pruebas

```bash
npm test
```

Comprueba la forma del resultado; que el PMF promedio ronda el 60% a $50, el 100% a $5 y cerca del 0% a $99, y que **nunca sube cuando sube el precio** (promediando muchas corridas para no depender del azar); que la misma semilla reproduce el resultado; que las funcionalidades afectan el PMF (más funcionalidades nunca lo bajan; exigir más cobertura nunca lo sube); que el rango de WTP se respeta y se valida; que `no-buy` crece con el precio; que `qualityScore` se queda siempre entre 0 y 100; que el reparto de funcionalidades es uniforme; que el ingreso y la ganancia esperados cuadran; que el precio óptimo sube con el costo; que el barrido es reproducible y su curva de PMF nunca sube con el precio; que los datos de encuesta (lectura del CSV, remuestreo, línea de comandos) funcionan; y que las entradas inválidas (`price`, `numAgents`, `tolerance`, `unitCost`) se rechazan.

Además, `test/castellano.test.js` comprueba que con `--lang es` los resultados, los errores y las lecciones salen en castellano sin que el inglés cambie, y que `--format json` y `--format csv` nunca se traducen.
