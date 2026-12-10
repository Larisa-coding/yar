-- Хэш кода входа по телефону. Сам код в таблицу не пишется.
-- anon и authenticated эту таблицу не читают и не пишут: только сервер.

create table public.phone_otps (
  id uuid primary key default gen_random_uuid(),
  phone text not null,
  code_hash text not null,
  code_salt text not null,
  expires_at timestamptz not null,
  attempts integer not null default 0,
  max_attempts integer not null default 5,
  consumed_at timestamptz,
  created_at timestamptz not null default now(),
  constraint phone_otps_phone_check check (phone ~ '^\+79[0-9]{9}$'),
  constraint phone_otps_attempts_check check (attempts >= 0)
);

create index phone_otps_phone_created_idx on public.phone_otps (phone, created_at desc);

alter table public.phone_otps enable row level security;
revoke all on public.phone_otps from anon, authenticated;

comment on table public.phone_otps is
  'Хэш одноразового кода. Код из SMS сюда не кладётся и из браузера не читается.';
