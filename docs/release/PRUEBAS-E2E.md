## Ejecución de las pruebas automatizadas

Las pruebas E2E usan Selenium WebDriver sobre el navegador del contenedor `atlas-chrome`. Antes de ejecutarlas, debes levantar el entorno siguiendo [ENTORNO-PRUEBAS](ENTORNO-PRUEBAS.md).

### Instala las dependencias

Solo la primera vez:

```bash
cd TESTS
npm install
```

### Ejecuta las pruebas

```bash
npm test
```

Revisa el navegador en http://localhost:7900 para ver las pruebas.

### Qué deberías ver

El objetivo Eso es el resultado buscado: el fallo documenta el hallazgo.

Para **AUT-01** la salida es:

```
      intento 1/5 con credencial invalida: rechazado
      ...
      intento 5/5 con credencial invalida: rechazado
      evidencia: reports/evidencia/AUT-01-01-tras-agotar-los-intentos.png
      intento siguiente con credencial valida: sesion-iniciada
      evidencia: reports/evidencia/AUT-01-02-intento-con-credencial-valida.png

not ok 1 - AUT-01 RF-1.3 el sistema bloquea el acceso tras agotar los intentos permitidos
```

Los cinco primeros intentos se rechazan correctamente, porque la contraseña es incorrecta. El sexto, con la contraseña válida.

### Resultados y evidencia (Ejemplo)

| Archivo | Contenido |
| :---- | :---- |
| `TESTS/reports/junit.xml` | Resultado por caso, en el formato que lee Jenkins |
| `TESTS/reports/evidencia/*.png` | Capturas de pantalla de los momentos decisivos |

Ambas rutas están ignoradas por git: la evidencia del informe se adjunta al documento, no al repositorio.

### Tabla de automatización para el informe (Ejemplo)

| ID Caso | Nombre del script | Herramienta | Resultado | Observaciones |
| :---- | :---- | :---- | :---- | :---- |
| AUT-01 | `rf-1.3-bloqueo-intentos` | Selenium WebDriver | Fail | RF-1.3 no implementado: el acceso se concede tras agotar los intentos |
| AUT-02 | `rf-5.2-multiples-documentos` | Selenium WebDriver | Fail | RF-5.2 no implementado: el campo de contrato solo acepta 1 archivo y únicamente PDF |
