# Registro de decisiones
Confirmadas: todas las 48 de REQUIREMENTS.md con sus modificaciones. No cambiar Tailwind/shadcn por Emotion. No IA dentro de la tienda.

Propuestas para implementar salvo objeción, no requisitos explícitos: pnpm, Vitest, Zod, React Hook Form, ESLint/Prettier, Node/TypeScript para tooling, SQLite local para estado, GitHub Issues, worktrees; no acumulación de promociones y mayor ahorro; archivado; SKU por defecto; una instalación por comercio; diseño mobile-first; política de reintentos definida en AUTONOMY.md.

Pendientes de validación técnica inicial: versión instalada y capacidades de Codex CLI, soporte de subagentes, telemetría y límites reales de la suscripción; entorno Windows/WSL si hace falta; disponibilidad de protecciones de rama en plan GitHub; estrategia de secretos y storage; proveedor comercial de producción; política de redondeo y presentación de promociones. No inventar valores de cuota ni habilitar facturación. No bloquear trabajo local no dependiente de estas decisiones. El agente registra ADR para decisiones reversibles; solicita autorización si cambia requisitos, costos, permisos o publicación.

## ADR-001 · Workspace y herramientas de verificación

**Aplicado localmente en BOOT-02, 2026-12-02.** Una aplicación Next.js App Router en `apps/web` y un paquete privado reservado en `tools/orchestrator` comparten el workspace pnpm. Sólo la web entra en el build del producto. Fijamos la versión instalada de Node (24.19.0) y la versión de pnpm indicada por el Corepack local (11.1.2). El lockfile debe salir de la instalación real y pasar una instalación congelada. [Workspaces de pnpm](https://pnpm.io/workspaces) · [Instalación de Next.js](https://nextjs.org/docs/app/getting-started/installation)

Para el arranque elegimos Oxlint con los plugins de React y Next, y el runner de tests de Node. Ambos funcionan con los recursos locales y permiten comprobar el primer límite entre paquetes. El equipo puede reevaluar ESLint y Vitest al incorporar reglas o pruebas de componentes que los requieran. La generación de tipos de rutas y el build completo dependen de instalar Next. [Resultados del bootstrap](BOOTSTRAP-LOCAL.md)

## ADR-002 · Admisión de trabajo autónomo

**Propuesta para AUTO-03, pendiente de revisión humana.** El presupuesto diario lo define el responsable después de medir un turno exitoso con la suscripción. Falta observar ese turno en este entorno. El coordinador deberá verificar autenticación ChatGPT, presupuesto positivo, uso conciliado y disponibilidad de una reserva antes de iniciar cada ejecución, incluidas las revisiones. Ante uso desconocido, fallo de autenticación o límite del proveedor, persistirá el motivo y pausará nuevas admisiones. Nunca activará un proveedor facturado como reemplazo.

La reserva cubre trabajo en curso hasta que llegue el uso real. Si los contadores aparecen al terminar, el gasto observado puede superar la reserva. El cálculo diario usa America/Argentina/Cordoba y evita sumar dos veces tokens en caché. El reinicio del contador diario y la rehabilitación de una cuenta limitada son eventos independientes. Para reanudar tras un límite se requiere un reset verificable del proveedor o intervención humana. La activación del loop requiere el piloto de AUTO-06. [Política del proyecto](AUTONOMY.md) · [Eventos de Codex](https://developers.openai.com/codex/noninteractive)
