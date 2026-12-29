alter table public.store_settings
  add column home_categories_title text not null default 'En cada momento'
    check (char_length(btrim(home_categories_title)) between 1 and 80),
  add column home_featured_title text not null default 'Los destacados'
    check (char_length(btrim(home_featured_title)) between 1 and 80);
