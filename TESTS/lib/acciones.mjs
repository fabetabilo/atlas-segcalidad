import fs from "node:fs/promises";
import path from "node:path";
import { By, Key, until } from "selenium-webdriver";
import { config } from "./config.mjs";

const SELECTOR = {
  usuario: By.css('[data-testid="input-nombre-usuario"]'),
  password: By.css('[data-testid="input-password"]'),
  entrar: By.css('[data-testid="button-login"]'),
  aviso: By.css("[data-sonner-toast]"),
  contratoCliente: By.css('[data-testid="select-contrato-cliente"]'),
  contratoTitulo: By.css('[data-testid="input-contrato-titulo"]'),
  contratoFechaInicio: By.css('[data-testid="input-contrato-fecha-inicio"]'),
  contratoFechaFin: By.css('[data-testid="input-contrato-fecha-fin"]'),
  contratoDescripcion: By.css('[data-testid="input-contrato-descripcion"]'),
  contratoArchivo: By.css('[data-testid="input-contrato-archivo"]'),
  contratoGuardar: By.css('[data-testid="button-contrato-guardar"]'),
};

const EQUIVALENTES_ACCEPT = {
  pdf: [".pdf", "application/pdf"],
  doc: [".doc", "application/msword"],
  ppt: [".ppt", "application/vnd.ms-powerpoint"],
  jpg: [".jpg", ".jpeg", "image/jpeg", "image/*"],
  png: [".png", "image/png", "image/*"],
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

/**
 * Abre la ruta de creacion de contratos (/contratos/nuevo) y espera a que el
 * formulario y su campo de adjuntos esten listos en pantalla.
 */
export async function abrirNuevoContrato(driver) {
  await driver.get(`${config.baseUrl}/contratos/nuevo`);
  const inputArchivo = await driver.wait(
    until.elementLocated(SELECTOR.contratoArchivo),
    config.esperaAccion,
    "No se cargo el formulario de nuevo contrato (/contratos/nuevo)"
  );
  await driver.wait(until.elementIsVisible(inputArchivo), config.esperaAccion);
  return inputArchivo;
}

/**
 * Inspecciona las capacidades del <input type="file"> de contratos:
 * si permite seleccion multiple, que formatos declara en `accept`,
 * cuales formatos requeridos faltan y el texto de ayuda visible.
 */
export async function inspeccionarCampoDocumentos(driver, formatosRequeridos) {
  const inputArchivo = await driver.findElement(SELECTOR.contratoArchivo);
  const info = await driver.executeScript(
    `
    const el = arguments[0];
    const formControl = el.closest(".MuiFormControl-root");
    const helper = formControl ? formControl.querySelector(".MuiFormHelperText-root") : null;
    return {
      multiple: Boolean(el.multiple),
      accept: el.getAttribute("accept") || "",
      ayuda: helper ? helper.textContent.trim() : "",
    };
    `,
    inputArchivo
  );

  const tokens = info.accept
    .split(",")
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);

  const sinRestriccion = tokens.length === 0 || tokens.includes("*/*");
  const formatosFaltantes = sinRestriccion
    ? []
    : formatosRequeridos.filter((fmt) => {
        const equivalentes = EQUIVALENTES_ACCEPT[fmt.toLowerCase()] || [`.${fmt.toLowerCase()}`];
        return !equivalentes.some((eq) => tokens.includes(eq));
      });

  return {
    ...info,
    formatosFaltantes,
  };
}

/**
 * Intenta seleccionar multiples archivos en una sola operacion sobre el campo
 * de adjuntos del contrato. Si el navegador rechaza multiples rutas porque el
 * <input type="file"> carece del atributo `multiple`, captura el rechazo de
 * forma controlada para documentar el hallazgo en la asercion.
 */
export async function intentarAdjuntarMultiplesArchivos(driver, rutasArchivos) {
  const inputArchivo = await driver.findElement(SELECTOR.contratoArchivo);
  let error = null;

  try {
    await inputArchivo.sendKeys(rutasArchivos.join("\n"));
  } catch (err) {
    error = err.message || String(err);
  }

  const nombres = await driver.executeScript(
    "return Array.from(arguments[0].files || []).map((f) => f.name);",
    inputArchivo
  );

  return {
    adjuntados: nombres.length,
    nombres,
    error,
  };
}

/**
 * Completa los campos requeridos del formulario de contrato y envia la
 * solicitud. Se usa cuando el formulario admite multiples archivos para
 * verificar el flujo completo de guardado.
 */
