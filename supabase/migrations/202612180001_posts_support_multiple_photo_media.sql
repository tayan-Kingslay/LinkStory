alter table public.posts
  add column if not exists media_urls jsonb not null default '[]'::jsonb;

alter table public.posts
  add constraint posts_media_urls_is_array
  check (jsonb_typeof(media_urls) = 'array');
