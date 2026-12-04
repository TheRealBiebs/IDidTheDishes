begin;
insert into app_private.cat_room_catalog(id,name,category,price,color) values('box-cardboard','Cardboard box','trees',0,'#b29268') on conflict(id) do update set name=excluded.name,category=excluded.category,price=excluded.price,color=excluded.color;
update app_private.cat_room_catalog set price=40 where id='tree-oak';
alter table app_private.cat_rooms alter column layout set default '{"wallpaper":"wall-drywall","floor":"floor-concrete","curtains":"curtain-none","lighting":"light-bare","items":[{"id":"box-cardboard","x":1,"y":3,"flip":false},{"id":"bowl-cream","x":5,"y":1,"flip":false},{"id":"litter-sand","x":1,"y":6,"flip":false},{"id":"bed-peach","x":6,"y":5,"flip":false}]}'::jsonb;
-- Replace only the free tree still sitting in its original starter position.
-- Moved trees, purchased trees and rooms with a placed box are left intact.
create temp table starter_tree_swaps on commit drop as
select r.household_id,r.user_id from app_private.cat_rooms r join app_private.cat_room_inventory i using(household_id,user_id)
where i.item_id='tree-oak' and i.paid=0 and r.layout->'items' @> '[{"id":"tree-oak","x":1,"y":3}]'::jsonb and not r.layout->'items' @> '[{"id":"box-cardboard"}]'::jsonb;
insert into app_private.cat_room_inventory(household_id,user_id,item_id,paid) select household_id,user_id,'box-cardboard',0 from starter_tree_swaps on conflict do nothing;
update app_private.cat_rooms r set layout=jsonb_set(r.layout,'{items}',(select jsonb_agg(case when item->>'id'='tree-oak' then jsonb_set(item,'{id}','"box-cardboard"') else item end order by n) from jsonb_array_elements(r.layout->'items') with ordinality a(item,n))),version=version+1
from starter_tree_swaps s where r.household_id=s.household_id and r.user_id=s.user_id;
delete from app_private.cat_room_inventory i using starter_tree_swaps s where i.household_id=s.household_id and i.user_id=s.user_id and i.item_id='tree-oak' and i.paid=0;
commit;
