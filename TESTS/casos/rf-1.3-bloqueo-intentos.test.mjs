// AUT-01 | RF-1.3 - Bloqueo temporal tras intentos fallidos
//
// Requisito (ERS v2.0, RF-1.3): "El sistema debe implementar bloqueo temporal
// tras N intentos fallidos". Criterio de aceptacion: el bloqueo ocurre tras 5
// intentos fallidos y dura 15 minutos.
//
// Esta prueba verifica la ACTIVACION del bloqueo. El desbloqueo a los 15
// minutos no se automatiza: mantener el pipeline en espera ese tiempo no
// aporta valor, por lo que se verifica de forma manual.

import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { config } from "../lib/config.mjs";
import { crearDriver } from "../lib/driver.mjs";
import { abrirLogin, capturar, intentarLogin } from "../lib/acciones.mjs";

let driver;

before(async () => {
  driver = await crearDriver();
});

after(async () => {
  if (driver) await driver.quit();
});

test(
  "AUT-01 RF-1.3 el sistema bloquea el acceso tras agotar los intentos permitidos",
  { timeout: 240000 },
  async () => {
    await abrirLogin(driver);
    // Paso 1: agotar los intentos permitidos con contrasena incorrecta
    for (let intento = 1; intento <= config.intentosPermitidos; intento++) {
      const resultado = await intentarLogin(
        driver,
        config.usuario,
        config.passwordInvalida
      );
      console.log(
        `      intento ${intento}/${config.intentosPermitidos} con credencial invalida: ${resultado}`
      );
      assert.equal(
        resultado,
        "rechazado",
        `El intento ${intento} con contrasena incorrecta debio ser rechazado`
      );
    }

    await capturar(driver, "AUT-01-01-tras-agotar-los-intentos");

    // Paso 2: intento siguiente con la contrasena CORRECTA.
    // Si RF-1.3 esta implementado, la cuenta sigue bloqueada y el acceso se deniega aunque la credencial sea valida.
    const resultado = await intentarLogin(
      driver,
      config.usuario,
      config.passwordValida
    );
    console.log(`      intento siguiente con credencial valida: ${resultado}`);

    await capturar(driver, "AUT-01-02-intento-con-credencial-valida");

    assert.equal(
      resultado,
      "rechazado",
      `RF-1.3 NO IMPLEMENTADO: tras ${config.intentosPermitidos} intentos fallidos ` +
        `el sistema concedio el acceso con la credencial valida. Se esperaba que la ` +
        `cuenta permaneciera bloqueada durante 15 minutos. No existe conteo de ` +
        `intentos en el backend ni campos para registrarlo en la tabla usuarios.`
    );
  }
);
