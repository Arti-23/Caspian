import { readExecutionReport } from "./state/executions.ts";

function localDate(date: Date): string {
  const year = String(date.getFullYear()).padStart(4, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function printDailyReport(database: string, date: string) {
  const start = new Date(`${date}T00:00:00`);
  if (!/^\d{4}-\d{2}-\d{2}$/u.test(date) || !Number.isFinite(start.getTime()) ||
      localDate(start) !== date || start.getTime() < 0) {
    throw new RangeError("Fecha inválida. Usá AAAA-MM-DD.");
  }
  const end = new Date(start);
  end.setHours(24, 0, 0, 0);
  const { attempts, usage, deferred } = readExecutionReport(database, start.getTime(), end.getTime());

  console.log(`Reporte de Caspian · ${date} (hora local)`);
  console.log("\nIntentos finalizados");
  if (attempts.length === 0) console.log("Sin intentos finalizados.");
  for (const attempt of attempts) {
    const issue = /^(?:[0-9]+|[A-Z][A-Z0-9]*-[0-9]+)$/u.test(attempt.issueId) ? `#${attempt.issueId}` : "Issue sin referencia pública";
    const sha = attempt.headSha && /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/u.test(attempt.headSha) ? attempt.headSha : "sin registrar";
    console.log(`${issue} · intento ${attempt.number} · ${attempt.status} · SHA ${sha} · checks ${attempt.checksOutcome ?? "sin resultado"}`);
  }
  console.log(`Reservas diferidas antes de iniciar: ${deferred.length}.`);

  console.log("\nUso observado por rol");
  if (usage.length === 0) console.log("Sin eventos de uso.");
  for (const role of usage) {
    console.log(`${role.role} · entrada ${role.inputTokens ?? "desconocida"} (${role.cachedInputTokens ?? "desconocida"} en caché) · salida ${role.outputTokens ?? "desconocida"} · eventos sin medición ${role.unmeasured}`);
  }
}

const [, , database, date = localDate(new Date()), ...rest] = process.argv;
if (!database || rest.length || database === ":memory:") {
  console.error("Uso: node tools/orchestrator/src/daily-report.ts <archivo.sqlite> [AAAA-MM-DD]");
  process.exitCode = 1;
} else {
  try {
    printDailyReport(database, date);
  } catch (error) {
    console.error(error instanceof RangeError ? error.message : "No se pudo leer la base de estado del orquestador.");
    process.exitCode = 1;
  }
}
