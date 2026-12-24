#!/bin/sh
# Genera el archivo de claves y el de permisos con las variables del .env y arranca Mosquitto.
# Se ejecuta en cada arranque: para cambiar una clave basta con volver a crear el contenedor.
set -eu

DIR=/run/mosquitto
PASSWORDS="$DIR/passwords"
ACL="$DIR/acl"
READINGS_TOPIC="centinela/points/+/readings"

fail() {
  echo "Mosquitto no arranca: $1" >&2
  exit 1
}

for name in MONITORING_MQTT_USERNAME MONITORING_MQTT_PASSWORD SIMULATOR_MQTT_USERNAME SIMULATOR_MQTT_PASSWORD; do
  # Los servicios quitan los espacios de los extremos: aquí se hace igual para que coincidan.
  value="$(printenv "$name" | sed 's/^[[:space:]]*//; s/[[:space:]]*$//')"
  [ -n "$value" ] || fail "falta la variable $name. Agrégala al .env y vuelve a crear el contenedor."
  export "$name=$value"
done

# Con el mismo nombre serían un solo usuario, con la suma de los dos permisos.
[ "$MONITORING_MQTT_USERNAME" != "$SIMULATOR_MQTT_USERNAME" ] ||
  fail "MONITORING_MQTT_USERNAME y SIMULATOR_MQTT_USERNAME deben ser distintos."

umask 077
mkdir -p "$DIR"
rm -f "$PASSWORDS" "$ACL"
touch "$PASSWORDS"

# La clave va por la entrada estándar para que no se vea en la lista de procesos.
add_user() {
  printf '%s\n%s\n' "$2" "$2" | mosquitto_passwd "$PASSWORDS" "$1" >/dev/null ||
    fail "no se pudo crear el usuario de $3."
}
add_user "$MONITORING_MQTT_USERNAME" "$MONITORING_MQTT_PASSWORD" monitoring
add_user "$SIMULATOR_MQTT_USERNAME" "$SIMULATOR_MQTT_PASSWORD" "simulador"

# Lo que no aparece aquí queda prohibido.
cat >"$ACL" <<ACL_FILE
user $MONITORING_MQTT_USERNAME
topic read $READINGS_TOPIC

user $SIMULATOR_MQTT_USERNAME
topic write $READINGS_TOPIC
ACL_FILE

chown -R mosquitto:mosquitto "$DIR"
exec /usr/sbin/mosquitto -c /mosquitto/config/mosquitto.conf
