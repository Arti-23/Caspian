alter table public.store_settings add column home_hero_copy jsonb
  check (jsonb_typeof(home_hero_copy) = 'object');

-- Keep the current title independent of subsequent photo reordering.
with first_photo as (
  select heading, description, heading in ('Colección de muestra', 'Hecho a mano') as standard
  from public.banners where published order by position, id limit 1
)
update public.store_settings set home_hero_copy = jsonb_build_object(
  'eyebrow', 'Detalles que acompañan',
  'title', case when standard then 'Hecho' else heading end,
  'stitched', case when standard then 'a mano' else '' end,
  'description', coalesce(nullif(description, ''), 'Pequeñas cosas para todos los días. Diseñadas y confeccionadas con amor.'),
  'button', 'Ver catálogo',
  'note', E'pequeños detalles\nhechos con amor ♡'
) from first_photo;
