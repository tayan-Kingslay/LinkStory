-- AT4: allow profile owners and public profile readers to access banner presentation fields.
-- The privacy migration revoked table-wide privileges and granted a limited column allowlist.
-- Banner fields were added to the UI later but were missing from that allowlist, so
-- updates/reads could fail or silently leave the rendered profile without its banner.

grant select (banner_url, banner_position)
  on table public.profiles
  to anon, authenticated;

grant update (banner_url, banner_position, updated_at)
  on table public.profiles
  to authenticated;
