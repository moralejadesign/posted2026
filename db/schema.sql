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
