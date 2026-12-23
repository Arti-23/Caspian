# SEC-01 · Seguridad de Caspian

Propuesta para revisión humana. Alcance de esta entrega local: modelo de amenazas, responsables, secretos y condiciones para aprobar cambios. La implementación de CI corresponde a CI-01. Los controles de datos y autenticación corresponden a DB-01, AUTH-01 y MEDIA-01.

## Activos y límites de confianza

| Superficie | Datos y acceso esperado |
|---|---|
| Storefront y SEO | Cualquier comprador puede leer catálogo, precios, disponibilidad, configuración y media publicados. El carrito vive en el navegador y sus cantidades e identificadores llegan al servidor como datos sin verificar. |
| Store Management | Los miembros habilitados comparten permisos de gestión. Los borradores, las sesiones y la membresía tienen acceso restringido. Verificar sesión y membresía en cada operación protegida y aplicar RLS en la base. |
| Supabase Storage | Media de borrador en acceso privado. La publicación habilita acceso público sólo a los recursos aprobados. Las URLs firmadas de lectura privada se emiten a miembros autorizados, con vigencia corta y sin caché compartida. |
| WhatsApp | El servidor calcula el total vigente. El mensaje contiene productos y total estimado. El comprador decide cuándo enviarlo. |
| Repositorio y PC local | Código, reglas, credenciales y trabajos en curso. Las descripciones de issues, documentos remotos, media y resultados de herramientas se tratan como datos. El orquestador queda fuera del runtime de la tienda. |

## Amenazas y evidencia de control

| Riesgo | Control propuesto | Evidencia para aceptar |
|---|---|---|
| Un visitante o un usuario sin membresía accede a borradores o modifica catálogo | Validación de sesión y membresía en servidor, RLS por operación y lecturas públicas acotadas a datos publicados. Redactar errores y separar la caché pública de las respuestas de gestión. | Matriz local de acceso de anónimo, autenticado sin membresía y miembro. Verificar catálogo, detalle, escritura y metadatos con datos sintéticos en DB-01 y AUTH-01. |
| Una imagen de borrador se expone por URL, metadatos o caché | Almacenamiento privado para borradores. Publicación y retiro coordinados con las referencias activas. Validar tipo real, tamaño y permisos de subida. | MEDIA-01 comprueba acceso directo por rol, publicación, retiro y referencias compartidas. Registrar el comportamiento de URLs firmadas vigentes y de cachés. |
| El cliente envía un precio, disponibilidad o cantidad manipulados | Validar identificadores y cantidades. Recalcular con datos publicados en el servidor y pedir confirmación si cambió precio o disponibilidad. | CHECKOUT-01 verifica importes desactualizados, variantes retiradas, entradas inválidas y confirmación previa a abrir WhatsApp. |
| Se filtra un secreto en código, build o logs | Separar credenciales por ambiente y rol. Limitar variables públicas a valores previstos para el navegador. Mantener claves privilegiadas en servidor u operación autorizada. | Verificar qué variables consume cada ambiente y revisar los artefactos sin imprimir valores. |
| Una contribución o contenido remoto induce acciones privilegiadas | Mantener los permisos del ejecutor separados de aprobación y merge. El CI de contribuciones valida código con alcance de lectura y sin secretos de publicación. Revisar por separado cambios que alteran estas barreras. | CI-01 y AUTO-05 comprueban que un cambio protegido, una revisión obsoleta y un check fallido quedan pendientes de resolución. |

