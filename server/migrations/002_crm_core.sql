create table companies(id uuid primary key default gen_random_uuid(), org_id uuid not null references organizations on delete cascade, owner_id uuid not null,
 name text not null, website text, industry text, phone text, city text,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz,
 unique(org_id,id), foreign key(org_id,owner_id) references users(org_id,id));
create table contacts(id uuid primary key default gen_random_uuid(), org_id uuid not null references organizations on delete cascade, owner_id uuid not null,
 name text not null, email text, phone text, title text, company_id uuid,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz,
 unique(org_id,id), foreign key(org_id,owner_id) references users(org_id,id), foreign key(org_id,company_id) references companies(org_id,id));
create table deals(id uuid primary key default gen_random_uuid(), org_id uuid not null references organizations on delete cascade, owner_id uuid not null,
 title text not null, contact_id uuid, company_id uuid,
 stage text not null default 'Prospect' check(stage in('Prospect','Qualified','Proposal','Negotiation','Won','Lost')),
 value_paise bigint not null default 0 check(value_paise>=0), expected_close date,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz,
 unique(org_id,id), foreign key(org_id,owner_id) references users(org_id,id),
 foreign key(org_id,contact_id) references contacts(org_id,id), foreign key(org_id,company_id) references companies(org_id,id));
create table tasks(id uuid primary key default gen_random_uuid(), org_id uuid not null references organizations on delete cascade, owner_id uuid not null,
 title text not null, due_date date, done boolean not null default false, deal_id uuid,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz,
 unique(org_id,id), foreign key(org_id,owner_id) references users(org_id,id), foreign key(org_id,deal_id) references deals(org_id,id));
create table activities(id uuid primary key default gen_random_uuid(), org_id uuid not null references organizations on delete cascade, user_id uuid not null,
 entity text not null check(entity in('deals','contacts','companies')), entity_id uuid not null,
 kind text not null check(kind in('note','stage')), body text not null, created_at timestamptz not null default now(),
 foreign key(org_id,user_id) references users(org_id,id));
create index activities_idx on activities(org_id,entity,entity_id,created_at desc);
create index deals_org_idx on deals(org_id,created_at desc) where deleted_at is null;
create index tasks_org_idx on tasks(org_id,due_date) where deleted_at is null;
