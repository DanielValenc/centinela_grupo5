# Investigación TG-21: MQTT, sensores para la maqueta y broker

Fecha de consulta: 14/12/2026. Los precios cambian; confirmar antes de comprar.
Resumen: inclinómetro Murata SCL3300, acelerómetro ADXL355 y un fisurómetro con potenciómetro de desplazamiento, leídos por un ESP32 que publica por MQTT. Broker: Mosquitto en Docker. Librería del simulador: MQTT.js.

## 1. Qué es MQTT y cómo funcionan tópicos, publicación y suscripción

- MQTT es un protocolo ligero de publicación y suscripción, pensado para dispositivos con poco consumo y redes limitadas.
- Los clientes se conectan a un broker, que es el punto central que reparte los mensajes. Un cliente publica en un tópico; los clientes suscritos a ese tópico lo reciben.
- Un tópico es una jerarquía separada por `/` (por ejemplo `testigo/sensores/SIM-INC-001/lecturas`). No hay que crearlo antes: basta con publicar. Distingue mayúsculas de minúsculas.
- Al suscribirse se pueden usar comodines (no al publicar): `+` reemplaza un nivel y `#` reemplaza varios. Buenas prácticas: no suscribirse a `#` para recibir todo, no empezar ni terminar el tópico con `/`, y evitar espacios y caracteres no ASCII.
- Calidad de servicio (QoS): 0 entrega como máximo una vez, sin confirmación; 1 entrega al menos una vez (puede llegar duplicado); 2 entrega exactamente una vez, con más intercambio de mensajes y más lento.
- En Testigo: cada sensor publica en `testigo/sensores/{sensorId}/lecturas` y Monitoreo se suscribe a `testigo/sensores/+/lecturas`. El simulador publica con QoS 1, así que Monitoreo debe tolerar un mensaje repetido.

## 2. Sensores comerciales para la maqueta

Un ESP32 lee cada sensor y publica la lectura por MQTT. Un estudio reciente de monitoreo de edificios usa esa combinación de acelerómetro, ESP32 y MQTT.

| Medición | Opción | Datos técnicos | Precio |
| --- | --- | --- | --- |
| Inclinación | Murata SCL3300-D01, inclinómetro MEMS de 3 ejes | Ángulo directo (±90°), ruido de hasta 0,001°/√Hz, 3,3 V, SPI. Murata lo indica para monitoreo de salud estructural. Alternativa: SCL3400, de 2 ejes y más estable en el tiempo. | Placa de evaluación: unos US$ 112 (Digi-Key). |
| Vibración | Analog Devices ADXL355, acelerómetro MEMS de 3 ejes | 20 bits, rangos ±2,048 / ±4,096 / ±8,192 g, ruido 22,5 µg/√Hz, SPI e I2C, alimentación de 2,25 a 3,6 V. | Placa EVAL-ADXL355-PMDZ: US$ 40 a 47 según el distribuidor (Newark, Digi-Key, Mouser). |
| Fisura | Geosense LPCM-4501, fisurómetro potenciométrico de 25 mm | Salida 4–20 mA, alimentación 6–30 V, exactitud menor que ±0,20 % del fondo de escala, IP67. | € 651 (tienda Elkome). |
| Fisura (alternativa) | Geosense VWCM-4000 de 25 mm, cuerda vibrante | Tecnología distinta; no verifiqué cómo leerlo con un ESP32. | € 288 (tienda Elkome). |
| Fisura (referencias) | Geokon 4420 y 4422 | La 4422 es un micro fisurómetro de ±2 mm con resolución de 0,001 mm. | No publican precio. |

Los fisurómetros de campo cuestan mucho para una maqueta. Un estudio de Northwestern usa potenciómetros de desplazamiento (unos 0,5 mA) para medir cambios de ancho de fisura de micrómetros, comparados con un LVDT. No encontré el precio de un potenciómetro lineal económico, así que ese costo queda sin verificar.

## 3. Qué datos envía cada sensor y en qué unidades

| Sensor | Qué entrega el sensor | Valor que publica Testigo |
| --- | --- | --- |
| SCL3300 | Ángulo de inclinación. | Grados. |
| ADXL355 | Aceleración en 3 ejes, con 20 bits. En el rango de ±2 g la sensibilidad es 256 000 LSB/g, así que g = lectura / 256 000. | g (aceleración). Es aceleración, no velocidad: un valor en mm/s exigiría integrar la señal. |
| Fisurómetro LPCM-4501 | Corriente de 4 a 20 mA proporcional al desplazamiento en su rango de 25 mm. | mm. Si 4 mA es 0 y 20 mA es el fondo de escala, mm = (mA − 4) / 16 × 25. Hay que calibrarlo con la maqueta. |

