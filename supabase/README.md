# Supabase local de Caspian

Docker Desktop debe estar en ejecución. Estos comandos usan el proyecto local `db-01` y datos sintéticos.

```powershell
corepack pnpm dlx supabase@3.5.0 db start
corepack pnpm dlx supabase@3.5.0 db reset --local
Get-Content -Raw supabase/tests/catalog.sql | docker exec -i supabase_db_db-01 psql -U postgres -v ON_ERROR_STOP=1
```

El reset recrea la base local. La prueba SQL verifica los roles anónimo, autenticado sin membresía y miembro de gestión. También verifica los límites de precio y descuento, la obligación de asignar un destino a cada promoción y la presencia de variantes al publicar un producto. Sus datos de prueba se revierten al terminar.

```powershell
Get-Content -Raw supabase/tests/promotions.sql | docker exec -i supabase_db_db-01 psql -U postgres -v ON_ERROR_STOP=1
```

Los importes fijos y los precios se guardan en centavos de ARS. Cada promoción tiene un producto o una categoría como destino. Se aplica el mayor ahorro por variante, sin acumular descuentos. Los porcentajes se redondean al centavo más cercano, con medio centavo hacia arriba. El descuento nunca supera el precio. Ante un empate se prefiere la promoción directa del producto. El catálogo usa una variante predeterminada para los productos simples y variantes con atributos para los productos configurables.

El bucket `store-media` es privado. Las rutas de carga, vista previa y borrado requieren membresía. La entrega pública consulta la visibilidad vigente en cada solicitud y desactiva la caché. Las rutas de los archivos del seed son referencias sintéticas.

Configurá `SUPABASE_SERVICE_ROLE_KEY` solo del lado servidor para probar archivos. La biblioteca de gestión está en `/gestion/archivos`. La carga acepta JPEG, PNG, WebP y MP4 no fragmentado con pistas de video y audio hasta 4 MB. Se recodifican las imágenes y se verifica un máximo de 30 segundos en la cabecera y las tablas de tiempos del MP4. Las vistas previas soportan rangos de bytes. El borrado reserva primero el registro y rechaza archivos con referencias vigentes. Si Storage falla, gestión puede reintentar la operación desde la biblioteca.

## Acceso de gestión

Para probar `/gestion`, iniciá la pila local completa con `corepack pnpm dlx supabase@3.5.0 start`. Configurá `SUPABASE_URL` y `SUPABASE_PUBLISHABLE_KEY` en `apps/web/.env.local`. Usá la URL y la clave pública del proyecto local. La aplicación de gestión valida la sesión y consulta la membresía en cada acceso protegido. Para habilitar una cuenta de prueba, creala como administrador en Auth local y agregá su UUID a `public.management_members`.
