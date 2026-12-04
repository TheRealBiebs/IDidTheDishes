-- Applied directly with execute_sql; this is the reproducible source, not a CLI migration.
begin;
create table app_private.cat_room_catalog(
 id text primary key,name text not null,category text not null check(category in('wallpaper','floor','curtains','lighting','furniture','trees','bowls','litter')),
 price integer not null check(price between 0 and 10000),color text not null check(color ~ '^#[0-9a-fA-F]{6}$')
);
-- Catalog seed is generated from src/rewards/cats/room/catalog.js below.
insert into app_private.cat_room_catalog(id,name,category,price,color) values
('wall-drywall','Unfinished drywall','wallpaper','0','#c8c7bf'),
('wall-cream','Warm cream','wallpaper','20','#f4e9d7'),
('wall-meadow','Meadow wallpaper','wallpaper','35','#b9ccb5'),
('wall-rose','Rosebud wallpaper','wallpaper','45','#eac2c8'),
('wall-night','Midnight garden','wallpaper','75','#53677c'),
('floor-concrete','Cracked concrete','floor','0','#9b9e98'),
('floor-oak','Honey oak','floor','25','#cda578'),
('floor-checker','Peach checkerboard','floor','35','#edbaaa'),
('floor-terrazzo','Confetti terrazzo','floor','50','#dbd8c5'),
('floor-lavender','Lavender parquet','floor','65','#c4b2cf'),
('curtain-none','Bare alley window','curtains','0','#b8bab3'),
('curtain-linen','Linen & garden window','curtains','15','#eee1c5'),
('curtain-sage','Sage velvet curtains','curtains','30','#7fa58d'),
('curtain-rose','Rose gingham curtains','curtains','35','#cf929d'),
('curtain-stars','Starry curtains','curtains','60','#6c709e'),
('light-bare','Bare light bulb','lighting','0','#c7bd9c'),
('light-warm','Warm pendant','lighting','15','#e2b676'),
('light-moon','Moon pendant','lighting','45','#e5dbab'),
('light-firefly','Firefly garland','lighting','65','#f2dc94'),
('bowl-cream','Ceramic food bowl','bowls','0','#e3a69b'),
('bowl-duo','Mint dinner set','bowls','20','#81b6aa'),
('bowl-fountain','Water fountain','bowls','50','#91b4ce'),
('litter-sand','Sand litter tray','litter','0','#c5ad93'),
('litter-cottage','Cottage litter box','litter','40','#b9bf9d'),
('litter-rose','Rose litter pod','litter','55','#d5a0b0'),
('box-cardboard','Cardboard box','trees','0','#b29268'),
('tree-oak','Little scratching tree','trees','40','#b3a180'),
('tree-cloud','Cloud climbing tree','trees','65','#c4b2d9'),
('tree-forest','Forest cat tower','trees','90','#80a991'),
('bed-peach','Peach cat bed','furniture','0','#deb1a1'),
('sofa-sage','Sage reading sofa','furniture','60','#91af9c'),
('rug-sun','Sunflower rug','furniture','25','#e7be69'),
('shelf-books','Little library','furniture','50','#ac825f'),
('plant-monstera','Leafy corner plant','furniture','25','#6f9b78'),
('cushion-lilac','Lilac floor cushion','furniture','15','#b7a0c7'),
('toy-fish','Fish & yarn basket','furniture','20','#a9bdc8');
create table app_private.cat_rooms(
 household_id uuid not null,user_id uuid not null,version integer not null default 1,
 layout jsonb not null default '{"wallpaper":"wall-drywall","floor":"floor-concrete","curtains":"curtain-none","lighting":"light-bare","items":[{"id":"box-cardboard","x":1,"y":3,"flip":false},{"id":"bowl-cream","x":5,"y":1,"flip":false},{"id":"litter-sand","x":1,"y":6,"flip":false},{"id":"bed-peach","x":6,"y":5,"flip":false}]}',
 primary key(household_id,user_id),foreign key(household_id,user_id) references public.household_members on delete cascade
);
create table app_private.cat_room_inventory(
 household_id uuid not null,user_id uuid not null,item_id text not null references app_private.cat_room_catalog,
 paid integer not null check(paid>=0),purchased_at timestamptz not null default now(),
 primary key(household_id,user_id,item_id),foreign key(household_id,user_id) references app_private.cat_rooms on delete cascade
);
create index cat_room_inventory_item on app_private.cat_room_inventory(item_id);
alter table app_private.cat_room_catalog enable row level security;
alter table app_private.cat_rooms enable row level security;
alter table app_private.cat_room_inventory enable row level security;
create policy cat_room_catalog_private on app_private.cat_room_catalog to anon,authenticated using(false) with check(false);
create policy cat_rooms_private on app_private.cat_rooms to anon,authenticated using(false) with check(false);
create policy cat_room_inventory_private on app_private.cat_room_inventory to anon,authenticated using(false) with check(false);
revoke all on app_private.cat_room_catalog,app_private.cat_rooms,app_private.cat_room_inventory from public,anon,authenticated;

