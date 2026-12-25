-- Published products are made to order. Keep the availability column in the public RPC contract.
create or replace function public.catalog_variant_prices(target_product uuid)
returns table (
  variant_id uuid, original_price_cents integer, price_cents integer, available boolean, promotion_id uuid
)
language sql stable security invoker set search_path = '' as $$
  select variant.id, variant.price_cents, variant.price_cents - coalesce(best.savings, 0), true, best.id
  from public.variants as variant
  join public.products as product on product.id = variant.product_id and product.published
  left join lateral (
    select offer.id, value.savings
    from public.promotions as offer
    cross join lateral (
      select public.catalog_discount_cents(variant.price_cents, offer.discount_kind, offer.discount_value) as savings
    ) as value
    where offer.active and value.savings > 0 and (
      offer.product_id = product.id or exists (
        select 1 from public.product_categories as link
        join public.categories as category on category.id = link.category_id and category.published
        where link.product_id = product.id and link.category_id = offer.category_id
      )
    )
    order by value.savings desc, (offer.product_id is not null) desc, offer.id
    limit 1
  ) as best on true
  where product.id = target_product;
$$;
