# Lecturas de los sensores

Formato del mensaje MQTT que envía el simulador (más adelante, el ESP32) y que recibe Monitoreo.

## Tópico

`centinela/points/{pointId}/readings`

La casa va en el tópico (`pointId`), no en el cuerpo.

## Cuerpo

Un JSON con estos cuatro campos:

| Campo | Tipo | Qué es |
| --- | --- | --- |
| `sensorId` | texto | Identificador del sensor, por ejemplo `inclination-sensor-1` |
| `type` | texto | Tipo de medición (ver la tabla siguiente) |
| `value` | número | Valor medido, en la unidad de su tipo |
| `timestamp` | texto | Fecha y hora de la lectura, en ISO 8601 y UTC, por ejemplo `2026-12-23T15:00:00.000Z` |

## Tipos de medición

| type | Medición | Unidad | Límite medio | Límite alto |
| --- | --- | --- | --- | --- |
| `inclination` | Inclinación | Grados | 0,3 | 0,6 |
| `crack` | Fisura | Milímetros | 1 | 5 |
| `soil_moisture` | Humedad del suelo | Porcentaje de saturación | 80 | 90 |
| `rain` | Lluvia | Milímetros acumulados en una hora | 20 | 28 |
| `water_level` | Nivel de agua | Metros | 50 % | 70 % |

- Hoy solo hay ejemplos de `inclination` y `crack`. Los otros tres todavía no se envían ni se aceptan.
- Los límites son de ejemplo, por validar con un experto. Por ahora son solo documentación; los usará el servicio de Alertas.
- En `inclination` el signo indica el sentido, y el límite se compara sin signo.
- Los límites de `water_level` son un porcentaje de la altura de desborde, aunque el sensor envía metros.

## Ejemplos y pruebas

Cada archivo de `examples/` es el cuerpo exacto de un mensaje y se llama igual que su `type`. Los usan estas pruebas:

- Monitoreo: `services/monitoring/src/interfaces/mqtt/reading.contract.spec.ts` comprueba que cada ejemplo se recibe y se guarda.
- Simulador: `simulator/tests/test_readings_contract.py` comprueba que el simulador arma el mismo mensaje.
