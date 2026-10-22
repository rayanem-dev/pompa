-- Pompa – schéma Supabase. À exécuter dans l'éditeur SQL du projet.

create table public.stations (
  id uuid primary key,
  name text not null,
  city text not null default '',
  owner text not null default '',
  phone text not null default '',
  currency text not null default 'DA',
  status text not null default 'active' check (status in ('active','suspended')),
  expires_at date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  station_id uuid references public.stations(id) on delete cascade,
  role text not null check (role in ('superadmin','manager','attendant')),
  full_name text not null,
  email text not null,
  active boolean not null default true,
  updated_at timestamptz not null default now()
);

-- Helpers (security definer pour éviter la récursion RLS)
create function public.my_station() returns uuid language sql stable security definer set search_path = public as
$$ select station_id from profiles where id = auth.uid() and active $$;
create function public.my_role() returns text language sql stable security definer set search_path = public as
$$ select role from profiles where id = auth.uid() and active $$;
create function public.station_ok(sid uuid) returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from stations s where s.id = sid and s.status = 'active' and (s.expires_at is null or s.expires_at >= current_date)) $$;

-- Tables synchronisées : mêmes colonnes que l'app (snake_case) + server_at pour le curseur de synchro.
do $$
declare t text;
begin
  create table public.fuels (id uuid primary key, station_id uuid not null references stations(id) on delete cascade, name text not null, price numeric not null, color text not null default '#f97316');
  create table public.tanks (id uuid primary key, station_id uuid not null references stations(id) on delete cascade, name text not null, fuel_id uuid not null, capacity numeric not null, initial_volume numeric not null default 0, min_level numeric not null default 0);
  create table public.pumps (id uuid primary key, station_id uuid not null references stations(id) on delete cascade, name text not null);
  create table public.nozzles (id uuid primary key, station_id uuid not null references stations(id) on delete cascade, pump_id uuid not null, name text not null, fuel_id uuid not null, tank_id uuid not null, last_index numeric not null default 0);
  create table public.deliveries (id uuid primary key, station_id uuid not null references stations(id) on delete cascade, tank_id uuid not null, date date not null, supplier text not null, bl_number text not null, volume_invoiced numeric not null, volume_received numeric not null, unit_cost numeric not null default 0);
  create table public.dips (id uuid primary key, station_id uuid not null references stations(id) on delete cascade, tank_id uuid not null, date date not null, volume_measured numeric not null, volume_theoretical numeric not null, note text not null default '');
  create table public.shifts (id uuid primary key, station_id uuid not null references stations(id) on delete cascade, attendant_id uuid not null, attendant_name text not null, opened_at timestamptz not null, closed_at timestamptz, status text not null, cash numeric not null default 0, card numeric not null default 0, coupons numeric not null default 0, note text not null default '');
  create table public.readings (id uuid primary key, station_id uuid not null references stations(id) on delete cascade, shift_id uuid not null, nozzle_id uuid not null, nozzle_name text not null, fuel_id uuid not null, tank_id uuid not null, price numeric not null, index_start numeric not null, index_end numeric);
  create table public.products (id uuid primary key, station_id uuid not null references stations(id) on delete cascade, name text not null, category text not null, unit text not null, qty numeric not null default 0, min_qty numeric not null default 0, buy_price numeric not null default 0, sell_price numeric not null default 0);
  create table public.stock_moves (id uuid primary key, station_id uuid not null references stations(id) on delete cascade, product_id uuid not null, type text not null, qty numeric not null, unit_price numeric not null default 0, date date not null, note text not null default '');

  foreach t in array array['fuels','tanks','pumps','nozzles','deliveries','dips','shifts','readings','products','stock_moves'] loop
    execute format('alter table public.%I add column updated_at timestamptz not null default now()', t);
    execute format('alter table public.%I add column deleted boolean not null default false', t);
    execute format('alter table public.%I add column server_at timestamptz not null default now()', t);
    execute format('create index on public.%I (station_id, server_at)', t);
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

create function public.touch_server_at() returns trigger language plpgsql as
$$ begin new.server_at = clock_timestamp(); return new; end $$;

do $$
declare t text;
begin
  foreach t in array array['fuels','tanks','pumps','nozzles','deliveries','dips','shifts','readings','products','stock_moves'] loop
    execute format('create trigger touch before insert or update on public.%I for each row execute function public.touch_server_at()', t);
    -- lecture : tous les membres actifs d'une station active
    execute format('create policy "read" on public.%I for select using (station_id = my_station() and station_ok(station_id))', t);
  end loop;
  -- configuration : écriture réservée au gérant
  foreach t in array array['fuels','tanks','pumps','nozzles','products'] loop
    execute format('create policy "write_manager" on public.%I for all using (station_id = my_station() and my_role() = ''manager'' and station_ok(station_id)) with check (station_id = my_station() and my_role() = ''manager'' and station_ok(station_id))', t);
  end loop;
  -- opérations : tout membre de la station
  foreach t in array array['deliveries','dips','shifts','readings','stock_moves'] loop
    execute format('create policy "write_member" on public.%I for all using (station_id = my_station() and station_ok(station_id)) with check (station_id = my_station() and station_ok(station_id))', t);
  end loop;
end $$;

-- Pompiste : doit pouvoir mettre à jour le stock (vente comptoir) et l'index des pistolets
create policy "attendant_stock" on public.products for update using (station_id = my_station() and station_ok(station_id)) with check (station_id = my_station() and station_ok(station_id));
create policy "attendant_nozzle" on public.nozzles for update using (station_id = my_station() and station_ok(station_id)) with check (station_id = my_station() and station_ok(station_id));

alter table public.stations enable row level security;
alter table public.profiles enable row level security;

create policy "station_read" on public.stations for select using (id = my_station() or my_role() = 'superadmin');
create policy "station_super_write" on public.stations for all using (my_role() = 'superadmin') with check (my_role() = 'superadmin');
create policy "profile_self" on public.profiles for select using (id = auth.uid());
create policy "profile_team" on public.profiles for select using (station_id = my_station() or my_role() = 'superadmin');
create policy "profile_manager_update" on public.profiles for update using (station_id = my_station() and my_role() = 'manager' and role = 'attendant') with check (station_id = my_station() and role = 'attendant');
create policy "profile_super_update" on public.profiles for update using (my_role() = 'superadmin');

-- Création du premier super admin (après avoir créé l'utilisateur dans Authentication > Users) :
--   insert into profiles (id, role, full_name, email) values ('<uuid-auth>', 'superadmin', 'Super Admin', 'vous@exemple.com');
