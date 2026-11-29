## Análisis de código estático con SonarQube

El proyecto incluye un archivo `sonar-project.properties` ya configurado para analizar el código del Backend (`BACKEND/src`) y del Frontend (`FRONTEND/src`). Para ejecutar el análisis en tu propio equipo con Docker necesitas levantar el servidor de SonarQube y luego enviarle el código mediante el scanner.

### Levanta SonarQube

Levanta el servidor ejecutando y espera uno o dos minutos a que inicie

```bash
docker run -d --name sonarqube -p 9000:9000 sonarqube:community
```

Accede a http://localhost:9000 e ingresa con usuario `admin` y contraseña `admin` (te pedirá cambiarla la primera vez)


Crea un proyecto local con la clave `atlas`, elige la opción **Locally** y genera un **token** de análisis. Cópialo.

Sitúate en la raíz del proyecto y ejecuta el scanner reemplazando `TU_TOKEN` por el token generado:


```bash
docker run --rm -e SONAR_HOST_URL="http://host.docker.internal:9000" -e SONAR_TOKEN="TU_TOKEN" -v "<ruta-del-proyecto>:/usr/src" sonarsource/sonar-scanner-cli
```

Ejemplo:

```bash
docker run --rm -e SONAR_HOST_URL="http://host.docker.internal:9000" -e SONAR_TOKEN="sqp_ce7f161245fadf347143e5b11cb04715108cb4e0" -v "C:/Users/TU_USUARIO/CodigoFuenteA:/usr/src" sonarsource/sonar-scanner-cli
```

> ":/usr/src" **NO** se quita. Y /CodigoFuenteA es la carpeta que contiene el proyecto en este caso.

Al finalizar (mensaje `EXECUTION SUCCESS`) recarga http://localhost:9000 y revisa el proyecto `atlas`, donde encontrarás los bugs, vulnerabilidades, puntos de seguridad y code smells detectados.

Este análisis no requiere tener los servicios de Atlas levantados, ya que SonarQube revisa el código **sin ejecutarlo**.