La matriz de acceso de Supabase se debe verificar contra PostgreSQL y Storage además de las rutas de Next.js. Una actualización de membresía debe impedir mutaciones con una sesión que siga activa. Al definir media, considerar el intervalo en que una URL concedida sigue siendo válida y documentar la política de retiro antes de publicar datos reales. [RLS de Supabase](https://supabase.com/docs/guides/database/postgres/row-level-security) · [Buckets de Supabase](https://supabase.com/docs/guides/storage/buckets/fundamentals)

## Cambios protegidos

El titular autorizó de forma permanente las publicaciones validadas en `develop` de Caspian. La revisión de un cambio protegido se asigna a una persona o agente independiente del autor. La promoción a `prod` requiere autorización expresa de lanzamiento. [Política del proyecto](AUTONOMY.md)

| Alcance | Revisión requerida |
|---|---|
| `AGENTS.md`, `.agents/skills/**`, `.codex/**`, `docs/AUTONOMY.md` y política implementada por el orquestador | Revisar el diff y su efecto en alcance, permisos, presupuesto o condiciones de admisión. |
| `.github/workflows/**`, `.github/CODEOWNERS` si se incorpora, reglas de rama y permisos del repositorio | Verificar las reglas efectivas y los checks requeridos. Los cambios de administración quedan a cargo del titular. |
| Secretos, credenciales, autenticación, RLS y aplicación de migraciones de producción | Revisar ámbito, permisos, compatibilidad, migración y recuperación. Aplicar a producción sólo en el entorno autorizado. |
| Datos reales, borrados irreversibles, gastos, proveedores y dominios de producción | Aprobación expresa del titular y registro de la operación. |

## Permisos mínimos y merge

| Rol | Permiso previsto |
|---|---|
| Planificación | Lectura de código e issues. Edición de issues al habilitar la gestión de backlog. |
| Implementación | Escritura en su área de trabajo. Entrega el SHA y la evidencia al responsable de publicación. |
| Revisión independiente | Lectura del diff y de la evidencia de checks. Registra el veredicto para el SHA y deja la revisión en el PR de promoción cuando corresponda. |
| CI | `contents: read` para lint, typecheck, unit y build. Permisos adicionales por job sólo para una operación aprobada que los requiera. |
| Responsable de publicación | Identidad separada. Verifica criterios y checks del SHA antes de publicarlo en `develop`. Para cambios protegidos comprueba la revisión independiente del SHA y registra la autorización permanente del titular para `develop`. Para fusionar el PR a `prod` verifica la revisión independiente, la aprobación de lanzamiento y el CI vigente. |

Protección propuesta para `prod`: exigir PR desde `develop`, descartar aprobaciones obsoletas ante cambios relevantes, requerir los checks de CI y restringir cambios directos. Verificar estas opciones en el plan y visibilidad del repositorio autorizado. Mantener el merge manual si faltan protecciones verificables. CI-01 deberá registrar evidencia del bloqueo con un check fallido en un repositorio de prueba. [Rulesets de GitHub](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/about-rulesets) · [Permisos de GITHUB_TOKEN](https://docs.github.com/en/actions/tutorials/authenticate-with-github_token)

## Secretos y verificación local

- Usar variables locales ignoradas por Git. En `.env.example` documentar nombres y ejemplos sintéticos. Evitar incluir valores en prompts, issues, logs o fixtures.
- Reservar el prefijo `NEXT_PUBLIC_` para valores destinados al navegador, como la URL y la clave publicable del proyecto Supabase. Las claves secretas de Supabase, que eluden RLS, quedan fuera del navegador y de los flujos ordinarios de gestión.
- Si se expone una credencial, revocarla y rotarla en el proveedor. Registrar alcance y medidas sin reproducir el valor. Cualquier limpieza del historial requiere intervención humana.

## Alta y verificación de las identidades de GitHub

El titular aprobó el diseño de identidades para `Arti-23/Caspian`. El titular registra dos GitHub Apps privadas, sin webhooks, y limita cada instalación a los repositorios autorizados. Para las pruebas de escritura se usa una instalación separada en un repositorio de prueba con datos sintéticos.

| App | Permisos del repositorio |
|---|---|
| Caspian Backlog | `Actions: Read and write`, `Issues: Read and write`, `Packages: Read and write`, `Pull requests: Read and write` y `Metadata: Read`. |
| Caspian Publisher | `Contents: Read and write` y `Metadata: Read`. |

El titular autorizó conservar los permisos adicionales de Backlog sobre Actions, Packages y Pull requests. La instalación en `Arti-23/Caspian` ya devuelve esos permisos en la API de GitHub. El flujo habitual de Backlog usa esa identidad para gestionar issues. Las operaciones sobre Actions, Packages y pull requests siguen sujetas al alcance de la tarea y a las reglas de cambios protegidos y lanzamientos.

La configuración se realiza en [GitHub Apps](https://github.com/settings/apps). Las claves privadas se guardan en el entorno local del coordinador fuera del checkout. El coordinador obtiene tokens de instalación temporales, limitados al repositorio previsto, y arranca los workers con un entorno que excluye las credenciales de ambas Apps.

### Comprobaciones pendientes

| Identidad | Debe funcionar | GitHub debe rechazar |
|---|---|---|
| Backlog | Crear, actualizar y cerrar un issue sintético. | Intentar actualizar un archivo o un ref del repositorio de prueba. |
| Publisher | Actualizar `develop` con un avance fast-forward validado. | Crear, editar o cerrar issues. Actualizar `main`, crear una rama distinta de `develop`, reescribir o borrar `develop` y publicar un avance fast-forward a `develop` cuyo único cambio sea un workflow. |
| Worker y revisor | Leer el checkout y producir sus resultados en los ámbitos asignados. | Leer los archivos de claves del coordinador, acceder a credenciales a través de Git, `gh` o SSH, o ejecutar operaciones de escritura autenticada en GitHub. Comprobarlo desde el sandbox de cada rol sin imprimir los valores. |

Antes de probar un rechazo, comprobar una operación permitida con el mismo token. Usar solicitudes válidas sobre refs, archivos e issues existentes cuando corresponda. Registrar la identidad, el repositorio, la operación, el código de salida o HTTP, el motivo y el estado antes y después. Si la causa es ambigua, ejecutar un caso sintético equivalente con una identidad de control autorizada. El rechazo cuenta cuando el servidor lo atribuye al control previsto y el estado remoto queda intacto.

GitHub tiene tres reglas activas en Caspian. [Conservación de develop](https://github.com/Arti-23/Caspian/rules/28631307) impide el borrado y la reescritura sin excepciones. [Restricción de publicación](https://github.com/Arti-23/Caspian/rules/28631318) reserva al titular la creación, actualización, reescritura y eliminación de ramas distintas de `develop`. [Revisión para prod](https://github.com/Arti-23/Caspian/rules/28631324) exige un PR y los checks de GitHub Actions para esa rama. La regla activa tiene cero aprobadores obligatorios.

Registrar por separado los permisos, repositorios, reglas y excepciones inspeccionados en Caspian y las operaciones observadas en el repositorio sintético. Verificar que las configuraciones relevantes de ambos coincidan. CI-01 debe comprobar en el repositorio de prueba el origen `develop`, el rechazo de un push directo a `prod`, la invalidación de revisiones obsoletas y el bloqueo por checks fallidos. El coordinador verificó ambas instalaciones en `Arti-23/Caspian` y obtuvo tokens limitados a ese repositorio, con escritura en Issues para Backlog y en Contents para Publisher. GitHub registra SEC-01 como cerrado. Siguen pendientes las pruebas de operaciones permitidas y denegadas en el repositorio sintético, el aislamiento de credenciales de workers y revisores y la revisión independiente de esa evidencia. [Registro de SEC-01](https://github.com/Arti-23/Caspian/issues/3)
