## Inicio rápido: de cero al pipeline

Requisitos: Docker Desktop, Node.js 22 o superior, Git.

### 1. Crea el archivo .env

En la raíz del proyecto (no está en el repositorio):

```bash
cp .env.example .env
```

### 2. Levanta el entorno de pruebas

Desde la raíz del proyecto:

```bash
docker compose -f docker-compose.yml -f TESTS/docker-compose.tests.yml up -d --build
```

Tarda unos minutos la primera vez.

### 3. Verifica que esté listo

```bash
cd TESTS
npm run entorno:verificar
```

Espera tres `[OK]`. Si alguno falla, revisa los contenedores antes de seguir.

### 4. Comprueba las pruebas (opcional)

```bash
cd TESTS
npm install
npm test
```

AUT-01 debe fallar. Es el resultado correcto: el requisito RF-1.3 no está implementado. Luego lo veremos desde el pipeline.

Puedes ver el navegador en http://localhost:7900

### 5. Construye la imagen de Jenkins

Desde la raíz del proyecto:

```bash
docker build -t jenkins-atlas ./jenkins
```

### 6. Levanta Jenkins


```bash
MSYS_NO_PATHCONV=1 docker run -d --name jenkins-atlas -p 8080:8080 -v jenkins_atlas_home:/var/jenkins_home --add-host host.docker.internal:host-gateway jenkins-atlas
```

```bash
docker exec jenkins-atlas cat //var/jenkins_home/secrets/initialAdminPassword
```

### 7. Configura Jenkins

Abre http://localhost:8080, ingresa como `admin` pega la contraseña, instala los **plugins sugeridos** y crea tu usuario.

### 8. Crea el trabajo

**Nueva tarea** → nombre `atlas-pruebas` → tipo **Pipeline** → OK.

En la sección Pipeline:

| Campo | Valor |
| :---- | :---- |
| Definition | `Pipeline script from SCM` |
| SCM | `Git` |
| Repository URL | La URL del repositorio |
| Branch Specifier | `*/release/0.1.0` |
| Script Path | `Jenkinsfile` |

Guarda.

### 9. Ejecuta

Con el entorno de pruebas levantado (pasos 3 y 4), pulsa **Construir ahora**. Tarda unos dos minutos.

### Resultado esperado

| Color | Significado |
| :---- | :---- |
| **Amarillo** | Correcto. Hay requisitos sin implementar y quedaron registrados |
| Rojo | El entorno no estaba levantado o falta configuración |
| Verde | No debería ocurrir con esta versión del código |

Los resultados están en **Test Result** y las capturas de pantalla en **Artifacts**.

### Para apagar todo

```bash
docker compose -f docker-compose.yml -f TESTS/docker-compose.tests.yml down -v
docker stop jenkins-atlas
```

### Si necesitas más detalle

| Tema | Documento |
| :---- | :---- |
| Entorno de pruebas | `ENTORNO-PRUEBAS.md` |
| Ejecución de las pruebas | `PRUEBAS-E2E.md` |
| Pipeline | `JENKINS.md` |
| Cómo está construido todo | `TESTS/README.md` |
