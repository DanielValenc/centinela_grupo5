# Servicio de Datos externos

Servicio en Python con FastAPI. Hace una cosa: **traer los datos de lluvia y sismos** (HU-07,
tarea TG-42), guardarlos y avisar al resto del sistema.

No evalúa el riesgo ni envía avisos: solo entrega los datos.

## Fuentes

| Fuente | Qué entrega | Cuándo se consulta |
| --- | --- | --- |
| [Open-Meteo](https://open-meteo.com/en/docs) | Lluvia **estimada** de las últimas 24 horas completas en Iñaquito (mm) | Cada hora |
| [Instituto Geofísico (IG-EPN)](https://apps2.igepn.edu.ec/sismos/index2.html) | Últimos sismos publicados (scraping) | Cada hora |
| [INAMHI](https://www.datosabiertos.gob.ec/dataset/eaa8894f-68d1-4a15-80f8-1a6f528f946c/resource/98c77d18-e863-4e00-8a22-eb47f2981d9c/download/inamhi-precipitacion-2019diciembre.csv) | Historial **mensual** de lluvia de la estación M0024, Iñaquito (CSV publicado en 2019) | Una vez, al arrancar |

## Cómo funciona

1. Al arrancar prepara sus tablas. Si la base de datos no responde, reintenta a los 30 segundos.
2. Consulta las fuentes al arrancar y después cada hora.
3. Guarda en PostgreSQL (esquema `external_data`) los datos en `rainfall` y `earthquake` y, en la
   misma transacción, sus eventos en `pending_event`.
4. Publica en RabbitMQ los eventos pendientes y los marca como enviados cuando RabbitMQ confirma.
   Si no está disponible, reintenta cada 30 segundos.

Si una fuente falla, envía el **último dato guardado** con `isStale: true`. La otra fuente se
procesa igual.

## Evento `ClimaYSismos`

Se publica en la cola `ClimaYSismos`.

El `eventId` se genera a partir del contenido: el mismo dato repite identificador y no vuelve a
salir; un sismo corregido por el IG-EPN tiene uno nuevo y se envía otra vez. Quien lo recibe puede
descartar los repetidos por `eventId`.

```json
{
  "eventId": "7d1c…",
  "kind": "earthquake",
  "source": "…",
  "latitude": -0.18,
  "longitude": -78.48,
  "value": 3.4,
  "isEstimate": false,
  "isStale": false,
  "timestamp": "2026-12-27T15:00:00Z",
  "depthKm": 10.0
}
```

Los valores son de ejemplo. `kind` es `rainfall` o `earthquake`. `value` son los milímetros de
lluvia o la magnitud del sismo. `depthKm` solo va en los sismos.

## Variables de entorno

Están en `.env.example`: `PORT`, `POSTGRES_HOST`, `POSTGRES_PORT`, `POSTGRES_DB`, `POSTGRES_USER`,
`POSTGRES_PASSWORD`, `POSTGRES_SCHEMA` y `RABBITMQ_URL`. Con Docker ya las pone
`docker-compose.yml`.

## Cómo ejecutarlo

Desde la raíz del repositorio, con el `.env` creado como indica el README principal:

```bash
docker compose up -d --build external-data
```

Comprobar que responde: `GET http://localhost:3006/health`.

## Pruebas

```bash
cd services/external-data
pip install -r requirements-dev.txt
python -m pytest
```

No usan internet ni base de datos. Exigen al menos 70 % de cobertura.

## Estructura (hexagonal)

| Capa | Archivos |
| --- | --- |
| Dominio | `app/domain/` (`Rainfall`, `Earthquake`, evento `ClimaYSismos`, dato desactualizado) |
| Puertos | `app/application/ports/` |
| Casos de uso | `app/application/use_cases/fetch_rainfall_and_earthquakes.py` (consultar y enviar pendientes) |
| Fuentes | `app/infrastructure/sources/` |
| Base de datos | `app/infrastructure/persistence/` |
| Mensajería | `app/infrastructure/messaging/` |
| Tarea cada hora | `app/infrastructure/scheduling/hourly_worker.py` |
| API | `app/interfaces/http/health.py` |

## Pendiente

- La lluvia se consulta solo para Iñaquito, no para la ubicación de cada vivienda.
- Este servicio todavía no escucha los eventos de viviendas.
