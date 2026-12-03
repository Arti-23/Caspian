# Auditoría de autonomía y recuperación

## Estado comprobado

La carpeta de trabajo contiene el esqueleto de Caspian y el sistema de diseño. Al iniciar la auditoría, `tools/orchestrator` solo contenía `package.json`. La coordinación entre issues dependía de cada solicitud manual porque no había un proceso que leyera el backlog, reclamara trabajo, persistiera su estado o eligiera la siguiente tarea. El arranque supervisado sigue siendo una condición del piloto establecida en el plan original.

| Fuente | Comprobación |
|---|---|
| [AGENTS.md](../../AGENTS.md) y [BOOTSTRAP.md](../../BOOTSTRAP.md) | El bootstrap limitó la primera ejecución a BOOT-01 y BOOT-02. La revisión independiente, CI y aprobación humana de cambios protegidos siguen vigentes. |
| [REQUIREMENTS.md](../REQUIREMENTS.md) y [ARCHITECTURE.md](../ARCHITECTURE.md) | Next, Tailwind, TypeScript y la separación del paquete local están presentes. Los módulos comerciales, Supabase y las capas operativas del orquestador siguen pendientes. |
| [AUTONOMY.md](../AUTONOMY.md) y [DECISIONS.md](../DECISIONS.md) | ADR-001 está aplicado localmente. ADR-002 continúa como propuesta. Faltan telemetría integrada, presupuesto, estado persistente, integración del scheduler y piloto. |
| [SKILLS.md](../SKILLS.md) | Existen los cuatro borradores `refine-issue`, `implement-feature`, `review-change` y `create-skill`. La Skill de UI sigue como propuesta. Falta selección por rol desde el orquestador y evaluación controlada. |
| [SEED.md](../../backlog/SEED.md) | Los IDs son locales. Se conserva el alcance original con un orden de recuperación actualizado. |
| GitHub Issues | La carpeta no contiene `.git`, `git remote -v` falla y `gh` no está disponible. La integración GitHub está disponible para instalación y no está instalada en esta sesión. Tampoco hay un identificador de repositorio en la documentación revisada. El estado remoto y la correspondencia entre números e IDs siguen sin verificar. |

| Estado local | Issues y evidencia |
|---|---|
| Entrega técnica local completada | BOOT-02. Workspace, lockfile, Node fijado, scripts y ADR. El cierre formal requiere conciliar BOOT-01 y asociar los resultados a un SHA. |
| Parcial | BOOT-01. Node 24.19.0, Git 2.55.0.windows.3, pnpm 11.1.2 y Codex CLI 0.173.0 disponibles. `codex login status` confirmó ChatGPT. Se observaron contadores en un turno real. `docker` no aparece en PATH. |
| Parcial | SEC-01. Existe un modelo de amenazas y una propuesta de permisos. Faltan aprobación humana y validación de los controles efectivos del repositorio. |
| Parcial | UI-01. Identidad, temas, primitivas, logo y muestrarios disponibles. Faltan los checks manuales de navegador y aceptación, además de CI y revisión independiente. |
| Parcial | AUTO-01. Se incorporó un adaptador de procesos con dry-run, timeout, cancelación y lectura de JSONL. El lector requiere un único turno completo con contadores válidos y conserva los tokens de caché dentro de los de entrada. Se probó el transporte con procesos sintéticos. Quedan pendientes el lanzamiento integrado de Codex con permisos y credenciales comprobados y la verificación de cancelación de procesos descendientes en Windows. |
| Parcial | AUTO-04. Se incorporó el selector determinista por prioridad, dependencias fusionadas, rutas compatibles y hasta dos tareas activas. Aplica el máximo de cuatro intentos totales y continúa con trabajo independiente ante bloqueos individuales. Recibe una instantánea local ya conciliada. Quedan pendientes la ingestión de GitHub, los leases, la creación de worktrees y la verificación de cambios reales. |
| Pendiente | CI-01, AUTO-02, AUTO-03, AUTO-05 y AUTO-06. Faltan CI efectiva, persistencia y reportes, control de presupuesto y límites, revisión independiente, broker de merge y piloto. |
| Pendiente | DB-01, AUTH-01, CMS-01 a CMS-03, MEDIA-01, PROMO-01, SHOP-01 a SHOP-03, CART-01, CHECKOUT-01, SEO-01, QA-01, REL-01 y EXP-01. La portada de bootstrap y el layout de gestión son infraestructura de UI. |