El ESP32 convierte cada lectura cruda a la unidad de la tabla; el mensaje MQTT solo lleva el número.

## 4. Mosquitto o HiveMQ Cloud

| Criterio | Mosquitto | HiveMQ Cloud |
| --- | --- | --- |
| Costo | Gratis. Código abierto (licencia EPL/EDL). | La página de precios actual muestra Cloud Starter de pago por uso, desde US$ 0,34 por hora más US$ 0,80 por millón de mensajes, con prueba de 15 días. El plan gratuito (Lab) es autoalojado: 1 broker, 25 conexiones, 25 mensajes por segundo. Una hoja de comparación antigua mencionaba un plan gratis (100 conexiones, 10 GB al mes), pero puede estar desactualizada. |
| Dónde corre | Imagen oficial de Docker, junto al resto de servicios. | En la nube de HiveMQ. |
| Configuración | Desde la versión 2.0 hay que definir un `listener` y permitir clientes anónimos o configurar autenticación; si no, solo acepta conexiones locales y desde fuera del contenedor nadie puede conectarse. | TLS y usuarios incluidos. |
| Protocolos | MQTT 5, 3.1.1 y 3.1. | MQTT. |

**Recomendación para la demo: Mosquitto en Docker.** Es gratis, no depende de internet y alcanza para pocos sensores; es mi criterio, no un dato de las fuentes. HiveMQ Cloud solo si la maqueta debe publicar desde fuera de la red del equipo y no queremos exponer un broker propio.

## 5. Librería para publicar por MQTT desde el simulador

Usamos **MQTT.js** (paquete `mqtt` de npm), el cliente MQTT para Node.js y navegador. Su versión 5 está escrita en TypeScript, permite importar `connect` y ofrece `connectAsync` y reconexión automática. La guía de HiveMQ para Node.js la usa como cliente de referencia. Alternativa: `async-mqtt`, un envoltorio con promesas que no hace falta porque MQTT.js ya trae `connectAsync`. El proyecto fija `^5.10.0`; existe la 5.16.1.

Límite de la verificación: no pude instalar la librería en el entorno donde escribí el simulador, así que las pruebas usan un cliente simulado y falta probarlo con la librería real y un broker.

## 6. Formato propuesto del mensaje MQTT (pendiente de acordar)

El Contrato de eventos lista el formato como sin definir. El simulador usa esta propuesta; si el equipo la cambia, solo se ajusta `src/domain/reading.ts`.

- Tópico: `testigo/sensores/{sensorId}/lecturas`.
- Cuerpo JSON: `sensorId`, `measurementType` (`inclinacion`, `vibracion` o `fisura`), `value` y `timestamp` (ISO 8601, UTC).
- Unidades, que no van en el mensaje: grados (inclinación), g (vibración) y mm (fisura).
- Los sensores del simulador (`SIM-INC-001`, `SIM-VIB-001`, `SIM-FIS-001`) deben registrarse en Monitoreo (HU-19); si no, sus lecturas se descartan.
- Ejemplo: `{"sensorId":"SIM-VIB-001","measurementType":"vibracion","value":0.0049,"timestamp":"2026-12-14T15:00:00.000Z"}`

## 7. Decisiones pendientes

- Si la vibración se publica como aceleración pico o RMS, y en qué ventana de tiempo.
- El formato del mensaje, en el Contrato de eventos.
- Cómo se expone el broker en el despliegue.
- La calibración del fisurómetro con la maqueta real.

## Fuentes

- Mosquitto: página `mqtt(7)`, guía de migración a 2.0, README de la imagen Docker y ficha en Docker Hub (mosquitto.org y Docker).
- EMQX, MathWorks y DZone: tópicos, comodines y QoS.
- Murata (SCL3300 y SCL3400), Digi-Key, Mouser y Newark.
- Analog Devices: ficha técnica del ADXL354/ADXL355.
- Geosense (LPCM-4500, VWCM-4000), Elkome y Geokon (4420, 4422).
- Preprint de monitoreo de edificios con ADXL355, SCL3300 y ESP32 por MQTT (preprints.org).
- Northwestern: estudios sobre potenciómetros para fisuras. Polonelli et al. (2018).
- HiveMQ: páginas de precios y guía de MQTT en Node.js. MQTT.js en GitHub.
