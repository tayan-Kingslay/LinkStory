-- Assertions run against a disposable PostgreSQL instance only.
-- A=...0001, B=...0002, C=...0003.

-- Existing mutual follows must be removed when A blocks B.
insert into public.follows (follower_id, following_id) values
('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000002'),
('00000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001');

insert into public.user_blocks (blocker_id, blocked_id)
values ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000002');

do $$
begin
  if exists (select 1 from public.follows
    where (follower_id = '00000000-0000-0000-0000-000000000001' and following_id = '00000000-0000-0000-0000-000000000002')
       or (follower_id = '00000000-0000-0000-0000-000000000002' and following_id = '00000000-0000-0000-0000-000000000001')) then
    raise exception 'FAIL: blocking did not remove follows in both directions';
  end if;
end $$;

-- B must not be able to like A's post, comment, or manga through SQL/RLS.
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000002', false);
do $$
begin
  begin
    insert into public.post_likes (user_id, post_id)
    values ('00000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001');
    raise exception 'FAIL: blocked post like was accepted';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.comment_likes (user_id, comment_id)
    values ('00000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000001');
    raise exception 'FAIL: blocked comment like was accepted';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.manga_likes (user_id, manga_id)
    values ('00000000-0000-0000-0000-000000000002', '30000000-0000-0000-0000-000000000001');
    raise exception 'FAIL: blocked manga like was accepted';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;

do $$
begin
  if exists (select 1 from public.post_likes where user_id = '00000000-0000-0000-0000-000000000002' and post_id = '10000000-0000-0000-0000-000000000001') then
    raise exception 'FAIL: blocked post like was stored';
  end if;
  if exists (select 1 from public.comment_likes where user_id = '00000000-0000-0000-0000-000000000002' and comment_id = '20000000-0000-0000-0000-000000000001') then
    raise exception 'FAIL: blocked comment like was stored';
  end if;
  if exists (select 1 from public.manga_likes where user_id = '00000000-0000-0000-0000-000000000002' and manga_id = '30000000-0000-0000-0000-000000000001') then
    raise exception 'FAIL: blocked manga like was stored';
  end if;
end $$;

-- C is not part of the block and must retain legitimate like access.
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000003', false);
insert into public.post_likes (user_id, post_id)
values ('00000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000001');
insert into public.comment_likes (user_id, comment_id)
values ('00000000-0000-0000-0000-000000000003', '20000000-0000-0000-0000-000000000001');
insert into public.manga_likes (user_id, manga_id)
values ('00000000-0000-0000-0000-000000000003', '30000000-0000-0000-0000-000000000001');
reset role;

do $$
begin
  if not exists (select 1 from public.post_likes where user_id = '00000000-0000-0000-0000-000000000003' and post_id = '10000000-0000-0000-0000-000000000001') then
    raise exception 'FAIL: legitimate post like was denied';
  end if;
  if not exists (select 1 from public.comment_likes where user_id = '00000000-0000-0000-0000-000000000003' and comment_id = '20000000-0000-0000-0000-000000000001') then
    raise exception 'FAIL: legitimate comment like was denied';
  end if;
  if not exists (select 1 from public.manga_likes where user_id = '00000000-0000-0000-0000-000000000003' and manga_id = '30000000-0000-0000-0000-000000000001') then
    raise exception 'FAIL: legitimate manga like was denied';
  end if;
end $$;

-- A must not see B's historical likes, even when the liked content belongs to C.
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000001', false);
do $$
declare visible_count integer;
begin
  select count(*) into visible_count from public.post_likes
  where user_id = '00000000-0000-0000-0000-000000000002';
  if visible_count <> 0 then raise exception 'FAIL: blocked historical post likes remain visible'; end if;

  select count(*) into visible_count from public.comment_likes
  where user_id = '00000000-0000-0000-0000-000000000002';
  if visible_count <> 0 then raise exception 'FAIL: blocked historical comment likes remain visible'; end if;

  select count(*) into visible_count from public.manga_likes
  where user_id = '00000000-0000-0000-0000-000000000002';
  if visible_count <> 0 then raise exception 'FAIL: blocked historical manga likes remain visible'; end if;
end $$;

-- A blocked pair cannot create a new follow; SQLSTATE 42501 is expected.
do $$
begin
  begin
    insert into public.follows (follower_id, following_id)
    values ('00000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001');
    raise exception 'FAIL: blocked follow was accepted';
  exception
    when insufficient_privilege then null;
  end;
end $$;
reset role;

-- Unblocking must not restore deleted follows.
delete from public.user_blocks
where blocker_id = '00000000-0000-0000-0000-000000000001'
  and blocked_id = '00000000-0000-0000-0000-000000000002';

do $$
begin
  if exists (select 1 from public.follows
    where (follower_id = '00000000-0000-0000-0000-000000000001' and following_id = '00000000-0000-0000-0000-000000000002')
       or (follower_id = '00000000-0000-0000-0000-000000000002' and following_id = '00000000-0000-0000-0000-000000000001')) then
    raise exception 'FAIL: follows were restored after unblock';
  end if;
end $$;

select 'AT3 phase 01 PostgreSQL security tests: PASS' as result;
