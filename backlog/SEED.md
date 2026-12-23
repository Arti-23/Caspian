# Initial backlog (proposed, import as GitHub Issues after bootstrap)
Every issue must add acceptance criteria, dependencies, files/scope, risk, validation commands, out-of-scope and review policy before ready. IDs below are stable planning IDs, not real GitHub issue numbers.

| ID | Depends on | Deliverable / acceptance |
|---|---|---|
| BOOT-01 | — | Verify Node, pnpm, Git, Docker, Codex login/CLI capabilities; report quota telemetry evidence, no paid requests. |
| BOOT-02 | BOOT-01 | ADRs, workspace skeleton, scripts, lockfile, initial docs; local build/test commands succeed. |
| SEC-01 | BOOT-02 | Threat model, protected paths, secrets policy, GitHub permissions and review/merge policy; human approval. |
| CI-01 | SEC-01 | CI lint/typecheck/unit/build; failing check demonstrably blocks merge; approval. |
| AUTO-01 | BOOT-02 | Local CLI adapter with dry-run, event parsing, timeout/cancel, fake fixtures and unit tests. |
| AUTO-02 | AUTO-01 | SQLite state, idempotent leases, recovery and reports; restart test. |
| AUTO-03 | AUTO-02 | Provider-limit admission and pause, usage reporting, and kill switch. |
| AUTO-04 | AUTO-02, SEC-01 | Backlog dependency scheduler, two independent worktrees, collision prevention, retry policy. |
| AUTO-05 | AUTO-03, AUTO-04, CI-01 | Independent reviewer and controlled publication to develop; validate release PR gates for prod. Reject stale SHAs, unapproved protected changes and failed checks. |
| AUTO-06 | AUTO-05 | Sandbox pilot with synthetic issues, prove pause/resume and idempotent publication to develop; human approval before continuous mode. |
| DB-01 | BOOT-02, SEC-01 | Local Supabase schema, seed and migrations; valid/invalid data constraints demonstrated. |
| AUTH-01 | DB-01 | Login/logout, member authorization; anonymous and non-member writes denied. |
| UI-01 | BOOT-02 | Responsive theme tokens, accessible primitives, configurable branding; production build. |
| CMS-01 | AUTH-01, UI-01 | Category and product CRUD, draft/publish; simple and variant products. |
| CMS-02 | CMS-01 | Mobile-friendly individual creation and duplicate as draft; independent IDs and editable fields. |
| MEDIA-01 | AUTH-01, DB-01 | Image/video upload limits, preview, ordering, draft privacy and safe deletion. |
| CMS-03 | MEDIA-01, CMS-01 | Integrate media with products, banners and logo; settings and WhatsApp number. |
| PROMO-01 | CMS-01 | Category/product fixed and percentage discounts; unit tests for overlap, rounding, zero and invalid inputs. |
| SHOP-01 | UI-01, CMS-01 | Public catalog, search, filters, sorting; draft data absent. |
| SHOP-02 | SHOP-01, MEDIA-01, PROMO-01 | Product detail, variant selection, gallery and correct price/availability. |
| CART-01 | SHOP-02 | Persistent Zustand cart, quantity controls, remove, totals; unit tests. |
| CHECKOUT-01 | CART-01, CMS-03 | Server revalidation, changed-price notice, encoded wa.me message and no order DB. |
| SHOP-03 | CMS-03, SHOP-01 | Home banners, branding and responsive layout. |
| SEO-01 | SHOP-02, SHOP-03 | Metadata, canonical URLs, sitemap and structured product data; no private pages indexed. |
| QA-01 | CHECKOUT-01, SEO-01 | Manual acceptance checklist, negative permission checks, performance and accessibility review. |
| REL-01 | QA-01, CI-01 | Deployment runbook, approved commercial host, migration and rollback procedure; human launch approval. |
| EXP-01 | AUTO-06 | Controlled Skills/MCP/subagent comparison; token and quality metrics, documented limitations. |

Run product tasks manually supervised until AUTO-06 is approved; after that orchestrator can select ready work. Do not wait until store is complete to build autonomy foundation.

## Estado local del 2026-12-02

