# Eventos entre servicios

Formato de los eventos que viajan por RabbitMQ entre los servicios.

Monitoreo ya publica `LecturaRegistrada` y Alertas ya la lee. La IA todavía no.

## Reglas para todos los eventos

- `eventId` es un UUID. Si el mismo evento se reenvía, conserva su `eventId`, y quien lo recibe lo procesa una sola vez.
- Las fechas van en ISO 8601 y en UTC.
- Los campos van en inglés y en camelCase. Los nombres de los eventos van en español.

## LecturaRegistrada

La publica Monitoreo por cada lectura guardada. La reciben Alertas e IA.

### RabbitMQ

| Elemento | Valor |
| --- | --- |
| Exchange | `LecturaRegistrada`, de tipo fanout y durable |
| Cola de Alertas | `alerts.LecturaRegistrada`, durable |
| Cola de IA | `ai.LecturaRegistrada`, durable |

- Son dos colas para que cada servicio reciba su propia copia.
- Los mensajes son persistentes y llevan el `eventId` como `messageId`.

### Campos

| Campo | Tipo | Qué es |
| --- | --- | --- |
| `eventId` | texto | UUID del evento |
| `pointId` | texto | Vivienda |
| `sensorId` | texto | Sensor que tomó la lectura |
| `type` | texto | Tipo de medición (ver la tabla siguiente) |
| `value` | número | Valor, en la unidad de `unit` |
| `unit` | texto | Unidad del valor |
| `deviation` | número o null | Valor menos la línea base, con signo y en la unidad de `unit`. Va en null mientras no exista la línea base |
| `timestamp` | texto | Fecha y hora de la lectura, no la del envío |

### Unidades

| type | unit | Qué mide el valor |
| --- | --- | --- |
| `inclination` | `deg` | Grados |
| `crack` | `mm` | Milímetros |
| `soil_moisture` | `%` | Porcentaje de saturación |
| `rain` | `mm` | Milímetros acumulados en una hora |
| `water_level` | `%` | Porcentaje de la altura de desborde |

### Diferencia con las lecturas por MQTT

En las [lecturas por MQTT](../readings/README.md), el sensor envía el nivel de agua en metros. En este evento va en porcentaje de la altura de desborde, redondeado a 2 decimales.

Por ejemplo, 0,8 metros con una altura de desborde de 2 metros es 40 %.

### Ejemplo

[examples/lectura-registrada.json](examples/lectura-registrada.json)
