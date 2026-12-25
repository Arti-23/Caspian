# Lanzamiento de Caspian

[REL-01](https://github.com/Arti-23/Caspian/issues/26) sigue el primer lanzamiento. [QA-01](https://github.com/Arti-23/Caspian/issues/25#issuecomment-7432114551) registra la aceptación del MVP. La aprobación de QA habilita esta preparación. El titular autoriza por separado el entorno, el dominio y la promoción a producción.

## Condiciones de lanzamiento

- Registrar el uso previsto, proveedor, plan, proyecto y URL pública aprobados, referencia del proyecto Supabase alojado y quién coordina el lanzamiento. Registrar también el SHA candidato de `develop`, la revisión independiente y los checks.
- Para una demo personal no comercial, el destino previsto es Vercel Hobby con datos sintéticos. Se puede usar el subdominio incluido de Vercel. Si Caspian pasa a promocionar ventas o a recibir consultas reales de compra, volver a evaluar la elegibilidad del plan antes de cambiar el uso. [Condiciones de Vercel](https://vercel.com/legal/terms)
- La inspección del repositorio del 5 de diciembre de 2026 encontró `main` y `develop`. Antes del primer PR, el titular debe establecer `prod` en una base aprobada. `e5ac98dc2d08810189caf969f370778014aca97f` es la base histórica de `main` y es ancestro del candidato de QA. Verificar el SHA y el diff antes de adoptarla como base inicial. Crear la referencia con la identidad admitida por las reglas activas, antes de activar el despliegue.
- GitHub exige un PR para actualizar `prod`, resolver las conversaciones y pasar **Caspian checks** de GitHub Actions con la rama al día. La regla exige cero aprobaciones en GitHub y no exige la aprobación del último push. La revisión independiente del candidato y la autorización de lanzamiento del titular siguen siendo condiciones del proyecto. [Regla activa de prod](https://github.com/Arti-23/Caspian/rules/28631324)

## Configurar el destino

1. Con la decisión de hosting registrada, preparar el proyecto Next.js para el repositorio `Arti-23/Caspian`. La aplicación vive en `apps/web`, el lockfile está en la raíz y CI usa Node 24 y pnpm fijado por el manifiesto. En Vercel, configurar `apps/web` como Root Directory y permitir archivos del monorepo fuera de ese directorio. Comprobar en un build que se usa el workspace y el lockfile correctos. [Monorepos en Vercel](https://vercel.com/docs/monorepos/monorepo-faq)
2. Instalar la GitHub App de Vercel con acceso a `Arti-23/Caspian`, conectar el repositorio al proyecto y verificar que **Production → Branch Tracking** apunte a `prod`. Usar un dominio de prueba separado para las vistas previas. En la instalación inicial, comprobar que el primer despliegue corresponda al commit ya integrado en `prod`. [Integración Git](https://vercel.com/docs/git#customizing-the-production-branch)
3. Configurar estas variables en el entorno **Production** del proveedor aprobado. Las previews que necesiten datos usan exclusivamente un proyecto aislado. [Variables por entorno en Vercel](https://vercel.com/docs/environment-variables)

| Variable | Valor esperado |
| --- | --- |
| `SITE_URL` | Origen HTTPS del dominio público aprobado, sin rutas. |
| `SUPABASE_URL` | URL HTTPS del proyecto Supabase productivo aprobado. |
| `SUPABASE_PUBLISHABLE_KEY` | Clave publicable de ese mismo proyecto. |
| `SUPABASE_SERVICE_ROLE_KEY` | Clave privilegiada del servidor del mismo proyecto, usada para media y para crear cuentas de Gestión. |

Mantener las claves fuera de Git, los logs y los comentarios. La clave privilegiada se configura solo para el servidor.

## Aplicar migraciones

Ensayar las migraciones desde una base Supabase local vacía y ejecutar las suites SQL de catálogo y promociones con datos sintéticos. En el lanzamiento, operar desde un checkout limpio del SHA revisado y confirmar el proyecto remoto antes de cada comando. Comparar el historial y el ensayo en seco con el diff del PR.

El ensayo del 5 de diciembre de 2026 aplicó las 12 migraciones desde una base local aislada. Confirmó que el catálogo y la membresía arrancan vacíos y que `store-media` queda privado. Después se cargó el seed sintético para ejecutar las dos suites SQL. Ambas pasaron.

```powershell
$caspianProjectRef = 'REFERENCIA_DEL_PROYECTO_APROBADO'
corepack pnpm dlx supabase@3.5.0 migration list --remote=$caspianProjectRef
corepack pnpm dlx supabase@3.5.0 db push --dry-run --remote=$caspianProjectRef
```

Antes de aplicar, guardar una copia de base de datos recuperable con el método disponible en el plan aprobado. En planes sin backup adecuado, usar un respaldo lógico según la guía de Supabase y probar su restauración en un destino aislado. Los archivos guardados en Storage se respaldan aparte. Registrar hora, cobertura y ubicación segura del respaldo. [Backups de Supabase](https://supabase.com/docs/guides/platform/backups)

Con la aprobación de la operación, el titular aplica la lista revisada desde el mismo SHA y vuelve a consultar el historial. El lanzamiento usa únicamente migraciones versionadas. Mantener el seed sintético en local. Si falla una migración o aparece una versión inesperada, detener la promoción, registrar qué quedó aplicado y preparar una corrección revisada. [Migraciones con Supabase CLI](https://supabase.com/docs/guides/local-development/cli-workflows)

```powershell
corepack pnpm dlx supabase@3.5.0 db push --remote=$caspianProjectRef
corepack pnpm dlx supabase@3.5.0 migration list --remote=$caspianProjectRef
```

Para el primer lanzamiento, comprobar después de migrar que el bucket `store-media` sea privado. Dar de alta en Auth las cuentas de gestión aprobadas y registrar sus membresías en `public.management_members` mediante el procedimiento autorizado.

## Promover y verificar

1. El titular abre el PR `develop → prod`. Verificar que la rama de origen sea `develop` de este repositorio, que el SHA coincida con el revisado y que **Caspian checks** esté en verde en ese PR. Si cambia el SHA, volver a revisar y verificar CI.
2. Con el entorno aprobado, migraciones verificadas y autorización expresa de lanzamiento, el titular fusiona el PR. Registrar el SHA que quedó en `prod`. En Vercel, verificar que la integración Git haya creado un despliegue de **Production** para la rama `prod` con ese mismo SHA. Esperar a que el despliegue quede listo y promovido, y comprobar que el dominio aprobado apunte al nuevo despliegue. Registrar el ID y la URL en REL-01. [Promoción de despliegues](https://vercel.com/docs/deployments/promoting-a-deployment)
3. En el primer despliegue, habilitar el acceso a gestión para la preparación y mantener restringido el acceso durante la revisión del contenido. Vercel Authentication permite proteger todos los despliegues, incluso en Hobby. En la URL del despliegue, ingresar con una cuenta autorizada, configurar la identidad de la demostración y cargar productos sintéticos. Mantenerlos como borradores hasta comprobar nombre, imagen, precio y disponibilidad. Publicar al menos un producto de demostración para comprobar ficha, carrito y preparación de la consulta por WhatsApp con un número de prueba. [Protección de despliegues en Vercel](https://vercel.com/changelog/protect-production-deployments-for-free-on-every-plan)
4. Habilitar el dominio aprobado tras esa comprobación. Verificar desde allí la portada, catálogo, ficha, carrito, precio vigente en el mensaje de WhatsApp, canónicas, sitemap, acceso a gestión y visibilidad de media. Verificar el mensaje de WhatsApp sin enviarlo. Registrar URL, SHA, ID del despliegue, fecha y resultado de las comprobaciones en REL-01.

## Revertir un lanzamiento

- Si la aplicación falla, identificar un despliegue previo compatible con el esquema vigente y verificar que sus variables sigan apuntando al proyecto y a credenciales válidos. Restaurarlo con **Instant Rollback** en Vercel. Verificar dominio, SHA y catálogo. El rollback desactiva la asignación automática del dominio. Cuando la corrección esté lista, promover manualmente el despliegue validado para reactivarla. Registrar ambos despliegues. [Instant Rollback](https://vercel.com/docs/instant-rollback)
- Para el primer lanzamiento, planificar cómo retirar el nuevo despliegue del dominio si no existe una versión anterior. Mantener disponible la página anterior cuando exista o retirar la asignación del dominio hasta corregir el fallo.
- Si falla el esquema, preparar una migración correctiva hacia adelante cuando sea posible. Si hace falta restaurar, coordinar una ventana con el titular, preservar los datos escritos desde el respaldo, restaurar y comprobar la copia de base y Storage en un destino aislado antes de decidir el cambio de tráfico. La reversión de Vercel solamente revierte la aplicación. Mantener el historial de migraciones y los registros de incidentes.
