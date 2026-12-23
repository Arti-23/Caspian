import assert from "node:assert/strict";
import { test } from "node:test";
import { matchesIssueSnapshot, readAutomaticIssue, readTicket } from "../tools/orchestrator/src/issue-admission.ts";
import { parsePlan, planTicket } from "../tools/orchestrator/src/issue-planning.ts";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

test("an owner ticket can describe a multi-file storefront change without giving any paths", async () => {
  const issue = {
    number: 40, title: "Carrito lateral", authorId: 78559244, authorAssociation: "OWNER", state: "open",
    body: "## Tarea\nAbrir el carrito al agregar un producto.\n\n## Criterios de aceptación\n- Cierra con Escape.\n\n" +
      "## Dependencias\nNinguna nueva. Reutilizar el carrito.",
  };
  const ticket = readTicket(issue);
  assert.match(ticket.task, /Abrir el carrito/u);
  assert.equal(ticket.acceptanceCriteria, "- Cierra con Escape.");
  assert.deepEqual(ticket.dependencies, []);
  assert.equal(readTicket({ ...issue, authorAssociation: "COLLABORATOR" }), undefined);
  assert.equal(readTicket({ ...issue, body: issue.body.replace("Ninguna nueva.", "Bloqueado por #41.") }).block,
    "unverified-dependencies");
  const paths = [
    "apps/web/src/app/(storefront)/catalogo/[slug]/product-details.tsx",
    "apps/web/src/app/(storefront)/_components/cart-drawer.tsx",
  ];
  const root = mkdtempSync(join(tmpdir(), "caspian-plan-"));
  let calls = 0;
  try {
    const options = {
      ticket, snapshot: issue.body, root, checkout: root, base: "a".repeat(40), executable: "codex", canPlan: true,
      signal: new AbortController().signal, pathExistsOrCanBeCreated: (_, path) => paths.includes(path),
      run: async ({ prompt }, role) => {
        calls += 1;
        assert.equal(role, "bounded");
        assert.match(prompt, /Cierra con Escape/u);
        return { result: { status: "exited", exitCode: 0, turn: { status: "completed", message: JSON.stringify({ paths }) } } };
      },
    };
    assert.deepEqual(await planTicket(options), { paths: [...paths].sort() });
    assert.deepEqual(await planTicket({ ...options, canPlan: false }), { paths: [...paths].sort() });
    assert.deepEqual(await planTicket({ ...options, base: "b".repeat(40), canPlan: false }), { block: "missing-plan" });
    assert.deepEqual(await planTicket({ ...options, snapshot: "updated", canPlan: false }), { block: "missing-plan" });
    assert.equal(calls, 1);
    const roles = [];
    const timedOut = {
      ...options, base: "c".repeat(40),
      run: async (_, role) => {
        roles.push(role);
        return { result: { status: "interrupted", reason: "terminated" } };
      },
    };
    assert.deepEqual(await planTicket(timedOut), { block: "timeout" });
    assert.deepEqual(await planTicket(timedOut), { block: "timeout" });
    assert.deepEqual(roles, ["bounded", "localizedFailure"]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("model output cannot authorize protected files, traversal or directories", () => {
  for (const path of [
    ".github/workflows/ci.yml",
    "apps/web/src/app/(storefront)/carrito/checkout-action.ts",
    "apps/web/src/app/(storefront)/carrito/route.ts",
    "apps/web/src/app/(storefront)/../internal.ts",
    "apps/web/src/shared/ui/",
  ]) {
    assert.deepEqual(parsePlan(JSON.stringify({ paths: [path] })), { block: "invalid-plan" });
  }
});

test("la admisión automática limita autor, alcance, criterios y dependencias", () => {
  const issue = {
    number: 40, state: "open", stateReason: null, authorId: 78559244, authorAssociation: "OWNER",
    body: ["", "<!-- caspian-auto-ui -->", "## Archivo", "apps/web/src/shared/ui/button.tsx",
      "## Tarea", "Documentar el valor por defecto.", "## Criterios de aceptación",
      "Solo cambia el comentario.", "## Dependencias", "Ninguna"].join("\n"),
  };
  assert.deepEqual(readAutomaticIssue(issue), {
    issue: 40, backlogId: "UI-AUTO-40", paths: ["apps/web/src/shared/ui/button.tsx"], dependencies: [],
    task: "Documentar el valor por defecto.", acceptanceCriteria: "Solo cambia el comentario.",
  });
  assert.equal(readAutomaticIssue({ ...issue, authorId: 777 }), undefined);
  assert.equal(readAutomaticIssue({ ...issue, authorAssociation: "COLLABORATOR" }), undefined);
  assert.equal(readAutomaticIssue({ ...issue, state: "closed" }), undefined);
  for (const body of [
    issue.body.replace("shared/ui/button.tsx", "shared/supabase/server.ts"),
    issue.body.replace("button.tsx", "../supabase/server.ts"),
    issue.body.replace("Ninguna", "AUTO-01 (#1)"),
    issue.body.replace("Solo cambia el comentario.", ""),
    issue.body + "\n## Archivo\nother.ts",
  ]) {
    assert.equal(readAutomaticIssue({ ...issue, body }), undefined);
  }
});

test("un issue editado por terceros, cambiado o cerrado pierde autorización", () => {
  const issue = { state: "OPEN", body: "task", authorAssociation: "OWNER", author: { login: "Arti-23" }, editor: null };
  assert.equal(matchesIssueSnapshot(issue, "task"), true);
  assert.equal(matchesIssueSnapshot({ ...issue, editor: { login: "Arti-23" } }, "task"), true);
  assert.equal(matchesIssueSnapshot({ ...issue, editor: { login: "other" } }, "task"), false);
  assert.equal(matchesIssueSnapshot({ ...issue, state: "CLOSED" }, "task"), false);
  assert.equal(matchesIssueSnapshot({ ...issue, body: "changed" }, "task"), false);
});
