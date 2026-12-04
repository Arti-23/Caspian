# Supabase local de Caspian

Docker Desktop debe estar en ejecución. Estos comandos usan el proyecto local `db-01` y datos sintéticos.

```powershell
corepack pnpm dlx supabase@3.5.0 db start
corepack pnpm dlx supabase@3.5.0 db reset --local
Get-Content -Raw supabase/tests/catalog.sql | docker exec -i supabase_db_db-01 psql -U postgres -v ON_ERROR_STOP=1
```

El reset recrea la base local. La prueba SQL verifica los roles anónimo, autenticado sin membresía y miembro de gestión. También verifica los límites de precio y descuento, la obligación de asignar un destino a cada promoción y la presencia de variantes al publicar un producto. Sus datos de prueba se revierten al terminar.

Los importes fijos y los precios se guardan en centavos de ARS. Cada promoción tiene un producto o una categoría como destino. El catálogo usa una variante predeterminada para los productos simples y variantes con atributos para los productos configurables.

El bucket `store-media` es privado. Gestión puede cargar y leer objetos. La modificación y el borrado quedan para el flujo de MEDIA-01 que verifique referencias vigentes. La tienda puede consultar los metadatos asociados a contenido publicado. La entrega de archivos debe comprobar la visibilidad vigente desde el servidor en cada solicitud. Las rutas de los archivos del seed son referencias sintéticas.

## Acceso de gestión

Para probar `/gestion`, iniciá la pila local completa con `corepack pnpm dlx supabase@3.5.0 start`. Configurá `SUPABASE_URL` y `SUPABASE_PUBLISHABLE_KEY` en `apps/web/.env.local`. Usá la URL y la clave pública del proyecto local. La aplicación de gestión valida la sesión y consulta la membresía en cada acceso protegido. Para habilitar una cuenta de prueba, creala como administrador en Auth local y agregá su UUID a `public.management_members`.
