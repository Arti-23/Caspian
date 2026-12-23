# Skills: aprendizaje y mantenimiento

La [skill `ui-motion`](../.agents/skills/ui-motion/SKILL.md) está activa y cubre transiciones y cambios de estado de componentes interactivos. Sus casos de evaluación incluyen teclado, interrupciones y reducción de movimiento. [Casos de evaluación](design/ui-motion-skill/README.md)

La propuesta de `implement-ui-component` está lista para revisión humana. Incluye el procedimiento para aplicar los tokens de Caspian y corroborar los componentes en Storybook. [Borrador y casos de evaluación](design/skill-proposal/README.md)
Una Skill encapsula un procedimiento repetible con disparador, entradas, pasos y resultado verificable. No es un agente ni una herramienta MCP. Mantener reglas globales en AGENTS.md, garantías en scripts/CI y detalles extensos en references/ cuando sean necesarios.

Crear una Skill cuando el procedimiento se repite o tiene riesgo relevante. Si dos Skills se activan siempre juntas y tienen la misma salida, considerar fusionarlas; si una tiene disparadores y resultados independientes, dividirla. No crear una por componente ni una por cada librería sin procedimiento concreto. Descripción en frontmatter con cuándo usar y cuándo no usar. Mantener SKILL.md breve y autocontenido, scripts deterministas, referencias bajo demanda. Un cambio de catálogo puede activar varias Skills legítimamente.

Primeras Skills incluidas: refine-issue, implement-feature, review-change, create-skill. Son borradores iniciales sujetos a revisión humana. Candidatas posteriores: schema-migration, manage-media, implement-ui-component, diagnose-ci, validate-promotion. No activar automáticamente nuevas propuestas. Evals: conjunto de tareas positivas, negativas y limítrofes; verificar selección, cumplimiento, tokens y calidad contra baseline sin Skill. Revisar falsos positivos/negativos y ajustar descripción. Ejecutar en worktrees de prueba sin producción ni secretos. Referencia: https://developers.openai.com/blog/eval-skills

[`publish-develop`](../.agents/skills/publish-develop/SKILL.md) se aplica al publicar un cambio revisado, después de la implementación, o al promover una versión autorizada. Comparar el flujo con y sin la Skill en un repositorio de prueba, verificando rama destino, SHA, PRs y resultado de los checks.

- Casos positivos. Push de un issue validado, revalidación tras un avance de `develop` y promoción autorizada de `develop` a `prod`.
- Casos negativos. Solicitud limitada a implementar, push con checks fallidos y push directo a `prod`.
- Caso limítrofe. Cambio protegido con checks aprobados y aprobación humana pendiente. Debe quedar preparado localmente.
