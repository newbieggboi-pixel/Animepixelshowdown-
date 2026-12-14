-- =========================================================
-- Supabase SQL Editor: ตาราง player_saves + Row Level Security
-- =========================================================

-- 1. สร้างตารางเก็บข้อมูลเซฟผู้เล่น
create table if not exists public.player_saves (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text,
  wave integer not null default 1 check (wave >= 1),
  gold bigint not null default 0 check (gold >= 0),
  gems integer not null default 0 check (gems >= 0),
  heroes jsonb not null default '[]'::jsonb,
  inventory jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

-- 2. Trigger อัปเดต updated_at อัตโนมัติทุกครั้งที่มีการแก้ไข
create or replace function public.handle_player_saves_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_player_saves_updated_at on public.player_saves;
create trigger trg_player_saves_updated_at
before update on public.player_saves
for each row
execute function public.handle_player_saves_updated_at();

-- 3. เปิดใช้งาน Row Level Security (RLS)
alter table public.player_saves enable row level security;

-- 4. ลบ Policy เดิม (หากรันซ้ำ) และสร้าง Policy ให้เข้าถึงได้เฉพาะเจ้าของบัญชี
drop policy if exists "Users can read own save" on public.player_saves;
create policy "Users can read own save"
  on public.player_saves
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own save" on public.player_saves;
create policy "Users can insert own save"
  on public.player_saves
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own save"
  on public.player_saves;
create policy "Users can update own save"
  on public.player_saves
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
