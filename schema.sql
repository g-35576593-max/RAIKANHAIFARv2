-- Jalankan dalam Supabase SQL Editor.
-- Gantikan OWNER_USER_UUID dengan UUID pengguna pemilik daripada Authentication > Users.
create table if not exists public.gallery_photos (
  id uuid primary key default gen_random_uuid(),
  image_url text not null,
  public_id text not null unique,
  uploaded_by uuid not null references auth.users(id),
  is_published boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.gallery_photos enable row level security;

drop policy if exists "Public can view published photos" on public.gallery_photos;
create policy "Public can view published photos"
on public.gallery_photos for select
to anon, authenticated
using (is_published = true);

drop policy if exists "Owner can insert photos" on public.gallery_photos;
create policy "Owner can insert photos"
on public.gallery_photos for insert
to authenticated
with check (
  auth.uid() = 'OWNER_USER_UUID'::uuid
  and uploaded_by = auth.uid()
);

drop policy if exists "Owner can delete photos" on public.gallery_photos;
create policy "Owner can delete photos"
on public.gallery_photos for delete
to authenticated
using (auth.uid() = 'OWNER_USER_UUID'::uuid);

-- Tiada polisi UPDATE: tetamu dan pemilik tidak boleh mengubah rekod melalui API biasa.
