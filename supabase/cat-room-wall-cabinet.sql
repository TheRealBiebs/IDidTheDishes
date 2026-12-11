begin;
-- Optional cabinet settings preserve existing room layouts and function permissions.
create or replace function app_private.save_cat_room(p_household uuid,p_version integer,p_layout jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare r app_private.cat_rooms;it jsonb;style text;v_category text;seen text[]:='{}';occupied text[]:='{}';pos text;scheme text;cab jsonb;cx integer;cy integer;
begin
 select reward_scheme into scheme from public.households where id=p_household for no key update;
 perform app_private.ensure_cat_room(p_household,auth.uid());
 if scheme is distinct from 'cats' then raise exception 'Choose Cozy Cats before decorating.';end if;
 select * into r from app_private.cat_rooms where household_id=p_household and user_id=auth.uid() for update;
 if p_version is distinct from r.version then raise exception 'Your room changed in another tab. Reload it before saving.';end if;
 if p_layout is null or jsonb_typeof(p_layout)<>'object' or p_layout-array['wallpaper','floor','curtains','lighting','items','cabinet']<>'{}'::jsonb or jsonb_typeof(p_layout->'items') is distinct from 'array' then raise exception 'Choose a valid room layout.';end if;
 cab:=coalesce(p_layout->'cabinet','{"x":0,"y":0,"hidden":false}'::jsonb);
 if jsonb_typeof(cab) is distinct from 'object' or cab-array['x','y','hidden']<>'{}'::jsonb or jsonb_typeof(cab->'x') is distinct from 'number' or jsonb_typeof(cab->'y') is distinct from 'number' or coalesce(cab->>'x','')!~'^[0-6]$' or coalesce(cab->>'y','')!~'^[0-6]$' or jsonb_typeof(cab->'hidden') is distinct from 'boolean' then raise exception 'Choose a valid trophy case position.';end if;
 cx:=(cab->>'x')::integer;cy:=(cab->>'y')::integer;
 if not (cab->>'hidden')::boolean and cx<>0 and cy<>0 then raise exception 'Place the trophy case against either back wall (column 1 or row 1).';end if;
 if not (cab->>'hidden')::boolean then occupied:=array[cx||','||cy,(cx+1)||','||cy,cx||','||(cy+1)];end if;
 foreach v_category in array array['wallpaper','floor','curtains','lighting'] loop
  style:=p_layout->>v_category;
  if style is null or not exists(select 1 from app_private.cat_room_inventory i join app_private.cat_room_catalog c on c.id=i.item_id where i.household_id=p_household and i.user_id=auth.uid() and c.id=style and c.category=v_category) then raise exception 'Choose a room style you own.';end if;
 end loop;
 if jsonb_array_length(p_layout->'items')>30 then raise exception 'This room has space for 30 pieces of furniture.';end if;
 for it in select value from jsonb_array_elements(p_layout->'items') loop
  if jsonb_typeof(it)<>'object' or it-array['id','x','y','flip']<>'{}'::jsonb or coalesce(it->>'x','')!~'^[0-7]$' or coalesce(it->>'y','')!~'^[0-7]$' or jsonb_typeof(it->'x') is distinct from 'number' or jsonb_typeof(it->'y') is distinct from 'number' or jsonb_typeof(it->'flip') is distinct from 'boolean' then raise exception 'Choose an open floor tile.';end if;
  if not exists(select 1 from app_private.cat_room_inventory i join app_private.cat_room_catalog c on c.id=i.item_id where i.household_id=p_household and i.user_id=auth.uid() and c.id=it->>'id' and c.category in('furniture','trees','bowls','litter')) then raise exception 'Place only furniture you own.';end if;
  pos:=(it->>'x')||','||(it->>'y');
  if it->>'id'=any(seen) or pos=any(occupied) then raise exception 'Furniture cannot overlap another piece or the trophy cabinet.';end if;
  seen:=array_append(seen,it->>'id');occupied:=array_append(occupied,pos);
 end loop;
 update app_private.cat_rooms set layout=p_layout,version=version+1 where household_id=p_household and user_id=auth.uid();
 return app_private.cat_room(p_household,auth.uid());
end $$;
-- Bring existing freestanding cases to the nearest unobstructed wall spot.
-- If both walls are full, keep the trophies and hide only the room model.
with moving as (
 select r.household_id,r.user_id,r.layout,(r.layout->'cabinet'->>'x')::integer old_x,(r.layout->'cabinet'->>'y')::integer old_y
 from app_private.cat_rooms r where r.layout->'cabinet'->>'hidden'='false' and (r.layout->'cabinet'->>'x')::integer>0 and (r.layout->'cabinet'->>'y')::integer>0
), corrected as (
 select m.household_id,m.user_id,coalesce(spot.cabinet,'{"x":0,"y":0,"hidden":true}'::jsonb) cabinet
 from moving m left join lateral (
  select jsonb_build_object('x',x,'y',y,'hidden',false) cabinet from generate_series(0,6) x cross join generate_series(0,6) y
  where (x=0 or y=0) and not exists(select 1 from jsonb_array_elements(m.layout->'items') it where ((it->>'x')::integer=x and (it->>'y')::integer=y) or ((it->>'x')::integer=x+1 and (it->>'y')::integer=y) or ((it->>'x')::integer=x and (it->>'y')::integer=y+1))
  order by abs(x-m.old_x)+abs(y-m.old_y),x,y limit 1
 ) spot on true
)
update app_private.cat_rooms r set layout=jsonb_set(r.layout,'{cabinet}',c.cabinet),version=version+1 from corrected c where r.household_id=c.household_id and r.user_id=c.user_id;
notify pgrst,'reload schema';
commit;
