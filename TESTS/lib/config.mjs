// Configuracion comun de las pruebas E2E.
//
// Dos modos de ejecucion:
//   - remoto (por defecto): navegador del contenedor atlas-chrome. La URL del
//     sitio es el nombre de servicio, porque ese navegador resuelve nombres
//     dentro de la red atlas-network y no "localhost".
//   - local (SELENIUM_LOCAL=1): navegador instalado en el equipo. La URL del
//     sitio son los puertos publicados.

import path from "node:path";
import { fileURLToPath } from "node:url";

const local = process.env.SELENIUM_LOCAL === "1";
const carpetaFixtures = fileURLToPath(new URL("../fixtures", import.meta.url));

export const config = {
  local,
  baseUrl:
    process.env.BASE_URL || (local ? "http://localhost:3350" : "http://atlas-frontend"),
  seleniumUrl: process.env.SELENIUM_URL || "http://localhost:4444",
  carpetaEvidencia: process.env.CARPETA_EVIDENCIA || "reports/evidencia",

  // El login del backend simula 4 s de latencia, por lo que los plazos de
  // espera de cada accion deben superarlo con holgura.
  esperaAccion: Number(process.env.ESPERA_ACCION_MS || 25000),
  ventana: { width: 1440, height: 900 },

  // Credenciales sembradas por BACKEND/sql/dump-atlas.sql
  usuario: process.env.USUARIO_PRUEBA || "admin",
  passwordValida: process.env.PASSWORD_PRUEBA || "admin",
  passwordInvalida: "clave-invalida-000",

  // RF-1.3: criterio de aceptacion del ERS v2.0 (5 intentos, 15 minutos)
  intentosPermitidos: Number(process.env.INTENTOS_PERMITIDOS || 5),

  // RF-5.2: adjuntar multiples documentos por contrato en PDF, DOC, PPT, JPG, PNG
  formatosContrato: ["pdf", "doc", "ppt", "jpg", "png"],
  archivosContrato: [
    path.join(carpetaFixtures, "rf-5.2-contrato.pdf"),
    path.join(carpetaFixtures, "rf-5.2-anexo.doc"),
    path.join(carpetaFixtures, "rf-5.2-presentacion.ppt"),
    path.join(carpetaFixtures, "rf-5.2-imagen.jpg"),
    path.join(carpetaFixtures, "rf-5.2-captura.png"),
  ],

  // CP-09: validacion en tiempo real de campos en /registro y /login
  validacionCampos: {
    registro: [
      {
        nombre: "Nombre de usuario (registro)",
        testId: "input-registro-nombre-usuario",
        valorInvalido: "ab",
        regla: "obligatorio, entre 4 y 20 caracteres alfanumericos o guion bajo",
      },
      {
        nombre: "Correo electronico (registro)",
        testId: "input-registro-correo",
        valorInvalido: "correo-invalido",
        regla: "obligatorio, formato valido usuario@dominio.ext",
      },
      {
        nombre: "Contrasena (registro)",
        testId: "input-registro-password",
        valorInvalido: "abc1",
        regla: "obligatoria, minimo 8 caracteres con mayuscula, minuscula y numero",
      },
    ],
    login: [
      {
        nombre: "Nombre de usuario (login)",
        testId: "input-nombre-usuario",
        valorInvalido: "ab",
        regla: "obligatorio, minimo 4 caracteres",
      },
      {
        nombre: "Contrasena (login)",
        testId: "input-password",
        valorInvalido: "",
        regla: "obligatoria, no puede quedar vacia tras perder foco",
      },
    ],
  },
};
