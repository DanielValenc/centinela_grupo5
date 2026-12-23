# Centinela · Datos externos

**TG-19** · Datos de lluvia y sismos para Centinela, seguridad para la vivienda ante deslizamientos, aluviones, inundaciones, desbordes y obras cercanas

[Inicio rápido](#inicio-rápido) · [Fuentes](#fuentes) · [Consulta horaria](#consulta-horaria) · [Resultados](#resultados) · [Pruebas](#pruebas)

## Inicio rápido

Abre **CMD** en la raíz del repositorio y entra en la carpeta del simulador.

```cmd
cd simulator
```

La primera vez, prepara un entorno con Python 3.12 e instala las dependencias.

```cmd
py -3.12 -m venv .venv
.venv\Scripts\activate
python -m pip install -r requirements-dev.txt
```

En las siguientes sesiones activa el entorno desde la carpeta exterior `simulator`. Ejecuta cada consulta por separado. El simulador MQTT mantiene su propio punto de entrada.

## Fuentes

| Fuente | Datos disponibles | Comando para una consulta |
| --- | --- | --- |
| [Open-Meteo](https://open-meteo.com/en/docs) | Lluvia estimada de las últimas 24 horas completas en Iñaquito | `python -m simulator.external_data.scraper_openmeteo` |
| [INAMHI](https://www.datosabiertos.gob.ec/dataset/eaa8894f-68d1-4a15-80f8-1a6f528f946c/resource/98c77d18-e863-4e00-8a22-eb47f2981d9c/download/inamhi-precipitacion-2019diciembre.csv) | Acumulados mensuales por estación de 1960 a 2019 | `python -m simulator.external_data.scraper_inamhi` |
| [IG-EPN](https://apps2.igepn.edu.ec/sismos/index2.html) | Últimos 50 sismos publicados, incluidos eventos de países vecinos | `python -m simulator.external_data.scraper_sismos` |

**Para comparar datos de lluvia**, recuerda que Open-Meteo calcula estimaciones mediante modelos. Las observaciones del INAMHI en este archivo son históricas y mensuales. Ninguna de estas dos consultas entrega mediciones horarias actuales de una estación del INAMHI.

### Ejemplo de consulta histórica

Para obtener solo Iñaquito en 2019, el programa descarga el CSV completo y filtra por estación y año.

```cmd
python -m simulator.external_data.scraper_inamhi --estacion M0024 --anio 2019
```

## Consulta horaria

```cmd
python -m simulator.external_data.scraper_openmeteo --punto -0.1783 -78.4877 --cada-hora
```

Cambia los dos números por la latitud y longitud del punto de interés. Sin `--punto` se usa Iñaquito. Sin `--cada-hora` se realiza una sola consulta.

La primera descarga comienza inmediatamente. Después de mostrar **Estimaciones guardadas**, la terminal espera hasta la siguiente hora de ejecución. Mantén el equipo activo y la terminal abierta. Pulsa **Ctrl+C** para detener el proceso. Esta opción solo automatiza Open-Meteo.

## Resultados

Abre la carpeta de resultados desde la misma terminal después de la primera descarga.

```cmd
explorer simulator\external_data\datos
```

| Subcarpeta | Contenido |
| --- | --- |
| `openmeteo/` | Una carpeta por par de coordenadas. Cada registro indica el final de la hora en UTC−5 y la precipitación en mm. |
| `inamhi/` | Un registro por estación y año con los totales de cada mes en mm. |
| `sismos/` | ID del evento, magnitud, profundidad, ubicación, estado y fechas local y UTC. |

La fecha del nombre del JSON indica cuándo se hizo la consulta. Para analizar un evento utiliza el período o la fecha dentro del registro. En lluvia, `null` indica una observación ausente y `0` indica cero milímetros.

Si Open-Meteo falla o falta el valor de la última hora, el programa busca la última descarga válida del mismo punto. Genera un archivo `respaldo_*.json` con `desactualizado=true` y conserva `ultima_consulta_exitosa`. Si no existe respaldo, informa del error. Los JSON generados se excluyen de Git.

## Pruebas

```cmd
python -m unittest tests.test_inamhi tests.test_sismos tests.test_openmeteo -v
```

Las pruebas de estas tres fuentes usan ejemplos locales. Comprueban filtros, conversiones, lectura de tablas, fechas y recuperación del respaldo. El resultado esperado es `OK`. Para verificar la disponibilidad de los portales, ejecuta los comandos de descarga.
