// AUT-03 | CP-09 - Validacion en tiempo real de campos en Registro y Login
//
// Caso de prueba CP-09: al rellenar un campo en /registro o /login con un valor
// que no cumple sus requerimientos de longitud, formato u obligatoriedad, el
// sistema debe validar automaticamente el campo (sin enviar el formulario),
// mostrar el borde en rojo y desplegar un mensaje de error debajo del campo.
//
// Reglas verificadas:
//   - /registro -> Nombre de usuario: obligatorio, 4 a 20 caracteres alfanumericos o "_"
//   - /registro -> Correo electronico: obligatorio, formato valido usuario@dominio.ext
//   - /registro -> Contrasena: obligatoria, minimo 8 caracteres (mayuscula, minuscula y numero)
//   - /login    -> Nombre de usuario: obligatorio, minimo 4 caracteres
//   - /login    -> Contrasena: obligatoria (no puede quedar vacia tras perder foco)

import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { config } from "../lib/config.mjs";
import { crearDriver } from "../lib/driver.mjs";
import {
  abrirLogin,
  abrirRegistro,
  capturar,
  validarCampoEnTiempoReal,
} from "../lib/acciones.mjs";

let driver;

before(async () => {
  driver = await crearDriver();
});

after(async () => {
  if (driver) await driver.quit();
});

test(
  "AUT-03 CP-09 los campos de registro y login se validan en tiempo real con borde rojo y mensaje de error",
  { timeout: 240000 },
  async () => {
    const fallos = [];

    // Paso 1: validar campos del formulario de registro (/registro)
    await abrirRegistro(driver);
    for (const campo of config.validacionCampos.registro) {
      const resultado = await validarCampoEnTiempoReal(driver, campo);
      console.log(
        `      [registro] ${campo.nombre} (valor="${campo.valorInvalido}"): ` +
          `bordeRojo=${resultado.bordeRojo} (${resultado.borderColor}) | ` +
          `mensaje="${resultado.mensaje || "ninguno"}"`
      );
      if (!resultado.bordeRojo || !resultado.tieneMensaje) {
        fallos.push(
          `${campo.nombre}: valor="${campo.valorInvalido}" -> ` +
            `bordeRojo=${resultado.bordeRojo}, mensaje=${resultado.tieneMensaje ? `"${resultado.mensaje}"` : "ninguno"}`
        );
      }
    }
    await capturar(driver, "AUT-03-01-registro-validacion-campos");

    // Paso 2: validar campos del formulario de inicio de sesion (/login)
    await abrirLogin(driver);
    for (const campo of config.validacionCampos.login) {
      const resultado = await validarCampoEnTiempoReal(driver, campo);
      console.log(
        `      [login] ${campo.nombre} (valor="${campo.valorInvalido || "(vacio)"}"): ` +
          `bordeRojo=${resultado.bordeRojo} (${resultado.borderColor}) | ` +
          `mensaje="${resultado.mensaje || "ninguno"}"`
      );
      if (!resultado.bordeRojo || !resultado.tieneMensaje) {
        fallos.push(
          `${campo.nombre}: valor="${campo.valorInvalido || "(vacio)"}" -> ` +
            `bordeRojo=${resultado.bordeRojo}, mensaje=${resultado.tieneMensaje ? `"${resultado.mensaje}"` : "ninguno"}`
        );
      }
    }
    await capturar(driver, "AUT-03-02-login-validacion-campos");

    assert.equal(
      fallos.length,
      0,
      `CP-09 NO IMPLEMENTADO: los campos de registro y login no validan ni ` +
        `notifican errores en tiempo real al ser rellenados (borde rojo + mensaje ` +
        `debajo del campo). Campos sin notificacion: ${fallos.join("; ")}. ` +
        `En Login.jsx y Register.jsx, useForm() no usa mode "onChange"/"onBlur", ` +
        `no define reglas de longitud/formato ni renderiza formState.errors.`
    );
  }
);
