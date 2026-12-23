create table if not exists quote_requests (
  id uuid primary key,
  reference text not null unique,
  status text not null default 'New',
  name text not null,
  phone text not null,
  email text not null,
  location text not null,
  vehicle text not null,
  vehicle_size text not null,
  package_id text not null,
  addons jsonb not null default '[]'::jsonb,
  preferred_date text,
  time_window text,
  notes text,
  estimate_cents integer not null,
  fleet_inquiry boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint quote_requests_status_check
    check (status in ('New', 'Contacted', 'Scheduled', 'Completed'))
);

create index if not exists quote_requests_created_at_idx
  on quote_requests (created_at desc);

create index if not exists quote_requests_status_idx
  on quote_requests (status);

create table if not exists quote_sessions (
  token_hash text primary key,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
