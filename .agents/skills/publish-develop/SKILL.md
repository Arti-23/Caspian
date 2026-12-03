---
name: publish-develop
description: Publish a validated Caspian change directly to develop or prepare an authorized develop-to-prod release PR. Use when asked to push, deliver an issue, or release Caspian.
---

# Publicar cambios de Caspian

Aplica las [reglas del repositorio](../../../AGENTS.md) y las [condiciones de revisión y CI](../../../docs/AUTONOMY.md). La integración habitual usa `develop`. Los únicos PR de este flujo promueven `develop` a `prod`.

## Integrar en develop

1. Confirma el remoto autorizado de Caspian, el issue y el alcance del commit. Comprueba la referencia vigente de `origin/develop`. Si la rama aún no existe, verifica la base de integración antes de inicializarla. Si la rama avanzó, integra sus cambios y vuelve a validar el nuevo SHA antes del push.
2. Comprueba los criterios de aceptación y los checks aplicables sobre el SHA que vas a publicar. Para un cambio protegido, verifica también la revisión independiente y la aprobación humana. Si falta un gate, registra el bloqueo y conserva el trabajo local.
3. Publica el commit validado con `git push origin HEAD:refs/heads/develop`, sin forzar el push. Si Git rechaza el avance, vuelve a comprobar la base y la evidencia. Conserva las protecciones vigentes.
4. Verifica que el SHA quedó integrado en el remoto. Registra el SHA y los resultados de los checks. Cierra el issue automáticamente cuando todos los checks requeridos hayan pasado.

Si la operación requiere GitHub CLI, comprueba la sesión activa con `gh auth status --hostname github.com`. Si falta autenticación, inicia `gh auth login` mediante el navegador. Mantén las credenciales en el almacén del sistema.

## Promover a prod

Con autorización de lanzamiento, abre o reutiliza un único PR de `develop` a `prod`. Comprueba el diff completo, el SHA y los gates de revisión y CI antes del merge. `prod` recibe cambios mediante ese PR. Con la integración Git configurada y `prod` como rama de producción, Vercel publica automáticamente al actualizarse `prod`. Verifica el resultado del despliegue asociado al SHA.
