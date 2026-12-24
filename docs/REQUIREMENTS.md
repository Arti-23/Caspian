# Requisitos vinculantes
Fuente de verdad: cuestionario original de 48 respuestas y confirmaciones posteriores explícitas. En caso de conflicto prevalece este archivo; no adoptar propuestas previas (Emotion, CMS de terceros) sin autorización.

| ID | Decisión |
|---|---|
| 01 | Plantilla reutilizable para múltiples tiendas; no SaaS multi-tenant. |
| 02 | Productos genéricos; primera validación con cartucheras, neceseres, bolsas artesanales. |
| 03 | Argentina, ARS, español. |
| 04 | Variantes con precios independientes. |
| 05 | Venta a pedido. Todas las variantes de un producto publicado se pueden solicitar. Los borradores quedan fuera de la tienda. |
| 06 | Precio variable por producto y variante. |
| 07 | Categorías, búsqueda, filtros y ordenamiento. |
| 08 | Sin cuenta de comprador. |
| 09 | Carrito persistente en localStorage. |
| 10 | Solo solicitud por WhatsApp, sin tabla de pedidos. |
| 11 | Mensaje con productos y total, sin datos personales adicionales. |
| 12 | Entrega a coordinar por WhatsApp. |
| 13 | Promociones por categoría y por producto, porcentaje o monto fijo ARS. |
| 14 | CMS propio: Store Management. |
| 15 | Productos, categorías, banners y datos de tienda editables. |
| 16 | Imágenes y videos cortos. |
| 17 | Usuarios de gestión con iguales permisos. |
| 18 | Borradores y publicación manual. |
| 19 | Carga individual y duplicación. Sin carga masiva ni CSV en MVP. |
| 20 | Diseño generado por IA durante desarrollo. |
| 21 | Tailwind CSS. |
| 22 | shadcn/ui + componentes propios. |
| 23 | Zustand. |
| 24 | Logo con carga directa en gestión. La persona titular ajusta la tipografía y los colores en la configuración de la instalación. |
| 25 | SEO completo: sitemap, metadata, datos estructurados. |
| 26 | Sin PWA inicialmente. |
| 27 | Monorepo/workspace: Next.js full stack + orquestador independiente. |
| 28 | Vercel en desarrollo; evaluar producción. |
| 29 | Supabase PostgreSQL. |
| 30 | Supabase Storage. |
| 31 | Local y producción; no staging permanente. |
| 32 | USD 0 de infraestructura durante desarrollo. |
| 33 | Solo suscripción ChatGPT; no API facturada. |
| 34 | Ejecución en PC local. |
| 35 | Continuo mientras haya tareas listas y Codex permita ejecuciones con la suscripción. Sin presupuesto diario propio. |
| 36 | Push directo a `develop` de cambios validados con autorización permanente del titular. Los cambios protegidos requieren revisión independiente del SHA. Promoción de `develop` a `prod` por PR con aprobación expresa de lanzamiento, revisión y CI. |
| 37 | Orquestador con subagentes especializados. |
| 38 | Hasta dos tareas independientes simultáneas. |
| 39 | Agente genera, refina y prioriza backlog automáticamente. |
| 40 | Hasta tres reintentos y luego otra tarea. |
| 41 | Reporte diario consolidado. |
| 42 | IA propone nuevas Skills; aprobación humana obligatoria. |
| 43 | Tests unitarios automatizados; navegador manual por usuario. |
| 44 | Cobertura enfocada en lógica crítica, sin umbral global arbitrario. |
| 45 | Validaciones automáticas para todos los cambios. Revisión independiente para cambios protegidos y promociones a `prod`. |
| 46 | Lint, typecheck, build obligatorios; también ejecutar unit tests por 43. |
| 47 | Despliegue automático en Vercel cuando se actualiza `prod`, una vez autorizado y configurado el entorno productivo. |
| 48 | Documentación, Git y estado persistente. |

Confirmación adicional: ninguna IA integrada al producto. No Playwright, Sentry ni Figma inicialmente. No pagos, pedidos persistidos, facturación, CRM, personal, logística, marketplace, reserva de stock ni AWS inicialmente.

## Criterios funcionales
- Storefront responsive en español: home, catálogo, detalle, carrito. Navegación por teclado, estados vacíos/error/carga.
- Precio y estado de publicación actuales se revalidan en servidor antes de generar wa.me. Informar cambios y pedir confirmación. No afirmar que se envió o confirmó pedido. WhatsApp requiere acción del comprador. Total estimado sujeto a confirmación de vendedora.
- Store Management responsive, orientado al celular: login, CRUD de productos/categorías, multimedia, promociones, banners, configuración. Los selectores de imágenes también permiten cargar una imagen desde el dispositivo o la cámara cuando esté disponible. Previsualizar y ordenar media. Duplicar como borrador con identidad nueva, sin publicar accidentalmente.
- Productos sin variantes visibles y con variantes; permitir gestionar atributos configurables (tamaño, estampado, etc.). Publicar solo con campos requeridos válidos.
- No exponer borradores ni datos privados por consultas públicas, SEO o URLs de media privadas.
- La tienda no ejecuta llamadas a modelos de IA ni depende del orquestador.
