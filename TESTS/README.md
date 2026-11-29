## Entorno de pruebas aislado

Todo lo relacionado con las pruebas automatizadas de Atlas. No modifica `BACKEND/` ni `FRONTEND/`.

Para ejecutarlo, ver [ENTORNO-PRUEBAS](../docs/release/ENTORNO-PRUEBAS.md).

### Estructura

```
TESTS/
	|docker-compose.tests.yml   Override: agrega el navegador y recompila el frontend
	|package.json               Scripts y dependencias de las pruebas
	|local.env                  Variables del modo local
	|/casos                     Casos de prueba, uno por requisito
	|/fixtures                  Archivos de prueba livianos (PDF, DOC, PPT, JPG, PNG)
	|/lib                       Configuracion, driver y acciones reutilizables
	|/scripts                   Utilidades de ejecución
	|/reports                   Resultados y evidencia (ignorada por git)
	|README.md
```

### Cómo está construido

`docker-compose.tests.yml` se aplica como override sobre el `docker-compose.yml` del proyecto, no lo reemplaza: el entorno de desarrollo sigue intacto.

- Recompila el frontend apuntando a la API por nombre de servicio y etiqueta esa imagen como `atlas-frontend:test`.

El navegador va en contenedor y no en el equipo para que la versión de Chrome y la de chromedriver vengan emparejadas. Además para que las pruebas se comporten igual en cualquier equipo y en la integración continua.


### Casos de prueba

Un archivo por requisito en `casos/`, con el identificador de la tabla de automatización del informe.

| Caso | Requisito | Qué verifica |
| :---- | :---- | :---- |
| `AUT-01` | RF-1.3 | Que el acceso quede bloqueado tras agotar los intentos permitidos |
| `AUT-02` | RF-5.2 | Que se puedan adjuntar múltiples documentos por contrato en PDF, DOC, PPT, JPG y PNG |
| `AUT-03` | CP-09 | Que los campos de registro y login validen en tiempo real con borde rojo y mensaje de error |

Los pasos comunes viven en `lib/acciones.mjs` y los localizadores usan los atributos `data-testid` que el frontend ya expone, no clases de CSS, para que las pruebas no se rompan al cambiar estilos.

Cada caso guarda capturas de pantalla en `reports/evidencia/` en los momentos decisivos del flujo, y el mensaje de cada aserción describe el hallazgo esperado. Ese mensaje es el que aparece en el reporte de Jenkins.

### Modos de ejecución

| Modo | Navegador | Sitio | Para qué |
| :---- | :---- | :---- | :---- |
| `npm test` | Contenedor `atlas-chrome` | `http://atlas-frontend` | Ejecución oficial y pipeline. Genera `reports/junit.xml` |
| `npm run test:local` | Chrome del equipo | `http://localhost:3350` | Escribir y depurar pruebas, iteración rápida |

> El modo local requiere el entorno de **desarrollo** (`docker compose up -d`), no el de pruebas: la imagen `atlas-frontend:test` apunta a `atlas-backend:4000`, nombre que un navegador fuera de la red de Docker no puede resolver.

El reporte JUnit lo genera el ejecutor de pruebas incluido en Node, sin dependencias adicionales. La única dependencia del proyecto es `selenium-webdriver`.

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

Las URL de los destinos también se redefinen por variable, para ejecutar desde el equipo (puertos publicados) o desde el pipeline (`host.docker.internal`). Conviene no confundir las dos primeras:

| Variable | La usa | Significa |
| :---- | :---- | :---- |
| `FRONTEND_URL` | `esperar-entorno.mjs` | El sitio visto por quien verifica el entorno |
| `BASE_URL` | Los casos de prueba | El sitio visto por el navegador, dentro de la red de Docker |
| `API_URL` | `esperar-entorno.mjs` | La API vista por quien verifica el entorno |
| `CHROME_URL` | `esperar-entorno.mjs` | El servidor WebDriver, para comprobar que acepta sesiones |
| `SELENIUM_URL` | `lib/driver.mjs` | El servidor WebDriver donde se crea la sesión |
| `TIMEOUT_MS` | `esperar-entorno.mjs` | Plazo máximo de espera por servicio |

### Fijar la versión de la imagen

`CHROME_IMAGE_TAG` viene en `latest` para que el entorno funcione sin configuración previa, pero conviene fijarla a la versión descargada para que las ejecuciones sean reproducibles:

```bash
docker image inspect selenium/standalone-chrome:latest --format "{{index .Config.Labels \"org.opencontainers.image.version\"}}"
```

Luego declararla en el `.env` de la raíz, por ejemplo `CHROME_IMAGE_TAG=4.27.0`.
