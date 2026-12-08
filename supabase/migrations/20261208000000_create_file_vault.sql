-- Store only file details here; Supabase Storage keeps the file contents.
create table public.user_files (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  file_name text not null check (char_length(file_name) between 1 and 255),
  object_path text not null unique check (object_path like (user_id::text || '/%')),
  file_size bigint not null check (file_size between 0 and 26214400),
  content_type text not null default 'application/octet-stream',
  created_at timestamptz not null default now()
);

alter table public.user_files enable row level security;
revoke all on public.user_files from anon, authenticated;
grant select, insert, delete on public.user_files to authenticated;
grant update (file_name) on public.user_files to authenticated;

create policy "Users can read their own file records"
on public.user_files for select to authenticated
using ((select auth.uid()) = user_id);

create policy "Users can add their own file records"
on public.user_files for insert to authenticated
with check ((select auth.uid()) = user_id);

create policy "Users can rename their own file records"
on public.user_files for update to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy "Users can delete their own file records"
on public.user_files for delete to authenticated
using ((select auth.uid()) = user_id);

insert into storage.buckets (id, name, public, file_size_limit)
values ('user-files', 'user-files', false, 26214400)
on conflict (id) do update
set public = false, file_size_limit = 26214400;

create policy "Users can read their own stored files"
on storage.objects for select to authenticated
using (
  bucket_id = 'user-files'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

create policy "Users can upload their own stored files"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'user-files'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

create policy "Users can update their own stored files"
on storage.objects for update to authenticated
using (
  bucket_id = 'user-files'
  and (storage.foldername(name))[1] = (select auth.uid())::text
)
with check (
  bucket_id = 'user-files'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

create policy "Users can delete their own stored files"
on storage.objects for delete to authenticated
using (
  bucket_id = 'user-files'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);
