# Monitoreo

Recibe las lecturas de los sensores por MQTT, las guarda en PostgreSQL y expone su estado en el puerto 3002.

## RabbitMQ

`RabbitMqEventPublisher` envía los eventos del servicio. Usa la variable `RABBITMQ_URL`.

| Exchange | Tipo | Colas |
| --- | --- | --- |
| `LecturaRegistrada` | `fanout` | `alerts.LecturaRegistrada` y `ai.LecturaRegistrada` |

- Los mensajes son persistentes, se confirman y llevan el `eventId` como `messageId`.
- Si RabbitMQ no está disponible, el servicio arranca igual y reintenta cada 5 segundos.
- Si no hay conexión, `publish` falla: quien publica decide qué hacer con el error.

### Publicación de las lecturas

Cada lectura se guarda primero y después se publica como `LecturaRegistrada`.

- El nivel de agua se guarda en metros y se publica en porcentaje de la altura de desborde (`OVERFLOW_HEIGHT_METERS`).
- Si falla el envío, la lectura no se pierde: queda guardada y se escribe un error en el log. El evento no se reenvía.

## Pruebas

```
npm test
npm run build
```
