# Registro de decisiones
Confirmadas: todas las 48 de REQUIREMENTS.md con sus modificaciones. No cambiar Tailwind/shadcn por Emotion. No IA dentro de la tienda.

Propuestas para implementar salvo objeción, no requisitos explícitos: pnpm, Vitest, Zod, React Hook Form, ESLint/Prettier, Node/TypeScript para tooling, SQLite local para estado, GitHub Issues, worktrees; no acumulación de promociones y mayor ahorro; archivado; SKU por defecto; una instalación por comercio; diseño mobile-first; política de reintentos definida en AUTONOMY.md.

Pendientes de validación técnica inicial: versión instalada y capacidades de Codex CLI, soporte de subagentes, telemetría y límites reales de la suscripción; entorno Windows/WSL si hace falta; disponibilidad de protecciones de rama en plan GitHub; estrategia de secretos y storage; proveedor comercial de producción; política de redondeo y presentación de promociones. No inventar valores de cuota ni habilitar facturación. No bloquear trabajo local no dependiente de estas decisiones. El agente registra ADR para decisiones reversibles; solicita autorización si cambia requisitos, costos, permisos o publicación.

## ADR-001 · Workspace y herramientas de verificación

**Aplicado localmente en BOOT-02, 2026-12-02.** Una aplicación Next.js App Router en `apps/web` y un paquete privado reservado en `tools/orchestrator` comparten el workspace pnpm. Sólo la web entra en el build del producto. Fijamos la versión instalada de Node (24.19.0) y la versión de pnpm indicada por el Corepack local (11.1.2). El lockfile debe salir de la instalación real y pasar una instalación congelada. [Workspaces de pnpm](https://pnpm.io/workspaces) · [Instalación de Next.js](https://nextjs.org/docs/app/getting-started/installation)

Para el arranque elegimos Oxlint con los plugins de React y Next, y el runner de tests de Node. Ambos funcionan con los recursos locales y permiten comprobar el primer límite entre paquetes. El equipo puede reevaluar ESLint y Vitest al incorporar reglas o pruebas de componentes que los requieran. La generación de tipos de rutas y el build completo dependen de instalar Next. [Resultados del bootstrap](BOOTSTRAP-LOCAL.md)

## ADR-002 · Admisión de trabajo autónomo

**Decisión para AUTO-03, 2026-12-03.** El coordinador ejecuta con la sesión de ChatGPT hasta que Codex indique un límite de uso o se cumpla otra condición de parada del proyecto. Se elimina el presupuesto diario propio y la reserva de tokens por ejecución. Ante un límite, falla de autenticación o error de proveedor que no pueda clasificarse con seguridad, guardar la causa y pausar. Mantener excluido el fallback facturado.

El uso observado se registra para reportes, con caché sin doble conteo. Si faltan contadores, el turno se registra con uso desconocido. Reanudar tras un límite requiere recuperación verificable del proveedor o intervención humana. La activación requiere el piloto AUTO-06. [Política del proyecto](AUTONOMY.md) · [Eventos de Codex](https://developers.openai.com/codex/noninteractive)

## ADR-003 · Beta 0.1 como diseño de la tienda

La Beta 0.1 de Caspian Deco pasa a ser la interfaz de inicio, catálogo, ficha y carrito bajo las rutas públicas existentes. Se retiran las demos del Design Lab y la URL de Beta 0.1 redirige a la vista equivalente de la tienda. Los datos publicados, la configuración de marca y la preparación de WhatsApp conservan sus fuentes y controles. Los productos de muestra se usan únicamente en desarrollo local cuando falta la configuración de Supabase.
