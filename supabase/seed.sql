insert into public.categories (id, slug, name, published) values
  ('10000000-0000-4000-8000-000000000001', 'cartucheras', 'Cartucheras', true),
  ('10000000-0000-4000-8000-000000000002', 'coleccion-en-preparacion', 'Colección en preparación', false);

insert into public.products (id, slug, name, description, published) values
  ('20000000-0000-4000-8000-000000000001', 'cartuchera-lienzo', 'Cartuchera de lienzo', 'Producto de demostración.', true),
  ('20000000-0000-4000-8000-000000000002', 'neceser-de-muestra', 'Neceser de muestra', 'Borrador de demostración.', false);

insert into public.product_categories (product_id, category_id) values
  ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001'),
  ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000002');

insert into public.variants (product_id, name, is_default, attributes, price_cents, available) values
  ('20000000-0000-4000-8000-000000000001', 'Natural', false, '{"color":"natural"}', 1250000, true),
  ('20000000-0000-4000-8000-000000000001', 'Azul', false, '{"color":"azul"}', 1320000, false),
  ('20000000-0000-4000-8000-000000000002', 'Estándar', true, '{}', 1480000, true);