create function app_private.ensure_cat_room(p_household uuid,p_user uuid) returns void
language plpgsql security definer set search_path='' as $$begin
 if auth.uid() is null or not app_private.is_member(p_household) or not exists(select 1 from public.household_members where household_id=p_household and user_id=p_user) then raise exception 'Room not available in your household.';end if;
 insert into app_private.cat_rooms(household_id,user_id) values(p_household,p_user) on conflict do nothing;
 insert into app_private.cat_room_inventory(household_id,user_id,item_id,paid) select p_household,p_user,id,0 from app_private.cat_room_catalog where price=0 on conflict do nothing;
end $$;

create function app_private.cat_room(p_household uuid,p_user uuid default null) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=coalesce(p_user,auth.uid());r app_private.cat_rooms;earned bigint;spent bigint;cats jsonb;companion jsonb;awards jsonb;team uuid;owner_name text;h public.households;
begin
 select * into h from public.households where id=p_household for no key update;
 perform app_private.ensure_cat_room(p_household,u);
 if h.reward_scheme='cats' then
  select c into companion from jsonb_array_elements(app_private.cat_dashboard(p_household)->'cats') c where c->>'user_id'=u::text;
 end if;
 select * into r from app_private.cat_rooms where household_id=p_household and user_id=u;
 select display_name,case when h.teams_enabled then team_id else null end into owner_name,team from public.household_members where household_id=p_household and user_id=u;
 select coalesce(jsonb_agg(a.item order by a.item->>'week_start',a.item->>'id'),'[]') into cats from app_private.trophy_items(p_household) a where a.entity_id=u and a.item->>'mode'='cats';
 select coalesce(jsonb_agg(a.item order by a.item->>'week_start',a.item->>'id'),'[]') into awards from app_private.case_trophy_items(p_household) a where a.entity_id=coalesce(team,u) and a.item->>'mode'<>'cats';
 select coalesce(sum(points),0) into earned from public.chore_completions where household_id=p_household and user_id=u;
 select coalesce(sum(paid),0) into spent from app_private.cat_room_inventory where household_id=p_household and user_id=u;
 return jsonb_build_object('user_id',u,'name',owner_name,'can_edit',u=auth.uid(),'version',r.version,'layout',r.layout,'timezone',h.timezone,
 'balance',case when u=auth.uid() then greatest(0,earned-spent) else null end,'earned',case when u=auth.uid() then earned else null end,'spent',case when u=auth.uid() then spent else null end,
 'inventory',(select coalesce(jsonb_agg(item_id order by item_id),'[]') from app_private.cat_room_inventory where household_id=p_household and user_id=u),
 'catalog',(select jsonb_agg(to_jsonb(c) order by category,price,id) from app_private.cat_room_catalog c),'cats',cats,'companion',companion,'trophies',awards,
 'members',(select jsonb_agg(jsonb_build_object('user_id',user_id,'name',display_name) order by joined_at,user_id) from public.household_members where household_id=p_household));
end $$;

