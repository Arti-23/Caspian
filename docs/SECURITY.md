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

La aprobación corresponde a un mantenedor humano autorizado. El autor y el agente ejecutor no aprueban su propio cambio. Esta tabla traduce la política vigente a archivos y operaciones previstos para Caspian. [Política del proyecto](AUTONOMY.md)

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
| Implementación | Escritura en su área de trabajo y, cuando se autorice el remoto, en su rama y PR. |
| Revisión independiente | Lectura de diff y evidencia de CI. Permiso para dejar la revisión en el PR cuando exista el repositorio. |
| CI | `contents: read` para lint, typecheck, unit y build. Permisos adicionales por job sólo para una operación aprobada que los requiera. |
| Responsable de merge | Identidad separada. Verifica criterios, revisión independiente sin bloqueos y estado de CI para el SHA vigente antes de fusionar por PR. |

Propuesta para la rama principal: exigir PR, descartar aprobaciones obsoletas ante cambios relevantes, requerir los checks de CI y restringir cambios directos. Verificar estas opciones en el plan y visibilidad del repositorio autorizado. Mantener el merge manual si faltan protecciones verificables. CI-01 deberá registrar evidencia del bloqueo con un check fallido en una rama de trabajo. [Rulesets de GitHub](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/about-rulesets) · [Permisos de GITHUB_TOKEN](https://docs.github.com/en/actions/tutorials/authenticate-with-github_token)

## Secretos y verificación local

- Usar variables locales ignoradas por Git. En `.env.example` documentar nombres y ejemplos sintéticos. Evitar incluir valores en prompts, issues, logs o fixtures.
- Reservar el prefijo `NEXT_PUBLIC_` para valores destinados al navegador, como la URL y la clave publicable del proyecto Supabase. Las claves secretas de Supabase, que eluden RLS, quedan fuera del navegador y de los flujos ordinarios de gestión.
- Si se expone una credencial, revocarla y rotarla en el proveedor. Registrar alcance y medidas sin reproducir el valor. Cualquier limpieza del historial requiere intervención humana.

La validación local de esta entrega consiste en revisar la correspondencia con [requisitos](REQUIREMENTS.md), [arquitectura](ARCHITECTURE.md) y [autonomía](AUTONOMY.md) y conservar los resultados de lint, typecheck, unit y build. La carpeta carece de repositorio Git y remoto autorizado. La aprobación humana, la revisión independiente y la verificación de permisos efectivos siguen pendientes.
