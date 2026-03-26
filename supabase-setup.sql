-- Ejecuta esto en Supabase > SQL Editor

create table donations (
  id uuid default gen_random_uuid() primary key,
  beneficiary text not null,
  amount numeric not null,
  category text not null,
  date date not null,
  notes text,
  status text not null default 'pending',
  created_at timestamptz default now()
);

create table goals (
  id uuid default gen_random_uuid() primary key,
  label text not null,
  target numeric not null,
  color text not null default '#c8a96e',
  created_at timestamptz default now()
);

-- Permitir lectura y escritura pública (ajusta después si necesitas login)
alter table donations enable row level security;
alter table goals enable row level security;

create policy "allow all donations" on donations for all using (true) with check (true);
create policy "allow all goals" on goals for all using (true) with check (true);
