## Entorno de pruebas automatizadas

Las pruebas de Atlas se ejecutan con Selenium WebDriver sobre un Chrome que corre en su propio contenedor, en la misma red de Docker que la aplicación. La configuración está en `TESTS/docker-compose.tests.yml` y se aplica como override sobre el `docker-compose.yml` del proyecto.

Requiere Docker y Node.js.  en `TESTS/README.md`.

### Levanta el entorno

Sitúate en la raíz del proyecto y ejecuta:

```bash
docker compose -f docker-compose.yml -f TESTS/docker-compose.tests.yml up -d --build
```

> El `--build` es obligatorio la primera vez, porque el frontend debe compilarse apuntando al backend por nombre de servicio.

Levanta cuatro contenedores:
- `atlas-postgres`
- `atlas-backend`
- `atlas-frontend`
- `atlas-chrome`

#### Opcional: verifica que este listo

Los servicios tardan entre treinta segundos y dos minutos, porque la base se siembra desde `dump-atlas.sql` al arrancar. En lugar de adivinar:

```bash
cd TESTS
npm run entorno:verificar
```

Salida correcta:

```
  [OK]    Backend  (API Atlas)  http://localhost:4450/  (1.2s)
  [OK]    Frontend (SPA Atlas)  http://localhost:3350/  (0.3s)
  [OK]    Chrome   (Selenium)  http://localhost:4444/status  (0.4s)

Entorno listo para ejecutar las pruebas :)
```

Si un servicio aparece como `[FALLO]`, el script indica cuál y sale con código 1.

### Observa el navegador

El contenedor de Chrome incluye un visor web en http://localhost:7900.

### Apaga el entorno

```bash
docker compose -f docker-compose.yml -f TESTS/docker-compose.tests.yml down -v
```

El `-v` destruye el volumen de PostgreSQL, así cada ejecución parte del mismo estado y los datos de las pruebas no se acumulan.

### Si algo falla

```bash
docker compose -f docker-compose.yml -f TESTS/docker-compose.tests.yml ps
docker compose -f docker-compose.yml -f TESTS/docker-compose.tests.yml logs --tail 50
```

Si los puertos `4444` o `7900` están ocupados, cámbialos con `PORT_CHROME` y `PORT_CHROME_VNC` en el `.env` de la raíz.

Para mas información revisa el [README](../../TESTS/README.md) de `TESTS/`