El desglose UI-01A a UI-01D agregó Storybook, su catálogo, un tablero HTML de diseño y un muestrario propio. Storybook y la propuesta de Skill de UI son extensiones del alcance inicial de UI-01. Radix Dialog está declarado como dependencia y el componente actual usa `<dialog>` nativo. No se identificaron funcionalidades comerciales fuera del seed. Se conserva el trabajo de UI existente y se aplazan nuevas extensiones mientras se recupera la autonomía.

## Evidencia de ejecución de Codex

```powershell
codex.cmd login status
codex.cmd -a never exec --skip-git-repo-check --sandbox read-only --ephemeral --json "Responde únicamente CASPIAN_TELEMETRY_OK. No uses herramientas ni leas archivos."
```

El primer intento terminó con código 1 antes de emitir eventos. La CLI informó que no podía crear alias temporales bajo el perfil local y falló al inicializar el cliente del app-server con `Acceso denegado (os error 5)`. El reintento, autorizado para que la CLI accediera a sus archivos de sesión, conservó el sandbox interno de solo lectura y terminó con código 0. Emitió `thread.started`, `turn.started`, `item.completed` y `turn.completed`. Se observaron 18.077 tokens de entrada, de los cuales 13.952 estaban en caché, y 12 de salida. La CLI también emitió cero tokens de escritura de caché y de razonamiento en ese turno.

El resultado prueba que una ejecución efímera puede devolver uso por turno con la sesión de ChatGPT. Quedan pendientes la verificación del lanzamiento por el orquestador bajo permisos aprobados, la observabilidad de turnos fallidos, la clasificación de límites reales del proveedor y la definición del presupuesto diario. El consumo observado de este turno no fija una cuota ni una reserva.

## Verificación de seguimiento

En el seguimiento del 2 de diciembre, `git rev-parse --show-toplevel` confirmó que esta carpeta no es un checkout. No se encontró `gh`, el conector GitHub sigue sin instalar y la documentación local no identifica el remoto. Por eso el estado y las dependencias de los issues remotos, el SHA y el CI siguen pendientes de reconciliación. Para BOOT-01, Docker no apareció en el PATH ni en la ruta habitual de Docker Desktop, y `wsl.exe --list --quiet` informó que WSL no está instalado.

Para AUTO-01 se ejecutó una prueba sintética con el adaptador actual. Un proceso Node creó un descendiente con duración finita. El descendiente escribió su propio PID al arrancar y la prueba comprobó que estaba vivo antes de verificar el resultado. En la rama de cancelación, el adaptador devolvió `interrupted/cancelled` y el PID seguía vivo. En la rama de timeout, devolvió `interrupted/terminated` y el PID ya no estaba vivo en esa ejecución. El criterio pendiente es comprobar que ambos resultados se devuelven después de cerrar el árbol del proceso. El lanzamiento de Codex desde el adaptador también sigue pendiente.

`corepack.cmd pnpm lint` y `corepack.cmd pnpm typecheck` devolvieron 0. El primer `corepack.cmd pnpm test` falló con `spawn EPERM` al iniciar los procesos del runner. El reintento autorizado ejecutó `pnpm test` (15 aprobadas, 0 fallidas) y `pnpm build` (código 0). La prueba sintética del árbol de procesos se ejecutó por separado. Quedan pendientes revisión independiente y CI sobre un SHA del repositorio autorizado.

## Secuencia de recuperación

El orden y los criterios para cada entrega están en la [cola de recuperación](../../backlog/SEED.md#recuperación-de-autonomía). El trabajo sintético independiente puede avanzar mientras se resuelve el acceso a GitHub. Para activar el trabajo continuo, primero debe pasar AUTO-06 en un repositorio de prueba y recibir aprobación humana. Después de la activación, la cola se vuelve a evaluar tras cada resultado y los bloqueos individuales liberan capacidad para otras tareas. Rigen los límites y las condiciones de parada de [AUTONOMY.md](../AUTONOMY.md).
