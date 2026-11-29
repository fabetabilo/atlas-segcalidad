import fs from "node:fs/promises";
import path from "node:path";
import { By, until } from "selenium-webdriver";
import { config } from "./config.mjs";

const SELECTOR = {
  usuario: By.css('[data-testid="input-nombre-usuario"]'),
  password: By.css('[data-testid="input-password"]'),
  entrar: By.css('[data-testid="button-login"]'),
  aviso: By.css("[data-sonner-toast]"),
};

/**
 * Estado del boton de ingreso: true habilitado, false deshabilitado,
 * null si ya no esta en pantalla (la aplicacion navego a otra vista).
 *
 * Se vuelve a buscar el elemento en cada consulta porque React lo re-renderiza
 * al cambiar su etiqueta entre "Entrar" e "Ingresando...".
 */
async function botonHabilitado(driver) {
  try {
    const boton = await driver.findElement(SELECTOR.entrar);
    return await boton.isEnabled();
  } catch {
    return null;
  }
}

async function enLogin(driver) {
  return (await driver.getCurrentUrl()).includes("/login");
}

/**
 * Senal definitiva de acceso concedido: la aplicacion guarda el token JWT en
 * localStorage al autenticar. Es mas fiable que la URL, porque el formulario se
 * rehabilita un instante antes de que React procese la navegacion a /home.
 */
async function tieneSesion(driver) {
  try {
    return await driver.executeScript(
      "return Boolean(window.localStorage.getItem('token'));"
    );
  } catch {
    return false;
  }
}

/** Texto de los avisos flotantes visibles, para registro en el log. */
async function textoAvisos(driver) {
  const textos = [];
  for (const aviso of await driver.findElements(SELECTOR.aviso)) {
    const texto = (await aviso.getText()).replace(/\s+/g, " ").trim();
    if (texto) textos.push(texto);
  }
  return textos;
}

async function diagnostico(driver) {
  return `url=${await driver.getCurrentUrl()} | sesion=${await tieneSesion(
    driver
  )} | boton habilitado=${await botonHabilitado(driver)} | avisos=[${(await textoAvisos(driver)).join(" / ") || "ninguno"}]`;
}

export async function abrirLogin(driver) {
  await driver.get(`${config.baseUrl}/login`);
  // Descarta cualquier sesion de una ejecucion anterior
  await driver.executeScript("window.localStorage.clear();");
  await driver.navigate().refresh();
  await driver.wait(until.elementLocated(SELECTOR.usuario), config.esperaAccion);
}

/**
 * Ejecuta un intento de inicio de sesion y espera su resultado.
 * Devuelve "sesion-iniciada" si el sistema concede el acceso,
 * o "rechazado" si lo deniega.
 *
 * El resultado NO se deduce de los avisos flotantes: desaparecen solos y los
 * gestiona React, por lo que no son un indicador estable. Se usa el ciclo del
 * boton de ingreso, que se deshabilita mientras la peticion esta en curso.
 */
export async function intentarLogin(driver, usuario, password) {
  const campoUsuario = await driver.wait(
    until.elementLocated(SELECTOR.usuario),
    config.esperaAccion
  );
  const campoPassword = await driver.findElement(SELECTOR.password);

  await driver.wait(
    async () => (await botonHabilitado(driver)) === true,
    config.esperaAccion,
    "El boton de ingreso no quedo disponible para un nuevo intento"
  );

  await campoUsuario.clear();
  await campoUsuario.sendKeys(usuario);
  await campoPassword.clear();
  await campoPassword.sendKeys(password);
  await (await driver.findElement(SELECTOR.entrar)).click();

  // Fase 1: confirmar que el formulario se envio de verdad. El backend simula
  // 4 s de latencia, asi que el estado deshabilitado es facil de observar.
  try {
    await driver.wait(
      async () => !(await enLogin(driver)) || (await botonHabilitado(driver)) === false,
      config.esperaAccion
    );
  } catch {
    throw new Error(
      `El formulario no se envio: el boton de ingreso nunca paso a deshabilitado. ${await diagnostico(
        driver
      )}`
    );
  }

  // Fase 2: la aplicacion sale de /login (acceso concedido) o el boton vuelve
  // a habilitarse sin salir de /login (acceso denegado).
  let resultado;
  try {
    resultado = await driver.wait(async () => {
      if (!(await enLogin(driver)) || (await tieneSesion(driver))) return "sesion-iniciada";

      if ((await botonHabilitado(driver)) === true) {
        // El boton se rehabilita antes de que se procese la navegacion en caso
        // de exito, por lo que el rechazo se confirma tras una pausa breve.
        await driver.sleep(1500);
        return !(await enLogin(driver)) || (await tieneSesion(driver))
          ? "sesion-iniciada"
          : "rechazado";
      }
      return null;
    }, config.esperaAccion);
  } catch {
    throw new Error(
      `El intento de inicio de sesion no produjo resultado en ${config.esperaAccion} ms. ${await diagnostico(
        driver
      )}`
    );
  }

  const avisos = await textoAvisos(driver);
  if (avisos.length) console.log(`      aviso en pantalla: ${avisos.join(" / ")}`);

  return resultado;
}

/** Guarda una captura de pantalla en la carpeta de evidencia. */
export async function capturar(driver, nombre) {
  await fs.mkdir(config.carpetaEvidencia, { recursive: true });
  const archivo = path.join(config.carpetaEvidencia, `${nombre}.png`);
  await fs.writeFile(archivo, await driver.takeScreenshot(), "base64");
  console.log(`      evidencia: ${archivo}`);
  return archivo;
}
