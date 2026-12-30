# Maqueta 3D de Centinela

Vista 3D de la casa de prueba, conectada a las lecturas del simulador.

## Cómo ejecutarla

### Qué necesitas

- Docker abierto y el archivo `.env` de la carpeta principal (ver [Cómo levantar el proyecto](../README.md#cómo-levantar-el-proyecto)).
- [Node.js](https://nodejs.org) 20 o superior. El resto del proyecto corre en Docker, pero la maqueta usa Node.
- Un navegador actual.

### Ejecutarla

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

### Usarla

1. Elige **Junto a la quebrada** o **En ladera**, y 1 o 2 pisos.
2. Pulsa **▶ Simular tormenta**, o **Probar a mano** y mueve los sensores.
3. Gira con el mouse, acerca con la rueda y pulsa una casa para ver su dueño y sus sensores.

Deja abierta una sola pestaña de la maqueta: dos a la vez envían datos mezclados.

### Ver los datos que llegan

- Guardados en Monitoreo: http://localhost:3002/monitoring-points/demo-point-1/status?limit=5
  (María; `demo-point-2` Carlos, `demo-point-3` Lucía, `demo-point-4` Rosa).
- En vivo por MQTT, desde la carpeta principal:

  ```bash
  docker compose exec mosquitto sh -c 'mosquitto_sub -v -u $MONITORING_MQTT_USERNAME -P $MONITORING_MQTT_PASSWORD -t centinela/points/+/readings'
  ```

### Apagarla

`Ctrl + C` en la terminal de la maqueta. Para volver a usar el proyecto con el simulador: `docker compose start simulator`.

### Si algo falla

| Qué pasa | Qué hacer |
|---|---|
| `EADDRINUSE` al encender | Ya hay una maqueta abierta en otra terminal: apágala con `Ctrl + C` |
| "No hay conexión con Monitoreo" | Abre Docker y ejecuta `docker compose up -d` |
| "sin conexión con Mosquitto" | Revisa que exista el `.env` y que `mosquitto` esté encendido |

## Qué se ve

| Sensor | En la maqueta |
|---|---|
| Nivel de agua | La quebrada sube; al 100 % se desborda |
| Lluvia | Más o menos gotas |
| Humedad del suelo | El pasto se oscurece |
| Inclinación | La casa se inclina (exagerado) |
| Fisura | La grieta se ensancha (exagerado) |

- **En vivo:** lecturas del simulador, cada 2 segundos.
- **Probar a mano:** controles para mover cada sensor; no son lecturas reales.
- Los colores son de demostración: el riesgo lo calculará Alertas.

## Escenarios

| Escenario | Sensores | Qué pasa en la tormenta |
|---|---|---|
| Junto a la quebrada | Nivel de agua, lluvia, fisura | La quebrada sube e inunda la casa |
| En ladera | Lluvia, humedad del suelo, inclinación, fisura | El suelo se satura y la tierra se desliza contra la casa |

## Evacuación

- Casa de 1 piso (3 personas) o de 2 pisos (5 personas).
- Cuando suena la alarma, salen hacia el punto seguro: lo alto si la casa está junto a la quebrada, lejos de la tierra si está en ladera.
- Una persona fuera de casa recibe el aviso en el celular (simulado) y va a la zona segura en vez de volver.
- Es una animación para explicar el objetivo; no mide tiempos reales de evacuación.

## Dos casas

Cada escenario es una casa con su propio punto de monitoreo, así los datos no se mezclan:

| Casa | Punto |
|---|---|
| María, junto a la quebrada | `demo-point-1` |
| Carlos, en la ladera | `demo-point-2` |

## Envío automático

Viene activado (**📡 Envío automático**). Al mover un sensor o simular la tormenta, la maqueta publica en MQTT los sensores de la casa elegida
(quebrada: agua, lluvia y fisura; ladera: lluvia, humedad, inclinación y fisura)
(`centinela/points/{punto}/readings`), igual que el simulador, y Monitoreo los guarda.

- Solo envía en "Probar a mano" o "Simular tormenta".
- Usa el usuario del simulador, leído del `.env` de la carpeta principal.
- Apaga antes el simulador para no mezclar datos: `docker compose stop simulator` (en la carpeta principal).

## Escena

La casa principal es la que tiene los sensores. El barrio (`barrio.js`), los muebles (`interior.js`) y el
paisaje (`ambiente.js`) son decoración; con "Ver interior" se ven los muebles y la familia.

## Texturas

Las fotos de `public/texturas` son de [Poly Haven](https://polyhaven.com), con licencia CC0 (uso libre):
aerial_grass_rock, brown_mud_leaves_01, painted_plaster_wall, wood_floor_deck, roof_09 y red_brick.

## Tormenta y alarma

- **Simular tormenta:** un minuto de demostración: llueve, se moja el suelo, sube la quebrada, suena la alarma, el agua entra a la casa y aparecen la inclinación y la grieta. No son lecturas reales.
- **Ver interior:** quita el techo y muestra la sirena.
- La alarma se activa si el agua, la inclinación o la fisura llegan a "alto". Es una regla de demostración.

## Ver una inundación con el simulador

En PowerShell, en la carpeta principal:

```
$env:SIM_SCENARIO="flood"; docker compose up -d --force-recreate --no-deps simulator
```

Tarda 2 minutos en empezar a subir, sube durante 2 minutos, se mantiene 1 y baja en 1.
Para volver a lo normal, lo mismo con `"normal"`.

## Con y sin Centinela

Las casas con escudo tienen el servicio: al sonar la alarma sus familias salen a la zona segura. Las demás se
enteran tarde y quedan en el techo. Al pulsar una casa se ve su dueño y sus sensores. Los vecinos son de ejemplo.

Las casas vecinas con Centinela también envían lecturas: Lucía como `demo-point-3` y Rosa como `demo-point-4`.
