// AUT-02 | RF-5.2 - Adjuntar multiples documentos por contrato
//
// Requisito (ERS v2.0, RF-5.2): "Los usuarios pueden adjuntar multiples
// documentos por contrato en formato PDF, DOC, PPT, JPG, PNG".
//
// Esta prueba verifica que el formulario de creacion de contratos
// (/contratos/nuevo) permita seleccionar simultaneamente multiples documentos
// y acepte los cinco formatos exigidos (PDF, DOC, PPT, JPG, PNG). Si el
// formulario admite los archivos, tambien completa el guardado del contrato.

import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { config } from "../lib/config.mjs";
import { crearDriver } from "../lib/driver.mjs";
import {
  abrirLogin,
  abrirNuevoContrato,
  capturar,
  guardarContratoConAdjuntos,
  inspeccionarCampoDocumentos,
  intentarAdjuntarMultiplesArchivos,
  intentarLogin,
} from "../lib/acciones.mjs";

let driver;

before(async () => {
  driver = await crearDriver();
});

after(async () => {
  if (driver) await driver.quit();
});

test(
  "AUT-02 RF-5.2 el sistema permite adjuntar multiples documentos por contrato en PDF, DOC, PPT, JPG y PNG",
  { timeout: 240000 },
  async () => {
    // Paso 1: iniciar sesion con cuenta administradora (requerida para crear contratos)
    await abrirLogin(driver);
    const sesion = await intentarLogin(driver, config.usuario, config.passwordValida);
    console.log(`      inicio de sesion como ${config.usuario}: ${sesion}`);
    assert.equal(
      sesion,
      "sesion-iniciada",
      `Precondicion fallida: no se pudo iniciar sesion con el usuario "${config.usuario}"`
    );

    // Paso 2: abrir el formulario de creacion de contrato y capturar su estado inicial
    await abrirNuevoContrato(driver);
    await capturar(driver, "AUT-02-01-formulario-contrato");

    // Paso 3: inspeccionar las capacidades del campo de documentos
    const campo = await inspeccionarCampoDocumentos(driver, config.formatosContrato);
    console.log(
      `      campo de documentos: multiple=${campo.multiple} | accept="${campo.accept || "(sin restriccion)"}"` +
        (campo.ayuda ? ` | ayuda="${campo.ayuda}"` : "")
    );
    console.log(
      `      formatos requeridos faltantes: ${
        campo.formatosFaltantes.length
          ? campo.formatosFaltantes.map((f) => f.toUpperCase()).join(", ")
          : "ninguno"
      }`
    );

    // Paso 4: intentar adjuntar simultaneamente los 5 archivos (PDF, DOC, PPT, JPG, PNG)
    const intento = await intentarAdjuntarMultiplesArchivos(
      driver,
      config.archivosContrato
    );
    console.log(
      `      intento de adjuntar ${config.archivosContrato.length} archivos: ` +
        `${intento.adjuntados} adjuntado(s)` +
        (intento.error ? ` | rechazo del navegador: ${intento.error}` : "")
    );

    await capturar(driver, "AUT-02-02-intento-adjuntar-multiples");

    // Paso 5: validar cumplimiento de RF-5.2 (multiplicidad y formatos exigidos)
    const hallazgos = [];
    if (!campo.multiple || intento.adjuntados !== config.archivosContrato.length) {
      hallazgos.push(
        `el campo de documentos no permite seleccion multiple ` +
          `(multiple=${campo.multiple}, adjuntados=${intento.adjuntados}/${config.archivosContrato.length})`
      );
    }
    if (campo.formatosFaltantes.length > 0) {
      hallazgos.push(
        `el atributo accept="${campo.accept}" excluye los formatos requeridos ` +
          `[${campo.formatosFaltantes.map((f) => f.toUpperCase()).join(", ")}]`
      );
    }

    assert.equal(
      hallazgos.length,
      0,
      `RF-5.2 NO IMPLEMENTADO: el formulario de contratos no permite adjuntar ` +
        `multiples documentos en los formatos PDF, DOC, PPT, JPG y PNG. ` +
        `Hallazgos: ${hallazgos.join("; ")}. Ademas, el backend usa ` +
        `upload.single("file") y GET /contratos/:id/file solo devuelve el ultimo ` +
        `documento como application/pdf.`
    );

    // Paso 6 (flujo completo cuando RF-5.2 este implementado): guardar el contrato
    // con los 5 documentos adjuntos y capturar evidencia del resultado.
    await guardarContratoConAdjuntos(driver, {
      titulo: `Contrato E2E RF-5.2 ${Date.now()}`,
      fechaInicio: "2026-01-01",
      fechaFin: "2026-12-31",
      descripcion: "Prueba automatizada AUT-02 de multiples documentos adjuntos",
    });
    await capturar(driver, "AUT-02-03-contrato-creado");
  }
);
