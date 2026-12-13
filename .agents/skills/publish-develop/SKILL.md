---
name: publish-develop
description: Publish a validated Caspian change directly to develop or prepare an authorized develop-to-prod release PR. Use when asked to push, deliver an issue, or release Caspian.
---

# Publicar cambios de Caspian

Aplica las [reglas del repositorio](../../../AGENTS.md) y las [condiciones de revisión y CI](../../../docs/AUTONOMY.md). La integración habitual usa `develop`. Los únicos PR de este flujo promueven `develop` a `prod`.

## Integrar en develop

1. Confirma el remoto autorizado de Caspian y el issue. Actualiza `origin/develop` y fija el SHA de la base y el SHA candidato. Comprueba que la base sea antecesora del candidato. Clasifica todos los cambios que entrarían en la rama, incluidos los de commits intermedios. Ante un avance de la base, reconcilia y repite la validación.
2. Comprueba los criterios de aceptación y los checks sobre el SHA candidato. La autorización permanente del titular cubre la publicación en `develop` de `Arti-23/Caspian`. Para una entrega con cambios protegidos, vincula la revisión independiente al mismo SHA y verifica que no haya hallazgos bloqueantes. Si falta evidencia, conserva la entrega local.
3. El coordinador publica con la instalación de Caspian Publisher limitada al repositorio. Comprueba el origen de la credencial usada por Git y evita la selección implícita de credenciales personales. Envía el SHA literal validado con `git push origin <sha-validado>:refs/heads/develop`, sin forzar el push.
4. Verifica que el SHA quedó integrado en el remoto. Registra la evidencia y cierra el issue con Caspian Backlog tras pasar todos los checks requeridos. Si falta la identidad de una operación, registra la operación pendiente.

Mantén los tokens de instalación en el entorno del coordinador durante su uso. La autenticación interactiva del titular se emplea para administrar las instalaciones y aprobar las operaciones reservadas a su rol.

## Promover a prod

Con autorización de lanzamiento, el titular abre o reutiliza el PR de `develop` a `prod`. Antes de fusionarlo comprueba el diff completo, la revisión independiente y los checks de CI vigentes para ese SHA. Con la integración Git configurada y `prod` como rama de producción, Vercel publica automáticamente al actualizarse `prod`. Verifica el resultado del despliegue asociado al SHA.
