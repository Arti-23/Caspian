# Integración del Design Lab

El paquete contiene cinco roles de Codex, dos skills de diseño incorporadas al repositorio y veinte borradores `DL-01` a `DL-20`. El plan, las dependencias y el estado del piloto están en [docs/design](../docs/design/MASTER_PLAN.md).

- Los agentes viven en [.codex/agents](../.codex/agents). Confirmá el rol, modelo y esfuerzo en el cliente antes de iniciar un piloto. Los valores de los TOML son los solicitados para ese flujo. [Configuración de subagentes](https://learn.chatgpt.com/docs/agent-configuration/subagents)
- [Storefront UX/UI](../.agents/skills/storefront-ux-ui/SKILL.md) complementa la skill [UI Motion](../.agents/skills/ui-motion/SKILL.md) ya aprobada en Caspian. [Design Orchestrator](../.agents/skills/design-orchestrator/SKILL.md) se usa en ejecuciones del laboratorio autorizadas.
- Los archivos `*.addendum.md` y [config.fragment.toml](config.fragment.toml) documentan propuestas de integración para evaluar según el entorno. Las reglas operativas vigentes se consultan en `AGENTS.md` y `docs/AUTONOMY.md`.
- Los [prompts](../prompts) se eligen según el punto de control del laboratorio. El de [bootstrap](../prompts/01-bootstrap.md) incluye autorización para crear issues cuando el titular lo use. La ejecución del piloto se solicita por separado.
- Los borradores usan el marcador propio del Design Lab y el encabezado `Criterios de validación del Design Lab`. Conservar ambos mantiene el seguimiento de esa cola y evita que el planificador rutinario los tome.
