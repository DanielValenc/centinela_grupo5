#!/usr/bin/env bash
# Un usuario por servicio, con acceso solo a su esquema.
#
# PostgreSQL lo ejecuta solo cuando el volumen está vacío. Si ya existe:
#   docker compose exec postgres bash /docker-entrypoint-initdb.d/02-service-users.sh
#
# Se puede ejecutar varias veces: no borra datos y deja las claves como estén en el .env.
set -euo pipefail

schemas=(users monitoring alerts inspection evidence external_data)

sql() {
  cat <<'SQL'
-- Nadie entra a la base ni usa "public" sin permiso explícito.
REVOKE ALL ON DATABASE :"DBNAME" FROM PUBLIC;
REVOKE ALL ON SCHEMA public FROM PUBLIC;
SQL

  local schema password_var
  for schema in "${schemas[@]}"; do
    password_var="${schema^^}_DB_PASSWORD"
    if [[ -z "${!password_var:-}" ]]; then
      echo "Falta la variable ${password_var}. Agrégala al .env y vuelve a crear el contenedor." >&2
      return 1
    fi
    cat <<SQL
\\set schema ${schema}
\\set role centinela_${schema}
\\getenv password ${password_var}
SQL
    cat <<'SQL'
SELECT format('CREATE ROLE %I', :'role')
 WHERE NOT EXISTS (SELECT FROM pg_roles WHERE rolname = :'role') \gexec
ALTER ROLE :"role" WITH LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS PASSWORD :'password';
GRANT CONNECT ON DATABASE :"DBNAME" TO :"role";
REVOKE ALL ON SCHEMA :"schema" FROM PUBLIC;
GRANT USAGE, CREATE ON SCHEMA :"schema" TO :"role";

-- Tablas, vistas y secuencias que ya existían. Los índices y las secuencias
-- de columnas (BIGSERIAL) cambian de dueño junto con su tabla.
SELECT format('ALTER TABLE %I.%I OWNER TO %I', n.nspname, c.relname, :'role')
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
 WHERE n.nspname = :'schema'
   AND c.relkind IN ('r', 'p', 'v', 'm', 'f', 'S')
   AND pg_get_userbyid(c.relowner) <> :'role'
   AND NOT EXISTS (
     SELECT FROM pg_depend d
      WHERE d.classid = 'pg_class'::regclass AND d.objid = c.oid
        AND d.refclassid = 'pg_class'::regclass
        AND c.relkind = 'S' AND d.deptype IN ('a', 'i')
   ) \gexec
SQL
  done
}

# Se genera todo antes de ejecutar: si falta una clave, no se cambia nada.
statements="$(sql)"

# Una sola transacción: se aplica completo o no se aplica.
psql --no-psqlrc --quiet --single-transaction --set ON_ERROR_STOP=1 \
  --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<<"$statements"

echo "Usuarios listos: ${schemas[*]/#/centinela_}"
