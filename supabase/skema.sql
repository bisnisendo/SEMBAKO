-- Kasir Sembako: tabel penyimpanan online di Supabase.
-- Jalankan sekali: Supabase → SQL Editor → New query → tempel semua isi file ini → Run.

-- Satu baris = satu catatan (barang, transaksi, karyawan, pengaturan, dst).
create table if not exists public.rekaman (
  user_id    uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  jenis      text        not null,
  id         text        not null,
  data       jsonb,
  dihapus    boolean     not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, jenis, id)
);

create index if not exists rekaman_user_waktu on public.rekaman (user_id, updated_at);

-- Waktu perubahan selalu diisi server, bukan jam perangkat.
create or replace function public.rekaman_isi_waktu()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists rekaman_waktu on public.rekaman;
create trigger rekaman_waktu
  before insert or update on public.rekaman
  for each row execute function public.rekaman_isi_waktu();

-- Keamanan: setiap akun hanya bisa melihat dan mengubah datanya sendiri.
alter table public.rekaman enable row level security;

drop policy if exists "data milik sendiri" on public.rekaman;
create policy "data milik sendiri"
  on public.rekaman
  for all
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
