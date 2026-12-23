import { execFileSync } from "node:child_process";
import { realpathSync, statSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import type { CodexTurn } from "../adapters/codex-events.ts";
import { pilotControl } from "./pilot-control.ts";
import { maxAttempts, maxConcurrent, normalizeScope, overlaps } from "../scheduler/select.ts";

type Phase = "running" | "reviewing" | "checks";
type Outcome = "merged" | "failed" | "blocked" | "paused" | "interrupted";
type Role = "planner" | "implementer" | "reviewer" | "coordinator";
type Usage = Extract<CodexTurn, { status: "completed" }>["usage"];

type Lease = {
  id: string;
  issueId: string;
  owner: string;
  worktree: string;
  baseSha: string;
  now: number;
  expires: number;
  paths?: readonly string[];
  pendingWorktree?: boolean;
  previousAttemptId?: string;
};

type Attempt = {
  id: string;
  issueId: string;
  owner: string;
  worktree: string;
  baseSha: string;
  number: number;
  status: Phase | Outcome;
  started: number;
  expires: number;
  ended: number | null;
  headSha: string | null;
  review: string | null;
  checks: string | null;
  checksOutcome: "passed" | "failed" | null;
  error: string | null;
  setupPending: 0 | 1;
};

type Evidence = Partial<Pick<Attempt, "headSha" | "review" | "error">>;
type CheckEvidence = { checks?: { outcome: "passed" | "failed"; detail: string } };
type Acquisition = { kind: "acquired" | "existing"; attempt: Attempt } | { kind: "busy" | "exhausted" | "settled" };

const readAttempt = `
  SELECT id, issue_id AS issueId, owner, worktree, base_sha AS baseSha, ordinal AS number,
    status, started, expires, ended, head_sha AS headSha, review, checks, checks_outcome AS checksOutcome, error,
    EXISTS (SELECT 1 FROM attempt_setup WHERE attempt_id = attempt.id AND ready IS NULL) AS setupPending
  FROM attempt`;

function timestamp(value: number): void {
  if (!Number.isSafeInteger(value) || value < 0) throw new RangeError("Expected a timestamp in milliseconds");
}

function duration(now: number, expires: number): void {
  timestamp(now);
  timestamp(expires);
  if (expires <= now) throw new RangeError("Lease expiration must be after the current time");
}

function canonicalWorktree(location: string, allowMissing: boolean, pendingWorktree: boolean): string {
  let path = resolve(location);
  if (pendingWorktree) path = join(realpathSync.native(dirname(path)), basename(path));
  try {
    path = realpathSync.native(path);
    if (!statSync(path).isDirectory()) throw new TypeError("A lease requires a worktree directory");
    const env = { ...process.env };
    for (const name of ["GIT_DIR", "GIT_WORK_TREE", "GIT_COMMON_DIR", "GIT_CEILING_DIRECTORIES"]) delete env[name];
    const root = execFileSync("git", ["rev-parse", "--show-toplevel"], {
      cwd: path, env, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: 5_000,
    }).replace(/\r?\n$/u, "");
    path = realpathSync.native(root);
  } catch (error) {
    if ((!allowMissing && !pendingWorktree) || (error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
  return process.platform === "win32" ? path.toLowerCase() : path;
}

// The coordinator supplies sanitized evidence and performs process and Git checks before recording them.
export function openExecutionStore(path: string) {
  const database = new DatabaseSync(path, { timeout: 2_000 });
  database.exec(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS attempt (
      id TEXT PRIMARY KEY NOT NULL,
      issue_id TEXT NOT NULL,
      owner TEXT NOT NULL,
      worktree TEXT NOT NULL,
      base_sha TEXT NOT NULL,
      ordinal INTEGER NOT NULL CHECK (ordinal BETWEEN 1 AND ${maxAttempts}),
      status TEXT NOT NULL CHECK (status IN ('running', 'reviewing', 'checks', 'merged', 'failed', 'blocked', 'paused', 'interrupted')),
      started INTEGER NOT NULL CHECK (started >= 0),
      expires INTEGER NOT NULL CHECK (expires > started),
      ended INTEGER CHECK (ended >= started),
      head_sha TEXT,
      review TEXT,
      checks TEXT,
      checks_outcome TEXT CHECK (checks_outcome IN ('passed', 'failed')),
      error TEXT,
      UNIQUE (issue_id, ordinal),
      CHECK ((ended IS NULL) = (status IN ('running', 'reviewing', 'checks')))
    ) STRICT;
    CREATE UNIQUE INDEX IF NOT EXISTS active_issue ON attempt(issue_id) WHERE ended IS NULL;
    CREATE UNIQUE INDEX IF NOT EXISTS active_worktree ON attempt(worktree) WHERE ended IS NULL;
    CREATE TABLE IF NOT EXISTS attempt_path (
      attempt_id TEXT NOT NULL REFERENCES attempt(id),
      path TEXT NOT NULL,
      PRIMARY KEY (attempt_id, path)
    ) STRICT;
    CREATE TABLE IF NOT EXISTS attempt_setup (
      attempt_id TEXT PRIMARY KEY NOT NULL REFERENCES attempt(id),
      ready INTEGER
    ) STRICT;
    CREATE TABLE IF NOT EXISTS attempt_launch (
      attempt_id TEXT PRIMARY KEY REFERENCES attempt(id)
    );
    CREATE TABLE IF NOT EXISTS deferred_launch (
      id TEXT PRIMARY KEY,
      issue_id TEXT NOT NULL,
      reserved INTEGER NOT NULL,
      deferred INTEGER NOT NULL,
      reservation TEXT NOT NULL
    ) STRICT;
    CREATE TABLE IF NOT EXISTS review_launch (
      attempt_id TEXT PRIMARY KEY REFERENCES attempt(id)
    );
    CREATE TABLE IF NOT EXISTS check_launch (
      attempt_id TEXT PRIMARY KEY REFERENCES attempt(id)
    );
    CREATE TABLE IF NOT EXISTS pilot_control (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      mode TEXT NOT NULL CHECK (mode IN ('ready', 'paused', 'stopped')),
      reason TEXT
    );
    CREATE TABLE IF NOT EXISTS timeout_diagnostic (
      attempt_id TEXT PRIMARY KEY REFERENCES attempt(id),
      recorded INTEGER NOT NULL,
      message TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS usage (
      attempt_id TEXT NOT NULL REFERENCES attempt(id),
      event_id TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('planner', 'implementer', 'reviewer', 'coordinator')),
      occurred INTEGER NOT NULL CHECK (occurred >= 0),
      input INTEGER CHECK (input >= 0),
      cached INTEGER CHECK (cached BETWEEN 0 AND input),
      output INTEGER CHECK (output >= 0),
      PRIMARY KEY (attempt_id, event_id),
      CHECK ((input IS NULL) = (cached IS NULL) AND (input IS NULL) = (output IS NULL))
    ) STRICT;
  `);

  const { pilotMode, setPilotMode } = pilotControl(database);

  function getAttempt(id: string): Attempt | undefined {
    return database.prepare(readAttempt + " WHERE id = ?").get(id) as Attempt | undefined;
  }

  function latestAttempts(): Attempt[] {
    return database.prepare(readAttempt + `
      WHERE (issue_id, ordinal) IN (SELECT issue_id, MAX(ordinal) FROM attempt GROUP BY issue_id)
      ORDER BY issue_id
    `).all() as Attempt[];
  }

  function attemptPaths(id: string): string[] {
    return database.prepare("SELECT path FROM attempt_path WHERE attempt_id = ? ORDER BY path")
      .all(id).map((row) => String(row.path));
  }

  function acquire(lease: Lease): Acquisition {
    duration(lease.now, lease.expires);
    if (![lease.id, lease.issueId, lease.owner, lease.worktree, lease.baseSha].every((text) => text.trim())) {
      throw new TypeError("Lease identity and worktree are required");
    }
    const paths = normalizeScope(lease.paths ?? []);
    if (lease.paths && (paths.length === 0 || paths.length !== lease.paths.length)) {
      throw new TypeError("An attempt requires valid scoped paths");
    }
    const requestedPaths = [...new Set(paths)].sort();

    database.exec("BEGIN IMMEDIATE");
    try {
      if (database.prepare("SELECT 1 FROM deferred_launch WHERE id = ?").get(lease.id)) {
        throw new Error("Deferred reservation IDs cannot be reused");
      }
      const existing = getAttempt(lease.id);
      const worktree = canonicalWorktree(lease.worktree, existing !== undefined, lease.pendingWorktree ?? false);
      let result: Acquisition;
      if (existing) {
        const storedPaths = attemptPaths(lease.id);
        if (existing.issueId !== lease.issueId || existing.owner !== lease.owner ||
          existing.worktree !== worktree || existing.baseSha !== lease.baseSha ||
          JSON.stringify(storedPaths) !== JSON.stringify(requestedPaths)) {
          throw new Error("Attempt ID was already used for a different lease");
        }
        result = { kind: "existing", attempt: existing };
      } else {
        const latest = database.prepare(readAttempt + " WHERE issue_id = ? ORDER BY ordinal DESC LIMIT 1")
          .get(lease.issueId) as Attempt | undefined;
        const capacity = database.prepare(`
          SELECT COUNT(*) AS active, COUNT(CASE WHEN worktree = ? THEN 1 END) AS occupied
          FROM attempt WHERE ended IS NULL
        `).get(worktree);
        const activePaths = database.prepare(`
          SELECT attempt_path.path FROM attempt
          LEFT JOIN attempt_path ON attempt_path.attempt_id = attempt.id WHERE attempt.ended IS NULL
        `).all();
        const collision = activePaths.length > 0 && (requestedPaths.length === 0 || activePaths.some(({ path }) =>
          typeof path !== "string" || requestedPaths.some((requested) => overlaps(requested, path)),
        ));
        if ((lease.previousAttemptId !== undefined && latest?.id !== lease.previousAttemptId) ||
          latest?.ended === null || capacity?.occupied !== 0 || Number(capacity.active) >= maxConcurrent || collision) {
          // Expiry is not proof that a prior process has stopped.
          result = { kind: "busy" };
        } else if (latest?.status === "merged" || latest?.status === "blocked" || latest?.status === "paused") {
          result = { kind: "settled" };
        } else if ((latest?.number ?? 0) >= maxAttempts) {
          result = { kind: "exhausted" };
        } else {
          database.prepare(`
            INSERT INTO attempt (id, issue_id, owner, worktree, base_sha, ordinal, status, started, expires)
            VALUES (?, ?, ?, ?, ?, ?, 'running', ?, ?)
          `).run(lease.id, lease.issueId, lease.owner, worktree, lease.baseSha, (latest?.number ?? 0) + 1, lease.now, lease.expires);
          const insertPath = database.prepare("INSERT INTO attempt_path (attempt_id, path) VALUES (?, ?)");
          for (const path of requestedPaths) insertPath.run(lease.id, path);
          if (lease.pendingWorktree) database.prepare("INSERT INTO attempt_setup (attempt_id) VALUES (?)").run(lease.id);
          const attempt = getAttempt(lease.id);
          if (!attempt) throw new Error("Attempt is missing after insertion");
          result = { kind: "acquired", attempt };
        }
      }
      database.exec("COMMIT");
      return result;
    } catch (error) {
      database.exec("ROLLBACK");
      throw error;
    }
  }

  function renew(id: string, owner: string, now: number, expires: number): boolean {
    duration(now, expires);
    return database.prepare(`
      UPDATE attempt SET expires = ?
      WHERE id = ? AND owner = ? AND started <= ? AND expires > ? AND expires < ? AND ended IS NULL
    `).run(expires, id, owner, now, now, expires).changes === 1;
  }

  function markWorktreeReady(id: string, owner: string, now: number, location: string): boolean {
    timestamp(now);
    const worktree = canonicalWorktree(location, false, false);
    return database.prepare(`
      UPDATE attempt_setup SET ready = ? WHERE attempt_id = ? AND ready IS NULL
        AND EXISTS (SELECT 1 FROM attempt WHERE id = ? AND owner = ? AND worktree = ?
          AND started <= ? AND expires > ? AND ended IS NULL)
    `).run(now, id, id, owner, worktree, now, now).changes === 1;
  }

  function advance(id: string, owner: string, now: number, phase: Exclude<Phase, "running">, evidence: Evidence & CheckEvidence = {}): boolean {
    timestamp(now);
    const head = evidence.headSha ?? null;
    if (evidence.review != null && !head) return false;
    if (evidence.checks && (phase !== "checks" || !head || !evidence.checks.detail.trim())) return false;
    return database.prepare(`
      UPDATE attempt SET status = ?, head_sha = COALESCE(?, head_sha),
        review = COALESCE(?, review), checks = COALESCE(?, checks),
        checks_outcome = COALESCE(?, checks_outcome)
      WHERE id = ? AND owner = ? AND started <= ? AND expires > ? AND ended IS NULL
        AND NOT EXISTS (SELECT 1 FROM attempt_setup WHERE attempt_id = attempt.id AND ready IS NULL)
        AND (status IN ('running', ?) OR (status = 'reviewing' AND ? = 'checks'))
        AND (head_sha IS NULL OR ? IS NULL OR head_sha = ?)
        AND (? <> 'checks' OR COALESCE(?, head_sha) IS NOT NULL)
    `).run(phase, head, evidence.review ?? null, evidence.checks?.detail ?? null, evidence.checks?.outcome ?? null,
      id, owner, now, now, phase, phase, head, head, phase, head).changes === 1;
  }

  function finish(id: string, owner: string, now: number, status: Outcome, evidence: Evidence = {}): boolean {
    timestamp(now);
    const head = evidence.headSha ?? null;
    if (evidence.review != null && !head) return false;
    return database.prepare(`
      UPDATE attempt SET status = ?, ended = ?, head_sha = COALESCE(?, head_sha),
        review = COALESCE(?, review), error = ?
      WHERE id = ? AND owner = ? AND started <= ? AND expires > ? AND ended IS NULL
        AND (head_sha IS NULL OR ? IS NULL OR head_sha = ?)
        AND (? <> 'merged' OR (status = 'checks' AND head_sha = ? AND checks_outcome = 'passed'
          AND NOT EXISTS (SELECT 1 FROM attempt_setup WHERE attempt_id = attempt.id AND ready IS NULL)))
    `).run(status, now, head, evidence.review ?? null, evidence.error ?? null,
      id, owner, now, now, head, head, status, head).changes === 1;
  }

  function expired(now: number): Attempt[] {
    timestamp(now);
    return database.prepare(readAttempt + " WHERE ended IS NULL AND expires <= ? ORDER BY expires, id").all(now) as Attempt[];
  }

  function blockChangedTicket(id: string, owner: string, now: number): boolean {
    timestamp(now);
    // Reviewing without a claimed reviewer and completed checks have no worker process to stop.
    return database.prepare(`
      UPDATE attempt SET status = 'blocked', ended = ?, error = 'Authorized ticket snapshot changed'
      WHERE id = ? AND owner = ? AND started <= ? AND ended IS NULL
        AND (
          (status = 'reviewing' AND NOT EXISTS (SELECT 1 FROM review_launch WHERE attempt_id = attempt.id)
            AND NOT EXISTS (SELECT 1 FROM check_launch WHERE attempt_id = attempt.id))
          OR (status = 'checks' AND checks_outcome IS NOT NULL)
        )
    `).run(now, id, owner, now).changes === 1;
  }

  function markStopUnverified(id: string, owner: string): boolean {
    // Preserve the lease and its occupied paths until recovery confirms containment.
    return database.prepare(`
      UPDATE attempt SET error = 'Process stop could not be verified'
      WHERE id = ? AND owner = ? AND ended IS NULL
    `).run(id, owner).changes === 1;
  }

  function claimTimeoutDiagnostic(id: string, owner: string, now: number): boolean {
    timestamp(now);
    return database.prepare(`
      UPDATE attempt SET error = 'Timeout diagnostic in progress'
      WHERE id = ? AND owner = ? AND status = 'running' AND started <= ?
        AND expires > ? AND ended IS NULL AND error IS NULL
        AND NOT EXISTS (SELECT 1 FROM attempt_setup WHERE attempt_id = attempt.id AND ready IS NULL)
    `).run(id, owner, now, now).changes === 1;
  }

  function claimLaunch(id: string, owner: string, now: number, requiredUntil: number): boolean {
    duration(now, requiredUntil);
    return database.prepare(`
      INSERT INTO attempt_launch (attempt_id)
      SELECT id FROM attempt
      WHERE id = ? AND owner = ? AND status = 'running' AND started <= ?
        AND expires > ? AND ended IS NULL AND error IS NULL
        AND NOT EXISTS (SELECT 1 FROM attempt_setup WHERE attempt_id = attempt.id AND ready IS NULL)
      ON CONFLICT (attempt_id) DO NOTHING
    `).run(id, owner, now, requiredUntil).changes === 1;
  }

  function claimReview(id: string, owner: string, headSha: string, now: number, requiredUntil: number): boolean {
    duration(now, requiredUntil);
    return database.prepare(`
      INSERT INTO review_launch (attempt_id)
      SELECT id FROM attempt
      WHERE id = ? AND owner = ? AND status = 'reviewing' AND started <= ?
        AND expires > ? AND ended IS NULL AND head_sha = ? AND review IS NULL
        AND NOT EXISTS (SELECT 1 FROM attempt_setup WHERE attempt_id = attempt.id AND ready IS NULL)
      ON CONFLICT (attempt_id) DO NOTHING
    `).run(id, owner, now, requiredUntil, headSha).changes === 1;
  }

  function claimChecks(id: string, owner: string, headSha: string, now: number, requiredUntil: number): boolean {
    duration(now, requiredUntil);
    return database.prepare(`
      INSERT INTO check_launch (attempt_id)
      SELECT id FROM attempt
      WHERE id = ? AND owner = ? AND status = 'reviewing' AND started <= ?
        AND expires > ? AND ended IS NULL AND head_sha = ? AND review IS NOT NULL AND error IS NULL
        AND NOT EXISTS (SELECT 1 FROM attempt_setup WHERE attempt_id = attempt.id AND ready IS NULL)
      ON CONFLICT (attempt_id) DO NOTHING
    `).run(id, owner, now, requiredUntil, headSha).changes === 1;
  }

  function finishUnlaunched(id: string, owner: string, now: number, status: "interrupted" | "blocked", error: string): boolean {
    timestamp(now);
    return database.prepare(`
      UPDATE attempt SET status = ?, ended = ?, error = ?
      WHERE id = ? AND owner = ? AND started <= ? AND ended IS NULL AND status = 'running'
        AND NOT EXISTS (SELECT 1 FROM attempt_launch WHERE attempt_id = attempt.id)
        AND NOT EXISTS (SELECT 1 FROM attempt_setup WHERE attempt_id = attempt.id AND ready IS NULL)
    `).run(status, now, error, id, owner, now).changes === 1;
  }

  function deferUnlaunched(id: string, owner: string, now: number): boolean {
    timestamp(now);
    database.exec("BEGIN IMMEDIATE");
    try {
      const attempt = getAttempt(id);
      if (!attempt || attempt.owner !== owner || attempt.started > now || attempt.status !== "running" ||
        attempt.setupPending || attempt.headSha || attempt.error ||
        database.prepare("SELECT 1 FROM attempt_launch WHERE attempt_id = ?").get(id) ||
        database.prepare("SELECT 1 FROM usage WHERE attempt_id = ? LIMIT 1").get(id)) {
        database.exec("COMMIT");
        return false;
      }
      database.prepare(`
        INSERT INTO deferred_launch (id, issue_id, reserved, deferred, reservation) VALUES (?, ?, ?, ?, ?)
      `).run(id, attempt.issueId, attempt.started, now, JSON.stringify({ ...attempt, paths: attemptPaths(id) }));
      database.prepare("DELETE FROM attempt_path WHERE attempt_id = ?").run(id);
      database.prepare("DELETE FROM attempt_setup WHERE attempt_id = ?").run(id);
      database.prepare("DELETE FROM attempt WHERE id = ?").run(id);
      database.exec("COMMIT");
      return true;
    } catch (error) {
      database.exec("ROLLBACK");
      throw error;
    }
  }

  function recordTimeoutDiagnostic(id: string, owner: string, now: number, message: string): boolean {
    timestamp(now);
    if (!message.trim()) return false;
    return database.prepare(`
      INSERT INTO timeout_diagnostic (attempt_id, recorded, message)
      SELECT id, ?, ? FROM attempt
      WHERE id = ? AND owner = ? AND ended IS NULL AND expires > ?
        AND error = 'Timeout diagnostic in progress'
      ON CONFLICT (attempt_id) DO NOTHING
    `).run(now, message.slice(0, 8_000), id, owner, now).changes === 1;
  }

  function getTimeoutDiagnostic(id: string) {
    const row = database.prepare("SELECT recorded, message FROM timeout_diagnostic WHERE attempt_id = ?")
      .get(id) as { recorded: number; message: string } | undefined;
    return row && { recorded: row.recorded, message: row.message };
  }

  function blockUnrecoverableRetry(id: string, error: string): boolean {
    return database.prepare(`
      UPDATE attempt SET status = 'blocked', error = ?
      WHERE id = ? AND status = 'failed' AND ended IS NOT NULL
        AND NOT EXISTS (SELECT 1 FROM attempt AS newer WHERE newer.issue_id = attempt.issue_id
          AND newer.ordinal > attempt.ordinal)
    `).run(error, id).changes === 1;
  }

  // undefined means integration is unverified. null means the candidate is verified absent.
  function reconcileStopped(id: string, now: number, confirmation: string, verifiedIntegratedSha?: string | null): boolean {
    timestamp(now);
    if (!confirmation.trim()) throw new TypeError("Recovery requires confirmation that the attempt is stopped");
    if (verifiedIntegratedSha === undefined) return false;
    return database.prepare(`
      UPDATE attempt SET
        status = CASE WHEN ? IS NULL THEN CASE
          WHEN error IN ('Process stop could not be verified', 'Timeout diagnostic in progress') THEN 'blocked'
          ELSE 'interrupted' END
          WHEN status = 'checks' AND checks_outcome = 'passed' THEN 'merged' ELSE 'blocked' END,
        ended = ?,
        error = CASE WHEN ? IS NULL THEN ?
          WHEN status = 'checks' AND checks_outcome = 'passed' THEN NULL
          ELSE 'Integration verified with incomplete check evidence' END
      WHERE id = ? AND ended IS NULL AND expires <= ?
        AND (? IS NULL OR head_sha = ?)
    `).run(verifiedIntegratedSha, now, verifiedIntegratedSha, confirmation, id, now,
      verifiedIntegratedSha, verifiedIntegratedSha).changes === 1;
  }

  function recordUsage(id: string, eventId: string, role: Role, occurred: number, usage: Usage | null): boolean {
    timestamp(occurred);
    if (usage) for (const tokens of [usage.inputTokens, usage.cachedInputTokens, usage.outputTokens]) timestamp(tokens);
    return database.prepare(`
      INSERT INTO usage (attempt_id, event_id, role, occurred, input, cached, output)
      VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT (attempt_id, event_id) DO NOTHING
    `).run(id, eventId, role, occurred,
      usage?.inputTokens ?? null, usage?.cachedInputTokens ?? null, usage?.outputTokens ?? null).changes === 1;
  }

  return { pilotMode, setPilotMode, getAttempt, latestAttempts, attemptPaths, acquire, renew, markWorktreeReady, advance, finish, finishUnlaunched, deferUnlaunched, expired, blockChangedTicket, claimLaunch, claimReview, claimChecks, claimTimeoutDiagnostic, markStopUnverified, reconcileStopped, recordTimeoutDiagnostic, getTimeoutDiagnostic, blockUnrecoverableRetry, recordUsage, report: (from: number, to: number) => queryExecutionReport<Attempt>(database, from, to, readAttempt, true), close: () => database.close() };
}

function queryExecutionReport<T>(database: DatabaseSync, from: number, to: number, attemptQuery: string, hasDeferred: boolean) {
  duration(from, to);
  const attempts = database.prepare(attemptQuery + " WHERE ended >= ? AND ended < ? ORDER BY ended, id").all(from, to) as T[];
  const usage = database.prepare(`
    SELECT role, COUNT(*) - COUNT(input) AS unmeasured,
      SUM(input) AS inputTokens, SUM(cached) AS cachedInputTokens, SUM(output) AS outputTokens
    FROM usage WHERE occurred >= ? AND occurred < ? GROUP BY role ORDER BY role
  `).all(from, to);
  const deferred = hasDeferred ? database.prepare(`
    SELECT id, issue_id AS issueId, reserved, deferred FROM deferred_launch
    WHERE deferred >= ? AND deferred < ? ORDER BY deferred, id
  `).all(from, to) : [];
  return { attempts, usage, deferred };
}

export function readExecutionReport(path: string, from: number, to: number) {
  const database = new DatabaseSync(path, { readOnly: true });
  try {
    database.exec("BEGIN");
    const checkColumn = database.prepare("SELECT name FROM pragma_table_info('attempt') WHERE name = 'checks_outcome'").get();
    const hasDeferred = Boolean(database.prepare("SELECT name FROM sqlite_schema WHERE type = 'table' AND name = 'deferred_launch'").get());
    const attemptQuery = `
      SELECT issue_id AS issueId, ordinal AS number, status, head_sha AS headSha,
        ${checkColumn ? "checks_outcome" : "NULL"} AS checksOutcome
      FROM attempt`;
    type ReportAttempt = Pick<Attempt, "issueId" | "number" | "status" | "headSha" | "checksOutcome">;
    const report = queryExecutionReport<ReportAttempt>(database, from, to, attemptQuery, hasDeferred);
    database.exec("COMMIT");
    return report;
  } finally {
    database.close();
  }
}
