begin;
set local role anon;
do $$
begin
  if public.catalog_discount_cents(105, 'percentage', 10) <> 11
    or public.catalog_discount_cents(104, 'percentage', 10) <> 10
    or public.catalog_discount_cents(2147483647, 'percentage', 100) <> 2147483647 then
    raise exception 'Discount arithmetic or rounding failed';
  end if;
  if public.catalog_discount_cents(100, 'fixed_amount', 101) <> 100
    or public.catalog_discount_cents(0, 'fixed_amount', 50) <> 0
    or public.catalog_discount_cents(-100, 'fixed_amount', 50) <> 0
    or public.catalog_discount_cents(100, 'percentage', 101) <> 0
    or public.catalog_discount_cents(100, 'percentage', 0) <> 0
    or public.catalog_discount_cents(100, 'fixed_amount', -1) <> 0
    or public.catalog_discount_cents(100, 'invalid', 50) <> 0
    or public.catalog_discount_cents(null, 'fixed_amount', 50) <> 0 then
    raise exception 'Invalid or excessive discount produced an unexpected result';
  end if;
  if not exists (
    select 1 from public.catalog_variant_prices('20000000-0000-4000-8000-000000000001') as price
    join public.promotions as offer on offer.id = price.promotion_id
    where original_price_cents = 1250000 and price_cents = 1100000 and available
      and offer.category_id is not null
  ) then
    raise exception 'Overlapping discounts were stacked or the best offer was missed';
  end if;
  if exists (select 1 from public.catalog_variant_prices('20000000-0000-4000-8000-000000000002')) then
    raise exception 'A draft product produced a public quote';
  end if;
end;
$$;
reset role;
update public.promotions set discount_value = 50 where name = 'Diez por ciento en lienzo';
insert into public.product_categories (product_id, category_id)
values ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000002');
insert into public.promotions (name, category_id, discount_kind, discount_value, active)
values ('Oferta oculta', '10000000-0000-4000-8000-000000000002', 'percentage', 100, true);
insert into public.promotions (name, product_id, discount_kind, discount_value, active)
values ('Oferta inactiva', '20000000-0000-4000-8000-000000000001', 'percentage', 100, false);
set local role anon;
do $$
begin
  if not exists (
    select 1 from public.catalog_variant_prices('20000000-0000-4000-8000-000000000001') as price
    join public.promotions as offer on offer.id = price.promotion_id
    where original_price_cents = 1250000 and price_cents = 625000 and available
      and offer.product_id is not null
  ) then raise exception 'Product offer, draft category, or inactive exclusion failed'; end if;
end;
$$;
rollback;
