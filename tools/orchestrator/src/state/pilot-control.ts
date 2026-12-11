import { DatabaseSync } from "node:sqlite";
import { pathToFileURL } from "node:url";

export type PilotMode = "ready" | "paused" | "stopped";

export function pilotControl(database: DatabaseSync) {
  function pilotMode(): PilotMode {
    const row = database.prepare("SELECT mode FROM pilot_control WHERE id = 1").get();
    return row ? row.mode as PilotMode : "paused";
  }

  function setPilotMode(mode: PilotMode, reason?: string): boolean {
    return database.prepare(`
      INSERT INTO pilot_control (id, mode, reason) VALUES (1, ?, ?)
      ON CONFLICT (id) DO UPDATE SET mode = excluded.mode, reason = excluded.reason WHERE pilot_control.mode <> 'stopped'
    `).run(mode, reason ?? null).changes === 1;
  }

  return { pilotMode, setPilotMode };
}

export function openPilotControl(path: string, readOnly: boolean) {
  const uri = pathToFileURL(path);
  uri.searchParams.set("mode", readOnly ? "ro" : "rw");
  const database = new DatabaseSync(uri.href, { readOnly, timeout: 2_000 });
  try {
    const row = database.prepare(`
      SELECT COUNT(*) AS tables FROM sqlite_schema
      WHERE type = 'table' AND name IN ('attempt', 'pilot_control')
    `).get();
    if (row?.tables !== 2) throw new Error("Base de estado incompatible");
    return { ...pilotControl(database), close: () => database.close() };
  } catch (error) {
    database.close();
    throw error;
  }
}
