begin;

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

insert into public.promotions (name, product_id, discount_kind, discount_value, active) values
  ('Diez por ciento en lienzo', '20000000-0000-4000-8000-000000000001', 'percentage', 10, true),
  ('Promoción de borrador', '20000000-0000-4000-8000-000000000002', 'percentage', 15, true);

insert into public.promotions (name, category_id, discount_kind, discount_value, active) values
  ('Descuento de muestra', '10000000-0000-4000-8000-000000000001', 'fixed_amount', 150000, true);

insert into public.media_assets (id, object_name, kind, alt_text) values
  ('30000000-0000-4000-8000-000000000001', 'fixtures/cartuchera.jpg', 'image', 'Cartuchera sintética'),
  ('30000000-0000-4000-8000-000000000002', 'fixtures/neceser.jpg', 'image', 'Neceser sintético');

insert into public.product_media (product_id, media_id, position) values
  ('20000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001', 0),
  ('20000000-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000002', 0);

insert into public.banners (media_id, heading, published) values
  ('30000000-0000-4000-8000-000000000001', 'Colección de muestra', true),
  ('30000000-0000-4000-8000-000000000002', 'Próxima colección', false);

insert into public.store_settings (display_name) values ('Caspian de demostración');

commit;