export async function guardarContratoConAdjuntos(driver, datos) {
  // Selecciona el primer cliente disponible en el selector de MUI
  const inputCliente = await driver.findElement(SELECTOR.contratoCliente);
  const combobox = await driver.executeScript(
    'return arguments[0].parentElement.querySelector(\'[role="combobox"]\');',
    inputCliente
  );
  await combobox.click();

  const opciones = await driver.wait(async () => {
    const items = await driver.findElements(By.css('li[role="option"]'));
    return items.length > 1 ? items : null;
  }, config.esperaAccion, "No se cargaron clientes para seleccionar en el contrato");
  await opciones[1].click();

  await (await driver.findElement(SELECTOR.contratoTitulo)).sendKeys(datos.titulo);
  await driver.executeScript(
    `
    const setVal = (el, val) => {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
      setter.call(el, val);
      el.dispatchEvent(new Event("input", { bubbles: true }));
      el.dispatchEvent(new Event("change", { bubbles: true }));
    };
    setVal(arguments[0], arguments[1]);
    setVal(arguments[2], arguments[3]);
    `,
    await driver.findElement(SELECTOR.contratoFechaInicio),
    datos.fechaInicio,
    await driver.findElement(SELECTOR.contratoFechaFin),
    datos.fechaFin
  );
  if (datos.descripcion) {
    await (await driver.findElement(SELECTOR.contratoDescripcion)).sendKeys(datos.descripcion);
  }

  await (await driver.findElement(SELECTOR.contratoGuardar)).click();

  await driver.wait(
    async () => !(await driver.getCurrentUrl()).includes("/contratos/nuevo"),
    config.esperaAccion,
    `El contrato no termino de guardarse en ${config.esperaAccion} ms`
  );
}

/**
 * Abre la pantalla de registro (/registro) limpiando cualquier sesion previa
 * y espera a que el primer campo este disponible.
 */
export async function abrirRegistro(driver) {
  await driver.get(`${config.baseUrl}/registro`);
  await driver.executeScript("window.localStorage.clear();");
  await driver.navigate().refresh();
  await driver.wait(
    until.elementLocated(By.css('[data-testid="input-registro-nombre-usuario"]')),
    config.esperaAccion,
    "No se cargo el formulario de registro (/registro)"
  );
}

/**
 * Rellena un campo con un valor invalido, dispara la perdida de foco (Tab)
 * sin enviar el formulario y verifica si el campo muestra borde rojo y una
 * notificacion de error visible debajo de el.
 */
export async function validarCampoEnTiempoReal(driver, campo) {
  const input = await driver.wait(
    until.elementLocated(By.css(`[data-testid="${campo.testId}"]`)),
    config.esperaAccion,
    `No se encontro el campo ${campo.testId}`
  );
  await driver.wait(until.elementIsVisible(input), config.esperaAccion);

  await input.click();
  await input.clear();
  if (campo.valorInvalido === "") {
    // Escribe y borra un caracter para disparar onChange y dejar el campo vacio
    await input.sendKeys("x", Key.BACK_SPACE);
  } else {
    await input.sendKeys(campo.valorInvalido);
  }
  await input.sendKeys(Key.TAB);
  await driver.sleep(200);

  return await driver.executeScript(
    `
    const el = arguments[0];
    const estilo = window.getComputedStyle(el);
    const borderColor = estilo.borderTopColor || estilo.borderColor || "";

    const esColorRojo = (color) => {
      const match = String(color).match(/rgba?\\(\\s*(\\d+)\\s*,\\s*(\\d+)\\s*,\\s*(\\d+)/i);
      if (!match) return false;
      const r = Number(match[1]);
      const g = Number(match[2]);
      const b = Number(match[3]);
      return r >= 150 && r > g * 1.5 && r > b * 1.5;
    };

    const clases = typeof el.className === "string" ? el.className : "";
    const bordeRojo =
      esColorRojo(borderColor) ||
      /\\bborder-(red|rose|error|danger)\\b/i.test(clases);

    // Busca mensajes de error visibles debajo del input dentro de su contenedor
    // o referenciados por aria-describedby / aria-errormessage.
    const textos = [];
    const agregarSiVisible = (nodo) => {
      if (!nodo || nodo === el || nodo.tagName === "LABEL") return;
      const st = window.getComputedStyle(nodo);
      if (st.display === "none" || st.visibility === "hidden" || Number(st.opacity) === 0) return;
      const txt = (nodo.textContent || "").replace(/\\s+/g, " ").trim();
      if (txt && !textos.includes(txt)) textos.push(txt);
    };

    const contenedor = el.parentElement;
    if (contenedor) {
      let hermano = el.nextElementSibling;
      while (hermano) {
        agregarSiVisible(hermano);
        hermano = hermano.nextElementSibling;
      }
      for (const alerta of contenedor.querySelectorAll('[role="alert"], .error, .text-red-500, .text-red-600, .MuiFormHelperText-root.Mui-error')) {
        agregarSiVisible(alerta);
      }
    }

    for (const attr of ["aria-errormessage", "aria-describedby"]) {
      const ids = (el.getAttribute(attr) || "").split(/\\s+/).filter(Boolean);
      for (const id of ids) {
        agregarSiVisible(document.getElementById(id));
      }
    }

    return {
      bordeRojo,
      borderColor,
      ariaInvalid: el.getAttribute("aria-invalid") === "true",
      tieneMensaje: textos.length > 0,
      mensaje: textos.join(" / "),
    };
    `,
    input
  );
}
