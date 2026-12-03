---
name: implement-ui-component
description: Crear o modificar un componente de interfaz de Caspian con tokens semánticos, estados accesibles e historias en Storybook. Usar para primitivas compartidas y patrones de interfaz reutilizables. Excluir lógica de negocio, cambios a pantallas que sólo componen componentes existentes y tareas limitadas a documentación.
---

# Implementar un componente de Caspian

1. Leer los criterios de la issue y `docs/design/README.md`. Identificar el componente, sus consumidores y sus estados reales. Revisar `apps/web/src/shared/ui/` y `apps/web/stories/` para reutilizar una primitiva o extender una historia existente.
2. Elegir semántica HTML y una API tipada. Consultar shadcn/ui si existe una primitiva apropiada. Aplicar los tokens semánticos de Caspian y usar el tema del área desde `ThemeScope`. Dejar decisiones de precios, permisos y publicación en su módulo de negocio.
3. Implementar los estados que requiere la issue. Para controles interactivos, conservar nombre accesible, foco visible, área táctil y navegación por teclado. En campos con error, asociar el mensaje al campo. Si el componente abre un diálogo, comprobar Escape y restauración de foco.
4. Crear o actualizar las historias CSF en `apps/web/stories/`. Importar el componente real y usar datos sintéticos de Caspian. Mantener el centrado del Canvas definido en el decorador común. Exportar primero `Default` con nombre visible `default`, como muestrario de todas las variantes y estados aplicables. Después exportar historias individuales para inspeccionar cada variante o comportamiento. Reutilizar las mismas props de ejemplo en el muestrario y en las historias individuales cuando corresponda.
5. Verificar en Storefront y Store Management con un viewport de 320 píxeles CSS de ancho. En **Viewport**, elegir **Móvil · 320 px** y comprobar que el contenido se adapte sin recortarse, perder funcionalidad ni requerir desplazamiento horizontal. Registrar los resultados del panel de accesibilidad y de las comprobaciones manuales ejecutadas. Correr lint, typecheck, unit, build de la app y los comandos de typecheck y build de Storybook documentados en `docs/design/storybook.md`.

La entrega incluye el componente, las historias y los resultados de los checks. Indicar qué interacción aún requiere comprobación manual, cuándo falla el entorno y qué issue consume el componente.
