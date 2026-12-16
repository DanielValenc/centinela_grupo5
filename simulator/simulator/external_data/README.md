# TG-19 · Datos externos para el simulador

Ejecutar desde la carpeta simulator/ del repositorio con Python 3.12 y un entorno virtual activo.

    python -m pip install -r requirements-dev.txt
    python -m simulator.external_data.scraper_inamhi
    python -m simulator.external_data.scraper_sismos
    python -m unittest discover -s tests -p "test_*.py"

Para seleccionar solo Iñaquito en 2019 se puede sustituir el comando de lluvia por

    python -m simulator.external_data.scraper_inamhi --estacion M0024 --anio 2019

El CSV de Datos Abiertos Ecuador contiene totales mensuales del INAMHI hasta 2019. Cada fila de lluvias representa una estación y un año. Un mes sin observación queda en null y cero significa 0 mm. Los filtros se aplican después de descargar el archivo.

Scrapy consulta la tabla de los últimos 50 eventos del IG-EPN. Conserva una fila por ID dentro de cada descarga, sin filtro geográfico. Cada JSON incluye la URL de la fuente y fecha de descarga en UTC-5. Las salidas quedan junto a estos módulos en datos/inamhi/ y datos/sismos/ y se excluyen de Git.

El simulador MQTT sigue siendo independiente. Quedan pendientes las observaciones horarias oficiales y la integración con services/external-data.

## Precipitación horaria estimada

    python -m simulator.external_data.scraper_openmeteo
    python -m simulator.external_data.scraper_openmeteo --punto -0.1783 -78.4877 --cada-hora

La primera opción consulta Iñaquito una vez. La segunda acepta latitud y longitud, consulta inmediatamente y repite cada hora mientras la terminal permanezca activa. Ctrl+C detiene el proceso. Este modo solo automatiza Open-Meteo.

[Open-Meteo](https://open-meteo.com/en/docs) proporciona estimaciones de modelos. Cada registro indica el final de una hora completa (UTC-5) y su total en mm. Se conservan 24 horas. null significa dato ausente. Los archivos se guardan junto al módulo en datos/openmeteo/ por coordenadas. Si falla la API o falta la última hora, se guarda una copia del último resultado válido del mismo punto con desactualizado=true y la fecha original de consulta. Sin respaldo se informa del fallo. La lluvia histórica oficial permanece separada.
