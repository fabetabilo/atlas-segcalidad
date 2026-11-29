const API_URL = process.env.API_URL || "http://localhost:4450";
const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:3350";
const CHROME_URL = process.env.CHROME_URL || "http://localhost:4444";

const TIMEOUT_MS = Number(process.env.TIMEOUT_MS || 120000);
const INTERVALO_MS = 3000;

const destinos = [
  {
    nombre: "Backend  (API Atlas)",
    url: `${API_URL}/`,
    // la raiz de la api responde { name: "Atlas", status: "ok" }
    listo: async (r) => (await r.json())?.status === "ok",
  },
  {
    nombre: "Frontend (SPA Atlas)",
    url: `${FRONTEND_URL}/`,
    listo: async (r) => r.ok,
  },
  {
    nombre: "Chrome   (Selenium)",
    url: `${CHROME_URL}/status`,
    // selenium standalone expone { value: { ready: true } } cuando acepta sesiones
    listo: async (r) => (await r.json())?.value?.ready === true,
  },
];

async function esperar(destino) {
  const limite = Date.now() + TIMEOUT_MS;
  let motivo = "sin respuesta";

  while (Date.now() < limite) {
    try {
      const respuesta = await fetch(destino.url, {
        signal: AbortSignal.timeout(5000),
      });
      if (await destino.listo(respuesta)) return true;
      motivo = `responde HTTP ${respuesta.status} pero aun no esta listo`;
    } catch (error) {
      motivo = error.message;
    }
    await new Promise((continuar) => setTimeout(continuar, INTERVALO_MS));
  }

  console.error(`  [FALLO] ${destino.nombre}  ${destino.url}`);
  console.error(`          ${motivo}`);
  return false;
}

console.log("Verificando el entorno de pruebas de Atlas");
console.log(`Tiempo maximo de espera por servicio: ${TIMEOUT_MS / 1000}s\n`);

let entornoListo = true;

for (const destino of destinos) {
  const inicio = Date.now();
  if (await esperar(destino)) {
    const segundos = ((Date.now() - inicio) / 1000).toFixed(1);
    console.log(`  [OK]    ${destino.nombre}  ${destino.url}  (${segundos}s)`);
  } else {
    entornoListo = false;
  }
}

console.log("");

if (!entornoListo) {
  console.error("El entorno NO esta listo.");
  console.error("Revisa el estado y los registros de los contenedores:");
  console.error("  docker compose -f docker-compose.yml -f TESTS/docker-compose.tests.yml ps");
  console.error("  docker compose -f docker-compose.yml -f TESTS/docker-compose.tests.yml logs --tail 50");
  process.exit(1);
}

console.log("Entorno listo para ejecutar las pruebas :)");
console.log(`Navegador observable en http://localhost:${process.env.PORT_CHROME_VNC || 7900}`);
