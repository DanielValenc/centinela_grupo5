# 1. Instalar dependencias y correr las pruebas

npm install
npm test

# 2. Levantar el broker Mosquitto local

docker compose up -d

# 3. Publicar lecturas (Ctrl+C para detener)

npm run simular

Si quieres ver las lecturas sin broker ni Docker:

bash
npm run simular -- --dry-run -n 2

Para comprobar que las lecturas llegan al broker, abre dos terminales con el broker ya levantado:

bash

# Terminal 1: escucha como lo hará Monitoreo

npm run verificar -- --count 6 --timeout 30

# Terminal 2: publica 2 rondas (3 sensores x 2 = 6 lecturas)

npm run simular -- -n 2 -i 500

En la terminal 1 debe salir OK por cada lectura y terminar con código 0. Como alternativa, puedes escuchar con docker exec testigo-mosquitto mosquitto_sub -t 'testigo/sensores/+/lecturas' -v.

Opciones útiles de npm run simular --:

-m normal, -m anomalous o -m mixed (por defecto) elige el tipo de lecturas.
-i 500 publica una ronda cada 500 ms.
-n 10 se detiene tras 10 rondas.
--seed 42 repite siempre la misma secuencia.
--url mqtt://host:1883 apunta a otro broker.

Si usas HiveMQ Cloud en lugar de Mosquitto, copia .env.example y define MQTT_URL, MQTT_USERNAME y MQTT_PASSWORD en tu entorno.
