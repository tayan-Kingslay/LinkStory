-- Per-user, per-conversation personalization for LinkStory direct chats.
create table if not exists public.direct_chat_preferences (
  user_id uuid not null references auth.users(id) on delete cascade,
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  nickname text,
  background_path text,
  updated_at timestamptz not null default now(),
  primary key (user_id, conversation_id),
  constraint direct_chat_preferences_nickname_length
    check (nickname is null or char_length(btrim(nickname)) between 1 and 50),
  constraint direct_chat_preferences_background_owner_path
    check (
      background_path is null
      or background_path like user_id::text || '/' || conversation_id::text || '/%'
    )
);

alter table public.direct_chat_preferences enable row level security;
revoke all on table public.direct_chat_preferences from public, anon, authenticated;
grant select, insert, update, delete on table public.direct_chat_preferences to authenticated;

drop policy if exists direct_chat_preferences_select_own on public.direct_chat_preferences;
create policy direct_chat_preferences_select_own
  on public.direct_chat_preferences for select to authenticated
  using (
    user_id = (select auth.uid())
    and private.is_conversation_member(conversation_id)
  );

drop policy if exists direct_chat_preferences_insert_own on public.direct_chat_preferences;
create policy direct_chat_preferences_insert_own
  on public.direct_chat_preferences for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and private.is_conversation_member(conversation_id)
  );

drop policy if exists direct_chat_preferences_update_own on public.direct_chat_preferences;
create policy direct_chat_preferences_update_own
  on public.direct_chat_preferences for update to authenticated
  using (
    user_id = (select auth.uid())
    and private.is_conversation_member(conversation_id)
  )
  with check (
    user_id = (select auth.uid())
    and private.is_conversation_member(conversation_id)
  );

drop policy if exists direct_chat_preferences_delete_own on public.direct_chat_preferences;
create policy direct_chat_preferences_delete_own
  on public.direct_chat_preferences for delete to authenticated
  using (
    user_id = (select auth.uid())
    and private.is_conversation_member(conversation_id)
  );

-- Private storage: each account can access only its own folder for a conversation it belongs to.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'chat-backgrounds',
  'chat-backgrounds',
  false,
  8388608,
  array['image/jpeg','image/png','image/webp','image/gif']::text[]
)
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists chat_backgrounds_select_own on storage.objects;
create policy chat_backgrounds_select_own
  on storage.objects for select to authenticated
  using (
    bucket_id = 'chat-backgrounds'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and private.is_conversation_member(((storage.foldername(name))[2])::uuid)
  );

drop policy if exists chat_backgrounds_insert_own on storage.objects;
create policy chat_backgrounds_insert_own
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'chat-backgrounds'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and private.is_conversation_member(((storage.foldername(name))[2])::uuid)
  );

drop policy if exists chat_backgrounds_update_own on storage.objects;
create policy chat_backgrounds_update_own
  on storage.objects for update to authenticated
  using (
    bucket_id = 'chat-backgrounds'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and private.is_conversation_member(((storage.foldername(name))[2])::uuid)
  )
  with check (
    bucket_id = 'chat-backgrounds'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and private.is_conversation_member(((storage.foldername(name))[2])::uuid)
  );

drop policy if exists chat_backgrounds_delete_own on storage.objects;
create policy chat_backgrounds_delete_own
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'chat-backgrounds'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and private.is_conversation_member(((storage.foldername(name))[2])::uuid)
  );

create or replace function public.clear_direct_conversation_for_me(p_conversation_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Entre na sua conta.' using errcode = '42501';
  end if;

  if not exists (
    select 1
    from public.conversation_members cm
    where cm.conversation_id = p_conversation_id
      and cm.user_id = auth.uid()
  ) then
    raise exception 'Conversa não encontrada.' using errcode = '42501';
  end if;

  insert into public.message_user_deletions (message_id, user_id)
  select m.id, auth.uid()
  from public.messages m
  where m.conversation_id = p_conversation_id
  on conflict (message_id, user_id) do nothing;
end;
$$;

revoke all on function public.clear_direct_conversation_for_me(uuid) from public, anon;
grant execute on function public.clear_direct_conversation_for_me(uuid) to authenticated;
