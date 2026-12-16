# Testigo

Sistema de monitoreo estructural para las obras del Metro de Quito. Sensores y una app móvil vigilan estaciones, túneles y casas vecinas a la obra, avisan con un semáforo de riesgo y dejan evidencia inalterable. Objetivo: evitar el próximo Solanda.

> Proyecto final de Dispositivos Móviles · Ingeniería en Sistemas de Información · Universidad Central del Ecuador · Grupo 5

## Enfoque actual

Desde 2017, cientos de viviendas de Solanda (sur de Quito) presentan fisuras y hundimientos que sus moradores atribuyen al Metro. Sin un registro del estado de las estructuras antes de la obra ni mediciones continuas, la causa del daño queda abierta a disputa durante años.

Testigo mide antes, durante y después de la excavación:

1. **Antes:** se registra la línea base de cada punto monitoreado.
2. **Durante:** las lecturas de los sensores se analizan en tiempo real y se contrastan con lluvias y sismos.
3. **Después:** cada lectura e inspección queda sellada en blockchain como evidencia verificable.

La app traduce los datos en un semáforo de riesgo con tres estados, con alertas push:

| Estado             | Significado                                    |
| ------------------ | ---------------------------------------------- |
| **Estable**        | Las lecturas están dentro de lo esperado.      |
| **En observación** | Hay cambios que requieren seguimiento.         |
| **Crítico**        | Hay un riesgo que requiere atención inmediata. |

> Testigo orienta; no reemplaza la inspección de un profesional ni determina la causa de un daño. Ante una emergencia, llamar al 911.

## Roles del sistema

La app adapta su contenido según quién la usa. Hay tres roles:

| Rol                     | Qué hace en Testigo                                                                       |
| ----------------------- | ----------------------------------------------------------------------------------------- |
| **Vecino**              | Consulta el estado (semáforo) de su vivienda y recibe alertas.                            |
| **Inspector**           | Registra inspecciones en campo y deja evidencia de lo observado.                          |
| **Responsable de obra** | Sigue el estado de estaciones, túneles y puntos monitoreados, y recibe alertas de riesgo. |

## Stack tecnológico

| Capa                    | Tecnología                                                |
| ----------------------- | --------------------------------------------------------- |
| App móvil               | React Native, Expo y TypeScript (Android, iOS y web)      |
| API Gateway y servicios | NestJS con TypeScript                                     |
| Inteligencia artificial | Python con FastAPI (Isolation Forest y embeddings)        |
| Mensajería              | RabbitMQ                                                  |
| IoT                     | Broker MQTT; sensores comerciales y simulador de lecturas |
| Datos                   | PostgreSQL en Supabase, Qdrant (base vectorial) y Redis   |
| Datos externos          | Scraping y APIs del INAMHI y del Instituto Geofísico      |
| Blockchain              | Solidity en Polygon Amoy                                  |
| Analítica               | PostHog                                                   |
| Calidad y despliegue    | GitHub Actions, SonarQube, Docker y Azure Container Apps  |

Detalle y justificación de cada decisión: [Stack tecnológico](https://uce-team-ndyuvdu6.atlassian.net/wiki/spaces/TG/pages/9437204/Stack+tecnol+gico)

## Arquitectura de microservicios

Un microservicio por contexto DDD, cada uno con arquitectura hexagonal por dentro. La app solo habla con el API Gateway.

| Servicio       | Responsabilidad                                           |
| -------------- | --------------------------------------------------------- |
| API Gateway    | Recibe las peticiones de la app y las enruta              |
| Usuarios       | Perfil, rol y vista adaptativa por edad                   |
| Monitoreo      | Puntos monitoreados, línea base e ingesta de lecturas     |
| IA             | Detección de anomalías y búsqueda de incidentes parecidos |
| Alertas        | Semáforo de riesgo y notificaciones                       |
| Inspección     | Registro de inspecciones en campo                         |
| Evidencia      | Hash, sello en blockchain, verificación y reporte         |
| Datos externos | Lluvias (INAMHI) y sismos (Instituto Geofísico)           |

Los servicios se comunican por HTTPS/REST (app y Gateway), eventos en RabbitMQ y lecturas MQTT de los sensores. Cada servicio tiene su propio esquema en PostgreSQL.

Diagrama, eventos y reglas de comunicación: [Arquitectura de microservicios](https://uce-team-ndyuvdu6.atlassian.net/wiki/spaces/TG/pages/9437224/Arquitectura+de+microservicios)

## Diseño y prototipo

- [Mapa de flujo de pantallas por rol (FigJam)](https://www.figma.com/board/aiAKPudug6cHidpV5Ma31L/Testigo---Mapa-de-flujo?node-id=0-1&t=18xZBkxi2is80wrw-1)
- [Figma de presentación y prototipo](https://www.figma.com/design/oW599FnetdxhJxQJX4kKMW/Testigo---Presentaci%C3%B3n-y-prototipo?node-id=0-1&t=OwJnlRKdu3InWTaX-1)
- [Carpeta Testigo en Figma](https://www.figma.com/files/team/1697471379641808072/folder/709672194?fuid=1697469381289574558)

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

| Rama        | Uso                                                                                       | Qué se ejecuta    |
| ----------- | ----------------------------------------------------------------------------------------- | ----------------- |
| `feature/*` | Trabajo de cada tarea, creada desde `dev` (por ejemplo `feature/TG-31-actualizar-readme`) | —                 |
| `dev`       | Integración de las funcionalidades terminadas                                             | Pruebas unitarias |
| `QA`        | Revisión de calidad antes de liberar                                                      | SonarQube         |
| `main`      | Versión estable                                                                           | Despliegue        |

Todo cambio entra por Pull Request y enlaza su ticket de Jira (por ejemplo, `TG-31`). Nadie hace commit directo a `dev`, `QA` ni `main`.

## Estructura del repositorio

```
testigo_grupo5/
├── app/          # App móvil (React Native + Expo)
├── backend/      # API Gateway y microservicios
├── blockchain/   # Contratos inteligentes (Solidity)
├── design/       # Diseño y prototipo
├── docs/         # Documentación
└── hardware/     # Maqueta, sensores comerciales y simulador de lecturas
```

Detalle de la estructura: [Estructura de carpetas](https://uce-team-ndyuvdu6.atlassian.net/wiki/x/boCN)

## Documentación y enlaces

- [Documentación en Confluence](https://uce-team-ndyuvdu6.atlassian.net/wiki/spaces/TG/overview)
- [Arranque: cómo levantar el proyecto en local](https://uce-team-ndyuvdu6.atlassian.net/wiki/spaces/TG/pages/9437244/Arranque)
- [Contrato de eventos](https://uce-team-ndyuvdu6.atlassian.net/wiki/spaces/TG/pages/9207883/Contrato+de+eventos)
- Repositorio: https://github.com/DanielValenc/testigo_grupo5
