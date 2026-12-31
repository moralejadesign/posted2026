create table if not exists stories (
  id text primary key check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(id) between 8 and 48),
  locale text not null check (locale in ('en', 'es', 'pt')),
  year smallint not null check (year between 2003 and 2100),
  data jsonb not null check (jsonb_typeof(data) = 'object' and pg_column_size(data) <= 65536),
  photo bytea check (octet_length(photo) <= 200000),
  secret_hash text not null check (length(secret_hash) = 64),
  client_hash text not null check (length(client_hash) = 64),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists stories_client_created on stories (client_hash, created_at);

create table if not exists figures (
  id uuid primary key default gen_random_uuid(),
  day date not null default current_date,
  year smallint not null check (year between 2003 and 2100),
  impressions bigint not null check (impressions > 0),
  followers bigint not null check (followers >= 0),
  gained bigint not null check (gained >= 0),
  weekday smallint not null check (weekday between 0 and 6),
  places jsonb not null check (jsonb_typeof(places) = 'array' and pg_column_size(places) <= 8192),
  roles jsonb not null check (jsonb_typeof(roles) = 'array' and pg_column_size(roles) <= 8192)
);

create table if not exists figures_limit (
  client_hash text primary key check (length(client_hash) = 64),
  day date not null default current_date,
  uses smallint not null default 1
);