create function app_private.buy_cat_room_item(p_household uuid,p_item text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare c app_private.cat_room_catalog;earned bigint;spent bigint;scheme text;
begin
 select reward_scheme into scheme from public.households where id=p_household for no key update;
 perform app_private.ensure_cat_room(p_household,auth.uid());
 if scheme is distinct from 'cats' then raise exception 'Choose Cozy Cats before decorating.';end if;
 select * into c from app_private.cat_room_catalog where id=p_item;
 if not found then raise exception 'Room item not found.';end if;
 -- A retry never charges twice, even after an interrupted network response.
 if exists(select 1 from app_private.cat_room_inventory where household_id=p_household and user_id=auth.uid() and item_id=p_item) then return app_private.cat_room(p_household,auth.uid());end if;
 select coalesce(sum(points),0) into earned from public.chore_completions where household_id=p_household and user_id=auth.uid();
 select coalesce(sum(paid),0) into spent from app_private.cat_room_inventory where household_id=p_household and user_id=auth.uid();
 if earned-spent<c.price then raise exception 'Do more chores to earn enough room points.';end if;
 insert into app_private.cat_room_inventory(household_id,user_id,item_id,paid) values(p_household,auth.uid(),p_item,c.price);
 update app_private.cat_rooms set version=version+1 where household_id=p_household and user_id=auth.uid();
 return app_private.cat_room(p_household,auth.uid());
end $$;

create function app_private.save_cat_room(p_household uuid,p_version integer,p_layout jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare r app_private.cat_rooms;it jsonb;style text;v_category text;seen text[]:='{}';occupied text[]:='{}';pos text;scheme text;
begin
 select reward_scheme into scheme from public.households where id=p_household for no key update;
 perform app_private.ensure_cat_room(p_household,auth.uid());
 if scheme is distinct from 'cats' then raise exception 'Choose Cozy Cats before decorating.';end if;
 select * into r from app_private.cat_rooms where household_id=p_household and user_id=auth.uid() for update;
 if p_version is distinct from r.version then raise exception 'Your room changed in another tab. Reload it before saving.';end if;
 if p_layout is null or jsonb_typeof(p_layout)<>'object' or p_layout-array['wallpaper','floor','curtains','lighting','items']<>'{}'::jsonb or jsonb_typeof(p_layout->'items') is distinct from 'array' then raise exception 'Choose a valid room layout.';end if;
 foreach v_category in array array['wallpaper','floor','curtains','lighting'] loop
  style:=p_layout->>v_category;
  if style is null or not exists(select 1 from app_private.cat_room_inventory i join app_private.cat_room_catalog c on c.id=i.item_id where i.household_id=p_household and i.user_id=auth.uid() and c.id=style and c.category=v_category) then raise exception 'Choose a room style you own.';end if;
 end loop;
 if jsonb_array_length(p_layout->'items')>30 then raise exception 'This room has space for 30 pieces of furniture.';end if;
 for it in select value from jsonb_array_elements(p_layout->'items') loop
  if jsonb_typeof(it)<>'object' or it-array['id','x','y','flip']<>'{}'::jsonb or coalesce(it->>'x','')!~'^[0-7]$' or coalesce(it->>'y','')!~'^[0-7]$' or jsonb_typeof(it->'x') is distinct from 'number' or jsonb_typeof(it->'y') is distinct from 'number' or jsonb_typeof(it->'flip') is distinct from 'boolean' then raise exception 'Choose an open floor tile.';end if;
  if not exists(select 1 from app_private.cat_room_inventory i join app_private.cat_room_catalog c on c.id=i.item_id where i.household_id=p_household and i.user_id=auth.uid() and c.id=it->>'id' and c.category in('furniture','trees','bowls','litter')) then raise exception 'Place only furniture you own.';end if;
  pos:=(it->>'x')||','||(it->>'y');
  if (it->>'x')::integer+(it->>'y')::integer<=1 or it->>'id'=any(seen) or pos=any(occupied) then raise exception 'Furniture cannot overlap another piece or the trophy cabinet.';end if;
  seen:=array_append(seen,it->>'id');occupied:=array_append(occupied,pos);
 end loop;
 update app_private.cat_rooms set layout=p_layout,version=version+1 where household_id=p_household and user_id=auth.uid();
 return app_private.cat_room(p_household,auth.uid());
end $$;
create function public.cat_room(p_household uuid,p_user uuid default null) returns jsonb language sql security invoker set search_path='' as $$select app_private.cat_room(p_household,p_user)$$;
create function public.buy_cat_room_item(p_household uuid,p_item text) returns jsonb language sql security invoker set search_path='' as $$select app_private.buy_cat_room_item(p_household,p_item)$$;
create function public.save_cat_room(p_household uuid,p_version integer,p_layout jsonb) returns jsonb language sql security invoker set search_path='' as $$select app_private.save_cat_room(p_household,p_version,p_layout)$$;
revoke all on function app_private.ensure_cat_room(uuid,uuid),app_private.cat_room(uuid,uuid),app_private.buy_cat_room_item(uuid,text),app_private.save_cat_room(uuid,integer,jsonb),public.cat_room(uuid,uuid),public.buy_cat_room_item(uuid,text),public.save_cat_room(uuid,integer,jsonb) from public,anon,authenticated;
grant execute on function app_private.cat_room(uuid,uuid),app_private.buy_cat_room_item(uuid,text),app_private.save_cat_room(uuid,integer,jsonb),public.cat_room(uuid,uuid),public.buy_cat_room_item(uuid,text),public.save_cat_room(uuid,integer,jsonb) to authenticated;
notify pgrst,'reload schema';
commit;

