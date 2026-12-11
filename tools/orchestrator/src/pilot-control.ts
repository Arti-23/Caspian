import { openPilotControl, type PilotMode } from "./state/pilot-control.ts";

const transitions = new Map<string, { mode: PilotMode; reason?: string }>([
  ["pause", { mode: "paused", reason: "Pausa solicitada por el operador" }],
  ["resume", { mode: "ready" }],
  ["stop", { mode: "stopped", reason: "Parada solicitada por el operador" }],
]);

function controlPilot(database: string, action: string) {
  const transition = transitions.get(action);
  if (action !== "status" && !transition) {
    throw new RangeError("Acción inválida. Usá status, pause, resume o stop.");
  }
  const pilot = openPilotControl(database, action === "status");
  try {
    if (transition && !pilot.setPilotMode(transition.mode, transition.reason) && transition.mode !== "stopped") {
      throw new RangeError("El piloto está detenido. Ese estado es definitivo para esta base.");
    }
    console.log(`Estado del piloto: ${pilot.pilotMode()}`);
  } finally {
    pilot.close();
  }
}

const [, , database, action, ...rest] = process.argv;
if (!database || !action || rest.length) {
  console.error("Uso: node tools/orchestrator/src/pilot-control.ts <archivo.sqlite> <status|pause|resume|stop>");
  process.exitCode = 1;
} else {
  try {
    controlPilot(database, action);
  } catch (error) {
    console.error(error instanceof RangeError ? error.message : "No se pudo abrir o actualizar la base existente del piloto.");
    process.exitCode = 1;
  }
}
