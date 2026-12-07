-- AT3 security phase 01: enforce block relationships on likes and clean follows.
-- Apply only after validating this migration against the reconciled local schema.

drop policy if exists likes_own_insert on public.post_likes;
create policy likes_own_insert on public.post_likes
for insert to authenticated
with check (
  (select auth.uid()) = user_id
  and exists (
    select 1 from public.posts p
    where p.id = post_likes.post_id
      and private.can_interact_with_user(p.author_id)
  )
);

drop policy if exists likes_public_read on public.post_likes;
create policy likes_public_read on public.post_likes
for select to anon, authenticated
using (
  private.can_interact_with_user(user_id)
  and exists (
    select 1 from public.posts p
    where p.id = post_likes.post_id
      and private.can_interact_with_user(p.author_id)
  )
);

drop policy if exists comment_likes_own_insert on public.comment_likes;
create policy comment_likes_own_insert on public.comment_likes
for insert to authenticated
with check (
  (select auth.uid()) = user_id
  and exists (
    select 1
    from public.comments c
    join public.posts p on p.id = c.post_id
    where c.id = comment_likes.comment_id
      and private.can_interact_with_user(c.author_id)
      and private.can_interact_with_user(p.author_id)
  )
);

drop policy if exists comment_likes_public_read on public.comment_likes;
create policy comment_likes_public_read on public.comment_likes
for select to anon, authenticated
using (
  private.can_interact_with_user(user_id)
  and exists (
    select 1
    from public.comments c
    join public.posts p on p.id = c.post_id
    where c.id = comment_likes.comment_id
      and private.can_interact_with_user(c.author_id)
      and private.can_interact_with_user(p.author_id)
  )
);

drop policy if exists manga_likes_own_insert on public.manga_likes;
create policy manga_likes_own_insert on public.manga_likes
for insert to authenticated
with check (
  (select auth.uid()) = user_id
  and exists (
    select 1 from public.mangas m
    where m.id = manga_likes.manga_id
      and private.can_interact_with_user(m.creator_id)
  )
);

drop policy if exists manga_likes_public_read on public.manga_likes;
create policy manga_likes_public_read on public.manga_likes
for select to anon, authenticated
using (
  private.can_interact_with_user(user_id)
  and exists (
    select 1 from public.mangas m
    where m.id = manga_likes.manga_id
      and private.can_interact_with_user(m.creator_id)
  )
);

create or replace function private.remove_follows_on_block()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(
      least(new.blocker_id, new.blocked_id)::text || ':' ||
      greatest(new.blocker_id, new.blocked_id)::text,
      0
    )
  );
  delete from public.follows f
  where (f.follower_id = new.blocker_id and f.following_id = new.blocked_id)
     or (f.follower_id = new.blocked_id and f.following_id = new.blocker_id);
  return new;
end;
$function$;

revoke all on function private.remove_follows_on_block() from public, anon, authenticated;

drop trigger if exists user_blocks_remove_mutual_follows on public.user_blocks;
create trigger user_blocks_remove_mutual_follows
after insert on public.user_blocks
for each row execute function private.remove_follows_on_block();

create or replace function private.prevent_follow_when_blocked()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(
      least(new.follower_id, new.following_id)::text || ':' ||
      greatest(new.follower_id, new.following_id)::text,
      0
    )
  );
  if exists (
    select 1 from public.user_blocks b
    where (b.blocker_id = new.follower_id and b.blocked_id = new.following_id)
       or (b.blocker_id = new.following_id and b.blocked_id = new.follower_id)
  ) then
    raise exception 'Não é possível seguir uma conta bloqueada.' using errcode = '42501';
  end if;
  return new;
end;
$function$;

revoke all on function private.prevent_follow_when_blocked() from public, anon, authenticated;

drop trigger if exists follows_prevent_blocked_pair on public.follows;
create trigger follows_prevent_blocked_pair
before insert on public.follows
for each row execute function private.prevent_follow_when_blocked();

delete from public.follows f
using public.user_blocks b
where (f.follower_id = b.blocker_id and f.following_id = b.blocked_id)
   or (f.follower_id = b.blocked_id and f.following_id = b.blocker_id);
