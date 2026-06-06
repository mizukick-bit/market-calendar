-- Events table (from Trading Economics)
create table if not exists events (
  id          text primary key,
  date        date not null,
  time        text not null default '未定',
  country     text not null check (country in ('JP', 'US')),
  category    text not null check (category in ('economic', 'government', 'corporate', 'manual')),
  title       text not null,
  rank        integer not null check (rank in (1, 2, 3)),
  previous    text,
  forecast    text,
  actual      text,
  ai_comment  text,
  created_at  timestamptz default now()
);

create index if not exists events_date_idx on events(date);
create index if not exists events_country_idx on events(country);

-- AI comments cache
create table if not exists ai_comments (
  event_id    text primary key,
  comment     text not null,
  created_at  timestamptz default now()
);

-- Manual events (user-added)
create table if not exists manual_events (
  id          text primary key,
  date        date not null,
  time        text not null default '未定',
  country     text not null default 'JP',
  category    text not null default 'manual',
  title       text not null,
  rank        integer not null default 3,
  previous    text,
  forecast    text,
  actual      text,
  ai_comment  text,
  created_at  timestamptz default now()
);

create index if not exists manual_events_date_idx on manual_events(date);

-- Enable Row Level Security (open for now, lock down later with auth)
alter table events enable row level security;
alter table ai_comments enable row level security;
alter table manual_events enable row level security;

create policy "Allow all" on events for all using (true);
create policy "Allow all" on ai_comments for all using (true);
create policy "Allow all" on manual_events for all using (true);
