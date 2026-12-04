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
do $$declare r jsonb;next_r jsonb;layout jsonb;bad jsonb;v integer;begin
 r:=public.cat_room((select h from room_qa));
 if (r->>'balance')::integer<>100 or jsonb_array_length(r->'inventory')<>8 or jsonb_array_length(r->'layout'->'items')<>4 then raise exception 'Starter or point balance incorrect: %',r;end if;
 if not r->'layout'->'items' @> '[{"id":"box-cardboard"}]'::jsonb or r->'layout'->'items' @> '[{"id":"tree-oak"}]'::jsonb then raise exception 'Starter tree was not replaced by a box';end if;
 if r->>'user_id'<>auth.uid()::text or r->'companion' is null then raise exception 'Room identity or companion missing';end if;
 r:=public.buy_cat_room_item((select h from room_qa),'wall-meadow');
 if (r->>'balance')::integer<>65 then raise exception 'Wrong authoritative price';end if;
 next_r:=public.buy_cat_room_item((select h from room_qa),'wall-meadow');
 if next_r->>'balance'<>r->>'balance' or next_r->>'version'<>r->>'version' then raise exception 'Purchase retry charged twice';end if;
 begin perform public.buy_cat_room_item((select h from room_qa),'tree-forest');raise exception 'Overspending allowed';exception when others then if sqlerrm<>'Do more chores to earn enough room points.' then raise;end if;end;
 begin perform public.buy_cat_room_item((select h from room_qa),'forged');raise exception 'Unknown item allowed';exception when others then if sqlerrm<>'Room item not found.' then raise;end if;end;
 layout:=jsonb_set(r->'layout','{wallpaper}','"wall-meadow"');v:=(r->>'version')::integer;
 next_r:=public.save_cat_room((select h from room_qa),v,layout);
 if next_r->'layout'<>layout then raise exception 'Save failed';end if;
 begin perform public.save_cat_room((select h from room_qa),v,layout);raise exception 'Stale version allowed';exception when others then if sqlerrm<>'Your room changed in another tab. Reload it before saving.' then raise;end if;end;
 v:=(next_r->>'version')::integer;
 begin perform public.save_cat_room((select h from room_qa),v,jsonb_set(layout,'{floor}','"floor-terrazzo"'));raise exception 'Unowned style allowed';exception when others then if sqlerrm<>'Choose a room style you own.' then raise;end if;end;
 bad:=jsonb_set(layout,'{items}','[{"id":"box-cardboard","x":2,"y":2,"flip":false},{"id":"bed-peach","x":2,"y":2,"flip":false}]');
 begin perform public.save_cat_room((select h from room_qa),v,bad);raise exception 'Overlapping items allowed';exception when others then if sqlerrm<>'Furniture cannot overlap another piece or the trophy cabinet.' then raise;end if;end;
 bad:=jsonb_set(layout,'{items}','[{"id":"box-cardboard","x":0,"y":0,"flip":false}]');
 begin perform public.save_cat_room((select h from room_qa),v,bad);raise exception 'Cabinet overlap allowed';exception when others then if sqlerrm<>'Furniture cannot overlap another piece or the trophy cabinet.' then raise;end if;end;
 bad:=jsonb_set(layout,'{items}','[{"id":"box-cardboard","x":8,"y":2,"flip":false}]');
 begin perform public.save_cat_room((select h from room_qa),v,bad);raise exception 'Out of bounds allowed';exception when others then if sqlerrm<>'Choose an open floor tile.' then raise;end if;end;
 bad:=jsonb_set(layout,'{items}','[{"id":"sofa-sage","x":2,"y":2,"flip":false}]');
 begin perform public.save_cat_room((select h from room_qa),v,bad);raise exception 'Unowned furniture allowed';exception when others then if sqlerrm<>'Place only furniture you own.' then raise;end if;end;
 begin perform public.cat_room((select h2 from room_qa),'fc100000-0000-4000-8000-000000000003');raise exception 'Foreign household exposed';exception when others then if sqlerrm<>'Room not available in your household.' then raise;end if;end;
 begin perform public.cat_room((select h from room_qa),'fc100000-0000-4000-8000-000000000003');raise exception 'Foreign user exposed';exception when others then if sqlerrm<>'Room not available in your household.' then raise;end if;end;
 begin perform 1 from app_private.cat_rooms;raise exception 'Direct room table access allowed';exception when insufficient_privilege then null;end;
 if (select points from public.chore_completions where id=(select completion from room_qa))<>100 then raise exception 'Purchase modified chore score';end if;
end $$;
select set_config('request.jwt.claims','{"sub":"fc100000-0000-4000-8000-000000000002","role":"authenticated"}',true);
do $$declare r jsonb;begin
 r:=public.cat_room((select h from room_qa),'fc100000-0000-4000-8000-000000000001');
 if (r->>'can_edit')::boolean or r->>'balance' is not null or r->'layout'->>'wallpaper'<>'wall-meadow' then raise exception 'Visit privacy or persistence failed';end if;
 r:=public.cat_room((select h from room_qa));
 if r->'layout'->>'wallpaper'<>'wall-drywall' then raise exception 'Members share a room by mistake';end if;
end $$;
reset role;
-- Corrections/refuted removals cannot mint more room spending power.
update public.chore_completions set points=0 where id=(select completion from room_qa);
select set_config('request.jwt.claims','{"sub":"fc100000-0000-4000-8000-000000000001","role":"authenticated"}',true);
set local role authenticated;
do $$begin
 if (public.cat_room((select h from room_qa))->>'balance')::integer<>0 then raise exception 'Correction did not reduce balance';end if;
 begin perform public.buy_cat_room_item((select h from room_qa),'cushion-lilac');raise exception 'Corrected points spent';exception when others then if sqlerrm<>'Do more chores to earn enough room points.' then raise;end if;end;
end $$;
reset role;
select set_config('request.jwt.claims','{}',true);
set local role anon;
do $$begin begin perform public.cat_room((select h from room_qa));raise exception 'Anonymous room access allowed';exception when insufficient_privilege then null;end;end $$;
reset role;
select 'PASS: starter room, authoritative balance, idempotent purchases, overspending, styles, collision checks, version conflict, private visits, independent rooms, corrections and anonymous denial' as result;
rollback;
