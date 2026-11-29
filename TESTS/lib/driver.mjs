import { Builder } from "selenium-webdriver";
import chrome from "selenium-webdriver/chrome.js";
import remote from "selenium-webdriver/remote/index.js";
import { config } from "./config.mjs";

export async function crearDriver() {
  const opciones = new chrome.Options();

  // No se usa --headless a proposito: el visor noVNC del contenedor debe
  // mostrar la ejecucion para poder capturar la evidencia visual del informe.
  opciones.addArguments(
    "--no-sandbox",
    "--disable-dev-shm-usage",
    "--disable-gpu",
    `--window-size=${config.ventana.width},${config.ventana.height}`
  );

  let constructor = new Builder().forBrowser("chrome").setChromeOptions(opciones);
  if (!config.local) constructor = constructor.usingServer(config.seleniumUrl);

  const driver = await constructor.build();
  // Permite subir archivos locales hacia el contenedor remoto atlas-chrome
  if (!config.local) driver.setFileDetector(new remote.FileDetector());
  await driver.manage().setTimeouts({ pageLoad: config.esperaAccion });
  await driver.manage().window().setRect(config.ventana);

  console.log(
    `      navegador: ${config.local ? "local" : config.seleniumUrl}  |  sitio: ${config.baseUrl}`
  );
  return driver;
}
