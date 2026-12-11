begin;
insert into auth.users(id,email,raw_user_meta_data) values
 ('fc100000-0000-4000-8000-000000000001','room-admin@example.invalid','{}'),
 ('fc100000-0000-4000-8000-000000000002','room-member@example.invalid','{}'),
 ('fc100000-0000-4000-8000-000000000003','room-outsider@example.invalid','{}');
select set_config('request.jwt.claims','{"sub":"fc100000-0000-4000-8000-000000000001","role":"authenticated"}',true);
create temp table room_qa(h uuid,h2 uuid,tag uuid,completion uuid);
grant all on room_qa to authenticated;
insert into room_qa(h) select public.create_household_with_chores('Rollback room','Admin','UTC','cats','{}');
insert into public.household_members(household_id,user_id,display_name,role) select h,'fc100000-0000-4000-8000-000000000002','Member','member' from room_qa;
select set_config('request.jwt.claims','{"sub":"fc100000-0000-4000-8000-000000000003","role":"authenticated"}',true);
update room_qa set h2=public.create_household_with_chores('Rollback outsider','Outsider','UTC','cats','{}');
select set_config('request.jwt.claims','{"sub":"fc100000-0000-4000-8000-000000000001","role":"authenticated"}',true);
set local role authenticated;
update room_qa set tag=public.save_tag_with_cooldown(h,null,'Room points','',100,10,'{}',true,0);
update room_qa set completion=(public.complete_chore_by_id(tag,gen_random_uuid())->>'id')::uuid;

do $$declare r jsonb;l jsonb;bad jsonb;v integer;begin
 r:=public.cat_room((select h from room_qa));
 r:=public.save_cat_room((select h from room_qa),(r->>'version')::integer,r->'layout');
 l:=jsonb_set(r->'layout','{cabinet}','{"x":0,"y":4,"hidden":false}');
 r:=public.save_cat_room((select h from room_qa),(r->>'version')::integer,l);
 if r->'layout'->'cabinet'<>l->'cabinet' then raise exception 'Position did not persist';end if;
 l:=jsonb_set(r->'layout','{items}',(select jsonb_agg(case when item->>'id'='bed-peach' then jsonb_set(jsonb_set(item,'{x}','0'),'{y}','0') else item end) from jsonb_array_elements(r->'layout'->'items') item));
 r:=public.save_cat_room((select h from room_qa),(r->>'version')::integer,l);
 bad:=jsonb_set(r->'layout','{cabinet}','{"x":0,"y":0,"hidden":false}');
 begin perform public.save_cat_room((select h from room_qa),(r->>'version')::integer,bad);raise exception 'Expected overlap rejection';exception when others then if sqlerrm='Expected overlap rejection' then raise;end if;end;
 l:=jsonb_set(r->'layout','{cabinet,hidden}','true');
 r:=public.save_cat_room((select h from room_qa),(r->>'version')::integer,l);
 if r->'layout'->'cabinet'->>'hidden'<>'true' then raise exception 'Hidden state did not persist';end if;
 l:=jsonb_set(r->'layout','{items}',(select jsonb_agg(case when item->>'id'='bed-peach' then jsonb_set(jsonb_set(item,'{x}','0'),'{y}','4') else item end) from jsonb_array_elements(r->'layout'->'items') item));
 r:=public.save_cat_room((select h from room_qa),(r->>'version')::integer,l);
 bad:=jsonb_set(r->'layout','{cabinet,hidden}','false');
 begin perform public.save_cat_room((select h from room_qa),(r->>'version')::integer,bad);raise exception 'Expected restore collision';exception when others then if sqlerrm='Expected restore collision' then raise;end if;end;
 for bad in select value from jsonb_array_elements('[null,{"x":3,"y":3,"hidden":false},{"x":7,"y":0,"hidden":false},{"x":1.5,"y":0,"hidden":false},{"x":0,"y":0,"hidden":"true"},{"x":0,"y":0,"hidden":true,"owner":"fake"}]') loop
  begin perform public.save_cat_room((select h from room_qa),(r->>'version')::integer,jsonb_set(r->'layout','{cabinet}',bad));raise exception 'Expected invalid cabinet rejection';exception when others then if sqlerrm='Expected invalid cabinet rejection' then raise;end if;end;
 end loop;
 l:=jsonb_set(r->'layout','{cabinet}','{"x":6,"y":0,"hidden":false}');v:=(r->>'version')::integer;
 r:=public.save_cat_room((select h from room_qa),v,l);
 begin perform public.save_cat_room((select h from room_qa),v,l);raise exception 'Expected stale version rejection';exception when others then if sqlerrm='Expected stale version rejection' then raise;end if;end;
 if (public.cat_room((select h from room_qa))->'layout'->'cabinet')<>l->'cabinet' then raise exception 'Restored case was not saved';end if;
end $$;
select set_config('request.jwt.claims','{"sub":"fc100000-0000-4000-8000-000000000003","role":"authenticated"}',true);
do $$begin begin perform public.save_cat_room((select h from room_qa),0,'{}');raise exception 'Expected nonmember rejection';exception when others then if sqlerrm='Expected nonmember rejection' then raise;end if;end;end $$;
reset role;
do $$begin if has_function_privilege('anon','public.save_cat_room(uuid,integer,jsonb)','EXECUTE') then raise exception 'Anonymous save access';end if;end $$;
select 'PASS: legacy layouts, move/hide/restore, collision and shape validation, stale writes and authorization' as result;
rollback;
