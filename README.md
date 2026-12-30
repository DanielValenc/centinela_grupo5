# Centinela

Tu casa te avisa. Centinela vigila las viviendas las 24 horas con sensores y una central en la casa, usa IA para detectar lecturas anormales y muestra el resultado en una barra de riesgo (bajo, medio o alto) con lo que hay que hacer. Cada alerta queda sellada en blockchain con fecha y hora.

> Proyecto final de Dispositivos Móviles · Ingeniería en Sistemas de Información · Universidad Central del Ecuador · Grupo 5

**Demostración:** mira la [maqueta 3D](#maqueta-3d) y cómo ejecutarla.

## Enfoque actual

Los avisos de riesgo llegan a la ciudad, no a cada casa, y el daño avanza sin que la familia lo note. Centinela cuida la seguridad de la vivienda ante deslizamientos, aluviones, inundaciones, desborde de ríos y alcantarillas, y obras cercanas.

Se trata de vender seguridad, no una app: sensores en la casa y un servicio que vigila y avisa cuando hay riesgo.

> Centinela avisa de un riesgo, pero no reemplaza el criterio de un profesional. Ante una emergencia, llamar al 911.

## Cómo funciona

1. **Instalar:** el residente se registra y pide la visita. Un técnico evalúa la casa, instala los sensores y la central, y la activa.
2. **Aprender:** se registran las primeras lecturas para conocer el comportamiento normal de la casa.
3. **Vigilar:** las lecturas se cruzan con la lluvia reciente (Open-Meteo), el historial de lluvias del INAMHI y los sismos del Instituto Geofísico.
4. **Evaluar:** la IA detecta anomalías y Alertas decide el nivel de riesgo.
5. **Alertar:** avisa la app y suena la sirena de la casa, aunque no haya internet.
6. **Respaldar:** la alerta se sella en blockchain.

## Sensores

Los sensores se compran, no se fabrican. Para la demostración se usan una maqueta y un simulador de lecturas.

| Sensor            | Dónde va                 | Qué detecta                     |
| ----------------- | ------------------------ | ------------------------------- |
| Inclinación       | Muro o talud             | Deslizamiento y efecto de obras |
| Fisura            | Pared                    | Una grieta que crece            |
| Humedad del suelo | Ladera                   | Suelo saturado                  |
| Lluvia            | Techo o quebrada         | Lluvia intensa                  |
| Nivel de agua     | Quebrada, río o sumidero | Crecida y desborde              |

## Barra de riesgo

| Nivel            | Qué hace la familia                       |
| ---------------- | ----------------------------------------- |
| **Riesgo bajo**  | No hay que hacer nada.                    |
| **Riesgo medio** | Estar atenta; se avisa al residente.      |
| **Riesgo alto**  | Salir a un lugar seguro y llamar al 911.  |

## Roles del sistema

La app adapta su contenido según quién la usa.

| Rol           | Qué hace en Centinela                                                                                                            |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| **Residente** | Se registra, ve solo su casa y recibe los avisos y las alertas.                                                                  |
| **Técnico**   | Evalúa la casa, instala los sensores, la activa y hace las visitas que le asignan. Ve solo esas casas y no recibe las alertas.   |
| **Empresa**   | Es el administrador de la aplicación: ve todas las viviendas, crea las cuentas de los técnicos y asigna las visitas.             |

El administrador de conjunto queda para la segunda etapa.

## Stack tecnológico

| Capa                    | Tecnología                                                                       |
| ----------------------- | -------------------------------------------------------------------------------- |
| App                     | React Native, Expo y TypeScript (escritorio, Android e iOS; primero escritorio)  |
| Diseño del front        | Atomic Design e interfaz adaptativa (vista normal y simplificada)                |
| Arquitectura            | Microservicios, DDD y arquitectura hexagonal                                     |
| API Gateway y servicios | NestJS con TypeScript, salvo IA y Datos externos                                 |
| Inteligencia artificial | Python con FastAPI (Isolation Forest y embeddings)                               |
| Mensajería              | RabbitMQ                                                                         |
| IoT                     | MQTT con Mosquitto; central de la casa: ESP32 con batería de respaldo            |
| Simulador               | Python                                                                           |
| Datos                   | PostgreSQL (Docker en local y Supabase en despliegue), Qdrant y Redis            |
| Datos externos          | Python con FastAPI: INAMHI, Open-Meteo y scraping del Instituto Geofísico        |
| Blockchain              | Solidity en Polygon Amoy                                                         |
| Analítica               | PostHog                                                                          |
| Calidad y despliegue    | GitHub Actions, SonarQube, Docker y Azure Container Apps (Heroku de respaldo)    |

Detalle y justificación de cada decisión: [Stack tecnológico](https://uce-team-ndyuvdu6.atlassian.net/wiki/spaces/TG/pages/9437204/Stack+tecnol+gico)

## Arquitectura de microservicios

Un microservicio por contexto DDD, cada uno con arquitectura hexagonal por dentro. La app solo habla con el API Gateway.

| Servicio       | Responsabilidad                                                              |
| -------------- | ---------------------------------------------------------------------------- |
| API Gateway    | Recibe las peticiones de la app y las enruta                                 |
| Usuarios       | Perfil, rol y vista por edad                                                 |
| Monitoreo      | Viviendas, sensores, línea base y recepción de lecturas                      |
| IA             | Detección de anomalías y búsqueda de incidentes parecidos                    |
| Alertas        | Nivel de riesgo bajo, medio y alto, y notificaciones                         |
| Inspección     | Visitas del técnico                                                          |
| Evidencia      | Hash, sello de cada alerta en blockchain, verificación y reporte             |
| Datos externos | Lluvia histórica (INAMHI), lluvia reciente (Open-Meteo) y sismos (Instituto Geofísico) |

Los servicios se comunican por HTTPS/REST (app y Gateway), eventos en RabbitMQ y lecturas MQTT de la central de la casa. Cada servicio tiene su propio esquema en PostgreSQL.

Diagrama, eventos y reglas de comunicación: [Arquitectura de microservicios](https://uce-team-ndyuvdu6.atlassian.net/wiki/spaces/TG/pages/9437224/Arquitectura+de+microservicios)

## Diseño y prototipo

- [Prototipo en Figma (121 pantallas por rol)](https://www.figma.com/design/ty58pEW1ypdYkEpGQMfI98)
- [Mapa de flujo de pantallas (FigJam)](https://www.figma.com/board/GlBaroWTMMr8eogBffNpgg)
- [Diagrama de stack (FigJam)](https://www.figma.com/board/JlhBuhHQDa6XwFjMBlz5sk)
- [Diagrama de arquitectura (FigJam)](https://www.figma.com/board/uEA0J1ozSkM51tIGqqtuwX)

## Equipo (Grupo 5)

| Integrante      | GitHub                                              | Correo                 |
| --------------- | --------------------------------------------------- | ---------------------- |
| Nicolás Caiza   | [Wotklaus](https://github.com/Wotklaus)             | nacaizag@uce.edu.ec    |
| Karen García    | [KarenGarciaDev](https://github.com/KarenGarciaDev) | kagarciab@uce.edu.ec   |
| Daniel Valencia | [DanielValenc](https://github.com/DanielValenc)     | devalenciat@uce.edu.ec |
| Jair Folleco    | [Jettro12](https://github.com/Jettro12)             | jffolleco@uce.edu.ec   |

## Flujo de ramas

```
feature/*  →  dev  →  QA  →  main
```

| Rama        | Uso                                                                        | Qué se ejecuta    |
| ----------- | -------------------------------------------------------------------------- | ----------------- |
| `feature/*` | Trabajo de cada tarea, creada desde `dev` (por ejemplo `feature/TG-19-datos-externos`) | —                 |
| `dev`       | Integración de las funcionalidades terminadas                              | Pruebas unitarias |
| `QA`        | Revisión de calidad antes de liberar                                       | SonarQube         |
| `main`      | Versión estable                                                            | Despliegue        |

Todo cambio entra por Pull Request y enlaza su ticket de Jira (por ejemplo, `TG-19`). Nadie hace commit directo a `dev`, `QA` ni `main`.

## Cómo levantar el proyecto

Todo corre en Docker: no hace falta instalar Node, Python ni PostgreSQL. Ejecuta los comandos en la raíz del repositorio.

### Qué necesitas

- Git.
- Docker con Docker Compose, abierto y funcionando.

### Primera vez

1. Clona la rama `dev`:

   ```bash
   git clone -b dev https://github.com/DanielValenc/centinela_grupo5.git
   cd centinela_grupo5
   ```

2. Copia `.env.example` como `.env`:

   ```bash
   cp .env.example .env
   ```

   En CMD de Windows usa `copy .env.example .env`.

3. Levanta todo:

   ```bash
   docker compose --progress quiet up -d --build
   ```

   La primera vez tarda y casi no muestra texto. Es normal: está descargando y construyendo.

El archivo `.env` no se sube al repo. Las claves de `.env.example` son solo para desarrollo: no las uses en un servidor real.

### Cómo comprobar que funciona

1. Mira el estado de los contenedores:

   ```bash
   docker compose ps
   ```

   PostgreSQL, Redis, RabbitMQ, Qdrant y Mosquitto deben decir `healthy`. Los demás deben decir `Up`.

2. Abre http://localhost:3002/health en el navegador. Debe responder:

   ```json
   {"status":"ok","service":"monitoring"}
   ```

3. Mira los avisos del simulador:

   ```bash
   docker compose logs simulator
   ```

   Debe aparecer `Conectado al broker MQTT`. Antes puede salir un aviso de lecturas en espera: es normal.

### Escenarios del simulador

La variable `SIM_SCENARIO` elige qué lecturas se simulan. Es opcional: si no está en tu `.env`, usa `normal`.

| Valor    | Qué simula                                                                    |
| -------- | ----------------------------------------------------------------------------- |
| `normal` | Los cinco sensores se quedan en su valor normal.                              |
| `flood`  | Inundación: suben la lluvia y el nivel de agua, y luego vuelven a lo normal.  |

`flood` dura 6 minutos: 2 normales, 2 de subida, 1 en el máximo y 1 de bajada. Después se queda en normal. Para usarlo, pon `SIM_SCENARIO=flood` en tu `.env` y vuelve a crear el simulador:

```bash
docker compose up -d --build --force-recreate simulator
```

Ese mismo comando lo empieza de nuevo.

### Maqueta 3D

Vista en el navegador que hace de sensores y muestra qué pasa en una inundación y en un deslizamiento, con casas
que tienen Centinela y casas que no. Envía sus lecturas por MQTT y Monitoreo las guarda.

#### Qué necesitas

- Docker abierto y el archivo `.env` de la carpeta principal (ver [Cómo levantar el proyecto](#cómo-levantar-el-proyecto)).
- [Node.js](https://nodejs.org) 20 o superior. El resto del proyecto corre en Docker, pero la maqueta usa Node.
- Un navegador actual.

#### Ejecutarla

1. En la carpeta principal del proyecto, levanta los servicios y apaga el simulador para no mezclar datos:

   ```bash
   docker compose up -d --build
   docker compose stop simulator
   ```

2. Entra en la carpeta de la maqueta, instala (solo la primera vez) y enciéndela:

   ```bash
   cd maqueta-3d
   npm install
   npm start
   ```

3. Cuando diga `Maqueta en http://localhost:5180`, abre esa dirección.

#### Usarla

1. Elige **Junto a la quebrada** o **En ladera**, y 1 o 2 pisos.
2. Pulsa **▶ Simular tormenta**, o **Probar a mano** y mueve los sensores.
3. Gira con el mouse, acerca con la rueda y pulsa una casa para ver su dueño y sus sensores.

Deja abierta una sola pestaña de la maqueta: dos a la vez envían datos mezclados.

#### Ver los datos que llegan

- Guardados en Monitoreo: http://localhost:3002/monitoring-points/demo-point-1/status?limit=5
  (María; `demo-point-2` Carlos, `demo-point-3` Lucía, `demo-point-4` Rosa).
- En vivo por MQTT, desde la carpeta principal:

  ```bash
  docker compose exec mosquitto sh -c 'mosquitto_sub -v -u $MONITORING_MQTT_USERNAME -P $MONITORING_MQTT_PASSWORD -t centinela/points/+/readings'
  ```

#### Apagarla

`Ctrl + C` en la terminal de la maqueta. Para volver a usar el proyecto con el simulador: `docker compose start simulator`.

#### Si algo falla

| Qué pasa | Qué hacer |
|---|---|
| `EADDRINUSE` al encender | Ya hay una maqueta abierta en otra terminal: apágala con `Ctrl + C` |
| "No hay conexión con Monitoreo" | Abre Docker y ejecuta `docker compose up -d` |
| "sin conexión con Mosquitto" | Revisa que exista el `.env` y que `mosquitto` esté encendido |

La alarma y los colores son de demostración: el sistema todavía no calcula el riesgo. Más detalle en
[maqueta-3d/README.md](maqueta-3d/README.md).

### Servicios y puertos

Los servicios con ruta `/health` se comprueban en `http://localhost:PUERTO/health`.

| Servicio en Docker | Qué es                          | Puerto                      | `/health` |
| ------------------ | ------------------------------- | --------------------------- | --------- |
| `gateway`          | API Gateway                     | 3000                        | Sí        |
| `users`            | Usuarios                        | 3001                        | Sí        |
| `monitoring`       | Monitoreo                       | 3002                        | Sí        |
| `alerts`           | Alertas                         | 3003                        | Sí        |
| `inspection`       | Inspección                      | 3004                        | Sí        |
| `evidence`         | Evidencia                       | 3005                        | Sí        |
| `external-data`    | Datos externos                  | 3006                        | Sí        |
| `ai`               | IA                              | 8000                        | Sí        |
| `simulator`        | Simulador de sensores           | Ninguno                     | No        |
| `postgres`         | Base de datos PostgreSQL        | 5432                        | No        |
| `redis`            | Redis                           | 6379                        | No        |
| `rabbitmq`         | Mensajería y su panel web       | 5672 y 15672 (panel)        | No        |
| `qdrant`           | Base de datos vectorial         | 6333                        | No        |
| `mosquitto`        | Broker MQTT                     | 1883                        | No        |

### Si ya tenías el proyecto de antes

1. Compara tu `.env` con `.env.example` y agrega las variables que falten. Si no tienes `.env`, créalo como en la primera vez. Para revisar que no falte ninguna:

   ```bash
   docker compose config --quiet
   ```

   Si no muestra nada, está completo. Si falta alguna, dice el nombre de una; repite hasta que no muestre nada.

2. Si ya tenías datos de PostgreSQL, crea los usuarios de los servicios. Solo hace falta una vez y no borra lecturas:

   ```bash
   docker compose up -d --wait postgres
   docker compose exec postgres bash /docker-entrypoint-initdb.d/02-service-users.sh
   ```

   Al final debe decir `Usuarios listos`.

3. Levanta todo:

   ```bash
   docker compose --progress quiet up -d --build
   ```

### Si cambias una clave

Primero cambia la clave en tu `.env`. Lo que sigue depende de cuál sea. No uses `docker compose restart`: no lee los cambios del `.env`.

**MQTT** (`MONITORING_MQTT_PASSWORD` y `SIMULATOR_MQTT_PASSWORD`). Mosquitto crea sus usuarios cada vez que arranca. Basta con:

```bash
docker compose up -d
```

**Servicios en PostgreSQL** (las que terminan en `_DB_PASSWORD`). La clave vive en la base, así que también hay que cambiarla ahí:

```bash
docker compose up -d --wait postgres
docker compose exec postgres bash /docker-entrypoint-initdb.d/02-service-users.sh
docker compose up -d
```

**Administrador de PostgreSQL** (`POSTGRES_PASSWORD`). El `.env` solo se usa al crear la base. Si ya existe, cambia la clave dentro de ella:

```bash
docker compose exec postgres psql -U centinela -d centinela
```

Escribe `\password`, pon dos veces la misma clave que dejaste en el `.env` y sal con `\q`. Luego ejecuta `docker compose up -d`. Los servicios no usan esta clave. No cambies `POSTGRES_USER` si la base ya existe: ese usuario nuevo no estaría creado.

**RabbitMQ** (`RABBITMQ_PASSWORD`). RabbitMQ solo lee la clave cuando empieza sin datos. Este comando lo crea vacío, con la clave nueva:

```bash
docker compose up -d --renew-anon-volumes
```

Se pierden los mensajes que RabbitMQ tenga pendientes. PostgreSQL y Qdrant conservan sus datos. Usa solo letras, números, guion y guion bajo, porque la clave va dentro de una URL.

### Cómo detenerlo

```bash
docker compose down
```

Esto borra los contenedores, pero conserva los datos de PostgreSQL y Qdrant.

> **Cuidado:** `docker compose down -v` también borra los datos, incluidas todas las lecturas. No se pueden recuperar.

### Problemas comunes

**Falta una variable en `.env`**

- Qué se ve: `required variable ... is missing a value: cópiala de .env.example a tu .env`.
- Causa: `.env` no existe, o la variable no está o está vacía.
- Qué hacer: copia esa línea de `.env.example` a tu `.env` y vuelve a levantar.

**Un puerto está ocupado**

- Qué se ve: un error con `port is already allocated` o `address already in use`.
- Causa: otro programa o contenedor ya usa ese puerto. Pasa mucho con el 5432, si tienes PostgreSQL instalado.
- Qué hacer: cierra ese programa. Con `docker ps` ves si es otro contenedor. Si no puedes cerrarlo, cambia en `docker-compose.yml` solo el número de la izquierda, por ejemplo `"5433:5432"`, y no subas ese cambio.

**Mosquitto no arranca después de `docker compose restart`**

- Causa: `restart` reinicia el contenedor viejo, sin aplicar los cambios de `docker-compose.yml` ni del `.env`. Si ese contenedor es de antes de que Mosquitto pidiera clave, no tiene los archivos de usuarios que ahora necesita.
- Qué hacer: ejecuta `docker compose up -d`, que lo vuelve a crear. Si sigue sin arrancar, `docker compose logs mosquitto` dice el motivo.

## Estructura del repositorio

```
centinela_grupo5/
├── services/             # Microservicios
│   ├── gateway/          # API Gateway (NestJS)
│   ├── users/            # Usuarios (NestJS)
│   ├── monitoring/       # Monitoreo (NestJS)
│   ├── ai/               # IA (Python + FastAPI)
│   ├── alerts/           # Alertas (NestJS)
│   ├── inspection/       # Inspección (NestJS)
│   ├── evidence/         # Evidencia (NestJS)
│   └── external-data/    # Datos externos (Python + FastAPI)
├── contracts/            # Formato y ejemplos de los mensajes compartidos
├── simulator/            # Simulador de sensores por MQTT (Python)
├── maqueta-3d/           # Maqueta 3D en el navegador (Node + Three.js)
├── infra/                # Configuración de Mosquitto y PostgreSQL
├── mobile/               # App (React Native + Expo), en desarrollo
└── docker-compose.yml    # Entorno local con todos los servicios
```

## Documentación y enlaces

- [Documentación en Confluence](https://uce-team-ndyuvdu6.atlassian.net/wiki/spaces/TG/overview)
- [Arranque: cómo levantar el proyecto en local](https://uce-team-ndyuvdu6.atlassian.net/wiki/spaces/TG/pages/9437244/Arranque)
- [Contrato de eventos](https://uce-team-ndyuvdu6.atlassian.net/wiki/spaces/TG/pages/9207883/Contrato+de+eventos)
- Repositorio: https://github.com/DanielValenc/centinela_grupo5
