-- Disposable PostgreSQL fixture for AT3 phase 01.
-- This is deliberately isolated from every hosted LinkStory database.

create role anon nologin;
create role authenticated nologin;

create schema auth;
create schema private;

create or replace function auth.uid()
returns uuid
language sql
stable
as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;

create table public.user_blocks (
  blocker_id uuid not null,
  blocked_id uuid not null,
  primary key (blocker_id, blocked_id)
);

create table public.posts (
  id uuid primary key,
  author_id uuid not null
);

create table public.comments (
  id uuid primary key,
  author_id uuid not null,
  post_id uuid not null references public.posts(id)
);

create table public.mangas (
  id uuid primary key,
  creator_id uuid not null
);

create table public.post_likes (
  user_id uuid not null,
  post_id uuid not null references public.posts(id),
  primary key (user_id, post_id)
);

create table public.comment_likes (
  user_id uuid not null,
  comment_id uuid not null references public.comments(id),
  primary key (user_id, comment_id)
);

create table public.manga_likes (
  user_id uuid not null,
  manga_id uuid not null references public.mangas(id),
  primary key (user_id, manga_id)
);

create table public.follows (
  follower_id uuid not null,
  following_id uuid not null,
  primary key (follower_id, following_id)
);

create or replace function private.can_interact_with_user(target_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select auth.uid() is null
    or not exists (
      select 1
      from public.user_blocks b
      where (b.blocker_id = (select auth.uid()) and b.blocked_id = target_user_id)
         or (b.blocker_id = target_user_id and b.blocked_id = (select auth.uid()))
    )
$$;

alter table public.post_likes enable row level security;
alter table public.comment_likes enable row level security;
alter table public.manga_likes enable row level security;
alter table public.user_blocks enable row level security;
alter table public.follows enable row level security;

create policy likes_own_insert on public.post_likes
for insert to authenticated
with check ((select auth.uid()) = user_id);
create policy likes_public_read on public.post_likes
for select to anon, authenticated using (true);

create policy comment_likes_own_insert on public.comment_likes
for insert to authenticated
with check ((select auth.uid()) = user_id);
create policy comment_likes_public_read on public.comment_likes
for select to anon, authenticated using (true);

create policy manga_likes_own_insert on public.manga_likes
for insert to authenticated
with check ((select auth.uid()) = user_id);
create policy manga_likes_public_read on public.manga_likes
for select to anon, authenticated using (true);

create policy follows_owner_insert on public.follows
for insert to authenticated
with check ((select auth.uid()) = follower_id);

grant usage on schema public, auth, private to anon, authenticated;
grant execute on function auth.uid() to anon, authenticated;
grant execute on function private.can_interact_with_user(uuid) to anon, authenticated;
grant select on public.posts, public.comments, public.mangas to anon, authenticated;
grant select, insert, delete on public.post_likes, public.comment_likes, public.manga_likes to anon, authenticated;
grant select, insert, delete on public.follows, public.user_blocks to anon, authenticated;

-- Stable fictional identities: A=...0001, B=...0002, C=...0003.
insert into public.posts (id, author_id) values
('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001'),
('10000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000003');

insert into public.comments (id, author_id, post_id) values
('20000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001'),
('20000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000003');

insert into public.mangas (id, creator_id) values
('30000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001'),
('30000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000003');

-- Pre-existing likes from B on C's content are used to verify blocked-like visibility.
insert into public.post_likes (user_id, post_id) values
('00000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000003');
insert into public.comment_likes (user_id, comment_id) values
('00000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000003');
insert into public.manga_likes (user_id, manga_id) values
('00000000-0000-0000-0000-000000000002', '30000000-0000-0000-0000-000000000003');
