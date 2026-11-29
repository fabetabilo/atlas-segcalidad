## Pipeline de pruebas con Jenkins

El `Jenkinsfile` de la raíz del proyecto verifica el entorno, ejecuta las pruebas E2E con Selenium y publica los resultados con su evidencia. La imagen de Jenkins está en `jenkins/Dockerfile` y solo agrega Node.js a la imagen oficial.

El entorno de pruebas debe estar levantado antes de ejecutar el pipeline, según `ENTORNO-PRUEBAS.md`.

### Construye la imagen y levanta Jenkins

Desde la raíz del proyecto

```bash
docker build -t jenkins-atlas ./jenkins
```

```bash
docker run -d --name jenkins-atlas -p 8080:8080 -v jenkins_atlas_home:/var/jenkins_home --add-host host.docker.internal:host-gateway jenkins-atlas
```

> **Si usas  Windows**, antepón `MSYS_NO_PATHCONV=1` a todo comando de Docker que lleve una ruta absoluta de estilo Unix. Git Bash las convierte a rutas de Windows antes de pasarlas a Docker, lo que rompe tanto el montaje del volumen como los comandos posteriores. Verifica el montaje con `docker inspect jenkins-atlas --format "{{json .Mounts}}"`: el `Destination` debe ser exactamente `/var/jenkins_home`.

Obtén la contraseña inicial:

```bash
docker exec jenkins-atlas cat //var/jenkins_home/secrets/initialAdminPassword
```

> La doble barra inicial evita la conversión de rutas de Git Bash y Linux la interpreta igual que una sola. En PowerShell o CMD usa una sola barra.

> Si el comando responde `No such file or directory`, el volumen ya contenía un Jenkins configurado y el asistente inicial borró ese archivo. Usa un nombre de volumen que no esté en uso: `docker volume ls` los lista.

Abre http://localhost:8080, ingresa la contraseña e instala los plugins sugeridos. El pipeline necesita **Git**, **Pipeline** y **JUnit**, todos incluidos en ese conjunto.

### Crea el trabajo

En **Nueva tarea**, nombre `atlas-pruebas`, tipo **Pipeline**. En la sección Pipeline:

| Campo | Valor |
| :---- | :---- |
| Definition | `Pipeline script from SCM` |
| SCM | `Git` |
| Repository URL | La URL del repositorio |
| Branch | `*/release/0.1.0` |
| Script Path | `Jenkinsfile` |

> Para repositorios privados, agrega las credenciales en ese mismo formulario.

### Ejecuta

Levanta primero el entorno de pruebas y luego pulsa **Construir ahora** (o **Build now**).

El color del build tiene un significado definido, y es la razón por la que el pipeline está construido así:

| Resultado | Significado | Qué hacer |
| :---- | :---- | :---- |
| **Verde** | Todos los requisitos verificados se cumplen | Nada |
| **Amarillo** | El entorno respondió y hay requisitos sin implementar | Es un hallazgo: revisar `Test Result` y las capturas en `Artifacts` |
| **Rojo** | El entorno no respondió o falló la configuración | Es un problema de infraestructura, no del software |

### Dónde queda la evidencia

| En Jenkins | Contenido |
| :---- | :---- |
| `Test Result` | Tabla de casos leída del JUnit, con el mensaje del hallazgo por caso |
| `Artifacts` | `junit.xml` y las capturas de pantalla de cada caso |
| `Console Output` | Registro completo de la ejecución |

Cada build conserva su número, fecha y artefactos, de modo que el histórico sirve como registro de ejecución del informe.

### Por qué el pipeline no levanta el entorno

Jenkins corre en un contenedor. Si ejecutara `docker compose up`, el CLI leería los archivos desde el sistema de archivos del contenedor, pero el *daemon* de Docker resuelve los bind mounts en el equipo anfitrión. El `docker-compose.yml` del proyecto monta `./BACKEND/sql/dump-atlas.sql` y `./BACKEND/uploads`, rutas que no existen en el anfitrión con el path del workspace de Jenkins: la base de datos no se sembraría y el build sería rojo por una causa ajena al software.

Levantar el entorno aparte evita ese problema y refleja la práctica habitual de mantener un entorno de pruebas provisionado de forma independiente. Automatizar el aprovisionamiento queda como mejora pendiente y exigiría montar el proyecto en el contenedor de Jenkins en la misma ruta que ve el anfitrión.

### Cómo agregar etapas

El pipeline está pensado para crecer sin rehacerse:

- **Casos de prueba nuevos** entran solos. El script `npm test` usa el glob `casos/*.test.mjs`, así que no hay que tocar el `Jenkinsfile`.

Las etapas son independientes entre sí: agregar una no obliga a modificar las demás.
