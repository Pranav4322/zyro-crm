create table organizations(id uuid primary key default gen_random_uuid(), name text not null, created_at timestamptz not null default now());
create table users(id uuid primary key default gen_random_uuid(), org_id uuid not null references organizations on delete cascade,
 name text not null, email text not null unique, password_hash text not null,
 role text not null check(role in('admin','manager','sales')), created_at timestamptz not null default now(), unique(org_id,id));
create table sessions(token_hash text primary key, user_id uuid not null references users on delete cascade, expires_at timestamptz not null);
create table leads(id uuid primary key default gen_random_uuid(), org_id uuid not null references organizations on delete cascade,
 owner_id uuid not null, name text not null, phone text, email text, company text, source text,
 stage text not null default 'New' check(stage in('New','Contacted','Qualified','Proposal','Won','Lost')),
 value_paise bigint not null default 0 check(value_paise>=0),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz,
 foreign key(org_id,owner_id) references users(org_id,id));
create index leads_org_idx on leads(org_id,created_at desc) where deleted_at is null;
