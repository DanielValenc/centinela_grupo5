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

Este prototipo se ejecuta manualmente y es independiente del simulador MQTT. Quedan pendientes la lluvia actual, la ejecución horaria, la recuperación del último dato con indicador de desactualización y la integración con services/external-data.
