-- AT3 security phase 01: enforce block relationships on likes and clean follows.
-- Apply only after validating this migration against the reconciled local schema.

-- Post likes: owner can like only when the post author is interactable.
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

-- Comment likes: check both the comment author and the parent post author.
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

-- Manga likes: check the manga creator and the liker.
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

-- Delete both follow directions silently when a new block is created.
-- The existing follow notification trigger is AFTER INSERT only, so DELETE does not notify.
create or replace function private.remove_follows_on_block()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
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

-- Reconcile already-existing blocks once, without generating notifications.
delete from public.follows f
using public.user_blocks b
where (f.follower_id = b.blocker_id and f.following_id = b.blocked_id)
   or (f.follower_id = b.blocked_id and f.following_id = b.blocker_id);
