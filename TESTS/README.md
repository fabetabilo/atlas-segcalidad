## Entorno de pruebas aislado

Todo lo relacionado con las pruebas automatizadas de Atlas. No modifica `BACKEND/` ni `FRONTEND/`.

Para ejecutarlo, ver [ENTORNO-PRUEBAS](../docs/release/ENTORNO-PRUEBAS.md).

### Estructura

```
TESTS/
	|docker-compose.tests.yml   Override: agrega el navegador
	|package.json               Scripts y dependencias de las pruebas
	|/scripts                   Utilidades de ejecución
	|/reports                   Salida de las pruebas (ignorada por git)
	|README.md
```

### Cómo está construido

`docker-compose.tests.yml` se aplica como override sobre el `docker-compose.yml` del proyecto, no lo reemplaza: el entorno de desarrollo sigue intacto.

- Recompila el frontend apuntando a la API por nombre de servicio y etiqueta esa imagen como `atlas-frontend:test`.

El navegador va en contenedor y no en el equipo para que la versión de Chrome y la de chromedriver vengan emparejadas. Además para que las pruebas se comporten igual en cualquier equipo y en la integración continua.


### Verificación de readiness

`scripts/esperar-entorno.mjs` comprueba los tres servicios y sale con código 1 si alguno no responde en el plazo.

Su propósito es distinguir un **fallo de infraestructura** de un **requisito no implementado**: si el entorno no se levanta es un error de entorno, y si se levanta y una prueba falla es un hallazgo sobre el software. En el pipeline esa diferencia separa un build rojo de uno inestable, y sostiene los criterios de entrada y salida del plan de pruebas.

### Variables

Se definen en el `.env` de la raíz del proyecto.

| Variable | Por defecto | Para qué |
| :---- | :---- | :---- |
| `CHROME_IMAGE_TAG` | `latest` | Versión de la imagen de Selenium |
| `PORT_CHROME` | `4444` | Puerto de WebDriver |
| `PORT_CHROME_VNC` | `7900` | Puerto del visor del navegador |

El script de readiness acepta además `API_URL`, `BASE_URL`, `CHROME_URL` y `TIMEOUT_MS`, para apuntar a otros destinos sin tocar el código: los puertos publicados al ejecutarlo desde el equipo, o los nombres de servicio al ejecutarlo dentro de la red.

### Fijar la versión de la imagen

`CHROME_IMAGE_TAG` viene en `latest` para que el entorno funcione sin configuración previa, pero conviene fijarla a la versión descargada para que las ejecuciones sean reproducibles:

```bash
docker image inspect selenium/standalone-chrome:latest --format "{{index .Config.Labels \"org.opencontainers.image.version\"}}"
```

Luego declararla en el `.env` de la raíz, por ejemplo `CHROME_IMAGE_TAG=4.27.0`.
