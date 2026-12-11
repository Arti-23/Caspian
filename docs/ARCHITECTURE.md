# Arquitectura propuesta
## Límites
Un workspace pnpm, una aplicación web desplegable, un proceso local de automatización. No NestJS, microservicios, Redis, Turborepo ni ORM adicional por defecto. Cada comercio usa su propia instancia/configuración y proyecto Supabase; no introducir tenant_id ni aislamiento multi-tenant hasta existir requisito. Compartir plantilla por Git.

```text
apps/web/src/app/(storefront)/
apps/web/src/app/(management)/management/
apps/web/src/features/{catalog,products,categories,cart,checkout,promotions,media,banners,settings,auth}/
apps/web/src/shared/{ui,utils,theme}/
apps/web/src/lib/supabase/
tools/orchestrator/src/{adapters,scheduler,budget,execution,review,reporting,state}/
supabase/{migrations,seed.sql,config.toml}
.agents/skills/
.codex/
.github/workflows/
docs/
```
App Router, TypeScript strict, Tailwind y shadcn/ui, Zustand persist, Zod y React Hook Form (propuestas de implementación). Usar versiones estables compatibles, lockfile y versión Node fijada. Componentes servidor para catálogo/SEO, clientes solo donde haya interactividad. Route handlers o server actions para escrituras y validación de checkout; autorización en cada operación y RLS como defensa adicional. No enviar secrets/service role al navegador. No importar tooling de IA en web. UI compartida solo cuando exista reutilización real.

## Datos
Propuesta: categories, products, product_categories (si múltiples categorías son necesarias), variants, product_media, media_assets, promotions, promotion_products, promotion_categories, banners, store_settings, management_members. Auth de Supabase, miembros explícitamente habilitados; no registro público administrativo. IDs UUID, slug único, timestamps, restricciones FK y check. Usar enteros en centavos para dinero, no floats. Definir representación unificada de SKU vendible (variante por defecto no visible para producto simple es opción recomendada). Disponibilidad booleana, publicación draft/published/archived (archivado propuesto). Sin orders ni customers.
Promociones con objetivo categoría/producto, tipo porcentaje/monto fijo, valor validado y estado activo. Propuesta: no acumulación, mayor ahorro, piso cero, redondeo determinista; fechas opcionales fuera de MVP hasta aprobación. Validar descuento, disponibilidad y estado en servidor con datos vigentes. Impedir referencias huérfanas y garantizar consistencia en escrituras multi-entidad (transacción/RPC cuando proceda).

## Media y seguridad
Supabase Storage, sin AWS. Proponer límites iniciales configurables de tamaño y tipo, compresión de fotos, MP4 corto, lazy loading; validar contenido real y tamaño del lado servidor o mediante controles de storage, no confiar en extensión. Separar media privada de borrador y pública publicada; no asumir que ocultar una fila vuelve privado un bucket público. Diseñar publicación/despublicación y limpieza de archivos con reintentos y referencias compartidas seguras. No eliminar media usada por duplicados. Controlar RLS de todas las tablas y storage; validar roles anon, autenticado no miembro y miembro. Documentar pruebas negativas reproducibles aun sin suite E2E.

## Entornos y despliegue
Supabase CLI + Docker local, datos sintéticos, migraciones versionadas. Vercel se integra con Git y usa `prod` como rama de producción tras la autorización y configuración del entorno. Evaluar el plan disponible antes de activar producción comercial. Los entornos de preview quedan aislados de producción. CI ejecuta lint, typecheck, unit tests y build. Las migraciones protegidas se aprueban y aplican antes de cambios dependientes, con estrategia de compatibilidad y rollback. No presupuestar servicios pagos.

## Referencias para verificar al implementar
- https://supabase.com/docs/guides/getting-started/quickstarts/nextjs
- https://supabase.com/docs/guides/ai-tools/mcp
- https://vercel.com/pricing
- https://nextjs.org/docs