| Issue | Resultado | Pendiente para aceptación |
|---|---|---|
| BOOT-01 | Node, Git, Corepack, pnpm 11.1.2, CLI de Codex, autenticación ChatGPT y soporte de subagentes comprobados. Un turno efímero de solo lectura emitió contadores. | Verificar Docker operativo y asociar la evidencia al repositorio autorizado. Admisión autónoma pausada. |
| BOOT-02 | Workspace, web mínima, scripts, ADR y lockfile. Instalación congelada offline, lint, unit, typecheck y build de Next verificados con exit 0. | Cerrar la dependencia de BOOT-01 y registrar el SHA cuando exista repositorio Git. |
| UI-01 | Identidad aprobada, temas separados de Caspian y catálogo Storybook de 38 historias. Cada grupo tiene un muestrario `default` y sus historias individuales. Pasaron los checks de la app, el typecheck de Storybook y la build de su vista previa. | Verificar la interfaz de navegación de Storybook, revisión manual en navegador, revisión independiente y CI. [Backlog de diseño](../docs/design/backlog.md) |
| SEC-01 | Modelo de amenazas, cambios protegidos, política de secretos y permisos mínimos documentados. | Aprobación humana, revisión independiente y verificación de reglas efectivas del remoto. [Propuesta de seguridad](../docs/SECURITY.md) |

## Recuperación de autonomía

Se mantienen los IDs y las dependencias originales. Se prioriza la infraestructura de autonomía y se difieren las nuevas tareas comerciales hasta validar el piloto. La [auditoría](../docs/engineering/autonomy-audit.md) documenta la evidencia local y la reconciliación pendiente con GitHub.

| Orden | Issue y estado | Criterio pendiente y validación |
|---|---|---|
| P0 | BOOT-01 · bloqueada parcialmente | Checkout de `Arti-23/Caspian` confirmado en `e5ac98d`. El turno efímero de solo lectura con ChatGPT emitió contadores. Falta verificar Docker operativo. |
| P0 | SEC-01 · instalaciones y tokens verificados | Las dos Apps emitieron tokens restringidos a Caspian. GitHub registra el issue cerrado. La validación sintética de permisos y aislamiento de credenciales sigue pendiente. |
| P0 | AUTO-01 · implementación parcial | Un proceso descendiente sintético seguía vivo después de que el adaptador devolvió `cancelled` en Windows. Corregir y verificar el cierre del árbol en cancelación y timeout. Integrar y probar el lanzamiento de Codex con permisos aprobados. [Evidencia local](../docs/engineering/autonomy-audit.md#verificación-de-seguimiento) |
| P0 | CI-01 · pendiente de SEC-01 | Añadir CI con lint, typecheck, unit y build. Probar en un repositorio autorizado que un check fallido impide merge. Workflow y protecciones requieren aprobación humana. |
| P0 | AUTO-02 · pendiente de AUTO-01 | Persistir intentos, leases, errores y evidencia. Probar restart, reconciliación idempotente y reporte diario con datos sintéticos. |
| P0 | AUTO-03 · pendiente de AUTO-02 y telemetría integrada | Probar admisión, reporte de uso, parada y pausa por límite de Codex. Registrar contadores faltantes como uso desconocido. Verificar pausa ante fallas de autenticación o errores de proveedor no clasificables y ausencia de fallback facturado. |
| P0 | AUTO-04 · implementación parcial | Integrar selector con issues de GitHub, leases y Git worktrees. Reconciliar dependencias y prioridades con el remoto autorizado. Probar que los bloqueos liberan capacidad, que se respeta el máximo de dos y que tres reintentos adicionales agotan el intento. |
| P0 | AUTO-05 · pendiente de AUTO-03, AUTO-04 y CI-01 | Elegir Skills por rol, ejecutar revisión independiente, registrar checks y verificar SHA. Probar publicación directa a `develop` y controles del PR de promoción a `prod`, con identidad de publicación separada. |
| P0 | AUTO-06 · pendiente de AUTO-05 | Piloto con datos sintéticos en un repositorio de prueba. Demostrar stop, pausa, resume, selección de la siguiente tarea y publicación idempotente en `develop`. Requiere aprobación humana para activar el modo continuo. |
| P1 | EXP-01 y backlog comercial | Retomar tras el piloto. Conservar UI-01 y sus pruebas manuales pendientes. |

El orquestador y el CI se preparan para revisión humana según [AUTONOMY.md](../docs/AUTONOMY.md). El adaptador y el selector se probaron con procesos y datos sintéticos. La integración de credenciales, creación de PR, merges y activación quedan fuera de esta entrega local.

