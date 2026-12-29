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

El escenario `flood` dura 6 minutos: 2 normales, 2 de subida, 1 en máximo y 1 de bajada.

### 3. Comprobar Monitoreo

```bash
curl http://localhost:3002/monitoring-points/demo-point-1/status
```

Durante la subida y el máximo el nivel sube. En el pico debe estar cerca del **80 %**.

```bash
docker compose logs -f monitoring
```

### 4. Comprobar RabbitMQ

Abre `http://localhost:15672` (credenciales de `RABBITMQ_USER` y `RABBITMQ_PASSWORD` del `.env`).

En **Queues**, `alerts.LecturaRegistrada` y `ai.LecturaRegistrada` deben recibir mensajes y vaciarse solas. Al final deben quedar en 0.

### 5. Comprobar Alertas e IA

```bash
docker compose logs -f alerts
docker compose logs -f ai
```

Alertas registra las lecturas y reacciona al nivel alto. La IA marca el agua alta como anómala cerca del 80 %.

### 6. Volver al escenario normal

```powershell
$env:SIM_SCENARIO="normal"; docker compose up -d --force-recreate simulator
```

### Resultado esperado

- Monitoreo recibió y guardó lecturas durante todo el escenario.
- Las colas de RabbitMQ recibieron mensajes y quedaron vacías.
- Alertas registró las lecturas y reaccionó al nivel alto.
- La IA marcó como anómalo el agua alta, cerca del 80 % en el pico.
