## Probar el recorrido de una lectura

Demuestra que una lectura del sensor recorre:
**Simulador → MQTT → Monitoreo → RabbitMQ → Alertas e IA**.

Duración aproximada: 7 minutos. No uses `docker compose down -v` (borra los datos guardados).

### 1. Levantar el sistema

```bash
docker compose --progress quiet up -d --build
docker compose ps
```

Espera a que `postgres`, `rabbitmq`, `mosquitto`, `redis` y `qdrant` estén `healthy`, y el resto en `running`.

### 2. Iniciar la inundación

PowerShell:

```powershell
$env:SIM_SCENARIO="flood"; docker compose up -d --force-recreate simulator
```

Git Bash/WSL:

```bash
SIM_SCENARIO=flood docker compose up -d --force-recreate simulator
```

El escenario `flood` dura 6 minutos: 2 normales, 2 de subida, 1 en máximo y 1 de bajada. El simulador publica lecturas cada 2 s en MQTT.

### 3. Comprobar Monitoreo

```bash
curl http://localhost:3002/monitoring-points/demo-point-1/status
```

El endpoint devuelve las lecturas **en metros** (la base de datos guarda metros, por diseño). Durante la subida y el máximo el nivel de agua sube; en el pico debe alcanzar **alrededor de 1.6 m**.

```bash
docker compose logs -f monitoring
```

Deben aparecer lecturas recibidas y guardadas para `demo-point-1` cada pocos segundos.

> El endpoint de estado devuelve el nivel en **metros**. La conversión a porcentaje (`OverflowHeight`) se aplica al publicar el evento `LecturaRegistrada`, que es lo que reciben Alertas e IA. Por eso en los logs de Alertas/IA el `water_level` aparece en `%`.

### 4. Comprobar RabbitMQ

Abre `http://localhost:15672` (credenciales de `RABBITMQ_USER` y `RABBITMQ_PASSWORD` del `.env`).

En **Queues**, `alerts.LecturaRegistrada` y `ai.LecturaRegistrada` deben recibir mensajes y vaciarse solas. Al final deben quedar en 0.

### 5. Comprobar Alertas

PowerShell:

```powershell
docker compose logs alerts | Select-String "water_level"
```

Git Bash/WSL:

```bash
docker compose logs alerts | grep water_level
```

Deben aparecer líneas como:

```text
LOG [UpdateRiskLevelUseCase] Reading received: ... sensorId=water_level-sensor-1 type=water_level value=20.72 unit=% ...
```

El `water_level` llega en **porcentaje** (`unit=%`). La secuencia esperada durante el flood:

- **Normal** (primeros 2 min): ~18–22 %
- **Subida** (2 min): sube progresivamente desde ~20 % hasta ~80 %
- **Máximo** (1 min): se mantiene cerca del **80 %** (valores observados: 79–82 %)
- **Bajada** (1 min): desciende de vuelta a ~20 %

El pico debe estar **cerca del 80 %** en la fase de máximo (minuto 4–5 del flood).

### 6. Comprobar la IA

```bash
docker compose logs -f ai
```

La IA recibe las lecturas por `ai.LecturaRegistrada` y, durante la fase de máximo, **marca el agua alta como anómala**. Busca líneas como:

```text
Lectura evaluada: pointId='demo-point-1' sensorId='water_level-sensor-1' isAnomaly=True anomalyScore=0.7722
```

- En nivel normal: `isAnomaly=False` con `anomalyScore` ~0.48
- En el pico: `isAnomaly=True` con `anomalyScore` ~0.77–0.80

### 7. Volver al escenario normal

```powershell
$env:SIM_SCENARIO="normal"; docker compose up -d --force-recreate simulator
```

### Resultado esperado

- Monitoreo recibe y guarda las lecturas (endpoint devuelve nivel en metros, pico ~1.6 m).
- Las colas `alerts.LecturaRegistrada` y `ai.LecturaRegistrada` reciben y se vacían.
- Alertas registra las lecturas con `water_level` en porcentaje; el pico llega cerca del **80 %** (observado: ~82 %).
- La IA marca `water_level` como anómalo (`isAnomaly=True`) en la fase de máximo, con `anomalyScore` ~0.77–0.80.