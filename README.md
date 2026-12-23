# Centinela

Tu casa te avisa. Centinela vigila las viviendas las 24 horas con sensores y una central en la casa, usa IA para detectar lecturas anormales y muestra el resultado en una barra de riesgo (bajo, medio o alto) con lo que hay que hacer. Cada alerta queda sellada en blockchain con fecha y hora.

> Proyecto final de Dispositivos Móviles · Ingeniería en Sistemas de Información · Universidad Central del Ecuador · Grupo 5

## Enfoque actual

Los avisos de riesgo llegan a la ciudad, no a cada casa, y el daño avanza sin que la familia lo note. Centinela cuida la seguridad de la vivienda ante deslizamientos, aluviones, inundaciones, desborde de ríos y alcantarillas, y obras cercanas.

Se trata de vender seguridad, no una app: sensores en la casa y un servicio que vigila y avisa cuando hay riesgo.

> Centinela avisa de un riesgo, pero no reemplaza el criterio de un profesional. Ante una emergencia, llamar al 911.

## Cómo funciona

1. **Instalar:** el residente se registra y pide la visita. Un técnico evalúa la casa, instala los sensores y la central, y la activa.
2. **Aprender:** se registran las primeras lecturas para conocer el comportamiento normal de la casa.
3. **Vigilar:** las lecturas se cruzan con la lluvia reciente (Open-Meteo), el historial de lluvias del INAMHI y los sismos del Instituto Geofísico.
4. **Evaluar:** la IA detecta anomalías y evalúa el riesgo.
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
| API Gateway y servicios | NestJS con TypeScript                                                            |
| Inteligencia artificial | Python con FastAPI (Isolation Forest y embeddings)                               |
| Mensajería              | RabbitMQ                                                                         |
| IoT                     | MQTT con Mosquitto; central de la casa: ESP32 con batería de respaldo            |
| Simulador               | Python                                                                           |
| Datos                   | PostgreSQL (Docker en local y Supabase en despliegue), Qdrant y Redis            |
| Datos externos          | INAMHI, Open-Meteo y scraping del Instituto Geofísico                            |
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
│   └── external-data/    # Datos externos
├── simulator/            # Simulador de sensores por MQTT (Python)
├── infra/                # Configuración de Mosquitto y PostgreSQL
├── mobile/               # App (React Native + Expo), en desarrollo
└── docker-compose.yml    # Entorno local con todos los servicios
```

## Documentación y enlaces

- [Documentación en Confluence](https://uce-team-ndyuvdu6.atlassian.net/wiki/spaces/TG/overview)
- [Arranque: cómo levantar el proyecto en local](https://uce-team-ndyuvdu6.atlassian.net/wiki/spaces/TG/pages/9437244/Arranque)
- [Contrato de eventos](https://uce-team-ndyuvdu6.atlassian.net/wiki/spaces/TG/pages/9207883/Contrato+de+eventos)
- Repositorio: https://github.com/DanielValenc/centinela_grupo5