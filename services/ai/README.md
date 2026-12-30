# Servicio de IA

Servicio en Python con FastAPI. Hoy hace una cosa: **detectar lecturas anómalas** (HU-08, tarea TG-20).
La búsqueda de incidentes parecidos (HU-09) todavía no está implementada.

La IA solo evalúa. No cambia el nivel de riesgo ni envía avisos: eso lo decide el servicio de Alertas.

## Cómo funciona

Para cada tipo de sensor (`inclination`, `crack`, `soil_moisture`, `rain` y `water_level`) hay un
modelo **Isolation Forest** de scikit-learn. Cada modelo aprende cómo se ven las lecturas normales y
marca como anómala a la que queda muy lejos de ellas.

Como todavía no hay sensores reales, los modelos se entrenan al arrancar con **datos simulados**
(`app/infrastructure/ml/simulated_readings.py`). El entrenamiento tarda menos de un segundo.
Los rangos de la simulación son valores de ejemplo por validar con el equipo.

### Puntaje de anomalía

Va de 0 a 1. Cerca de 0,5 o menos es una lectura normal; mientras más se acerca a 1, más rara es.
`isAnomaly` es `true` cuando el puntaje pasa el corte que calculó el modelo al entrenar.

### Con y sin línea base

| La petición trae | Qué se juzga | Qué detecta |
| --- | --- | --- |
| `value` y `deviation` | El valor y su diferencia con la línea base de la vivienda | Lecturas fuera del patrón de esa vivienda |
| Solo `value` | Únicamente el valor (la vivienda aún toma su línea base) | Valores fuera del rango normal del sensor. No ve desvíos pequeños dentro de ese rango |

## Endpoint

`POST /anomalies/evaluate`

```json
{ "type": "soil_moisture", "value": 95.0, "deviation": 50.0 }
```

`deviation` es opcional: se omite o va `null` mientras se toma la línea base.

Respuesta:

```json
{ "type": "soil_moisture", "isAnomaly": true, "anomalyScore": 0.77 }
```

Responde `422` si el tipo no existe en Centinela o si `value` no es un número.

## Lecturas por RabbitMQ

Al arrancar, el servicio escucha la cola `ai.LecturaRegistrada` en un hilo aparte y evalúa cada lectura
apenas llega. El formato está en el [contrato de eventos](../../contracts/events/README.md).

- El resultado queda en el log: `docker compose logs -f ai`.
- Un `eventId` repetido se evalúa una sola vez (recuerda los últimos 10 000 mientras el servicio está encendido).
- Un mensaje mal formado se escribe en el log y se descarta.
- Si RabbitMQ no responde, reintenta cada 5 segundos.
- Sin la variable `RABBITMQ_URL` el servicio arranca, pero no lee eventos.

## Pruebas

```bash
cd services/ai
pip install -r requirements-dev.txt
python -m pytest
```

## Estructura (hexagonal)

| Capa | Archivo |
| --- | --- |
| Dominio | `app/domain/value_objects/` (`Reading`, `AnomalyScore`, `AnomalyEvaluation`, `MeasurementType`) |
| Puerto | `app/application/ports/anomaly_detector.py` |
| Caso de uso | `app/application/use_cases/detect_anomaly.py` |
| Adaptador de IA | `app/infrastructure/ml/isolation_forest_detector.py` |
| API | `app/interfaces/http/anomalies.py` |
| Entrada de eventos | `app/interfaces/messaging/reading_consumer.py` |

## Pendiente

- Publicar `RiesgoEvaluado` (con `isCritical`, `nearbyRainfall` y `nearbyEarthquake`).
- Entrenar con lecturas reales cuando existan.
