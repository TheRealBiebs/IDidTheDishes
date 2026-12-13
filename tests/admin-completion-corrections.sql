begin;
insert into auth.users(id,email,raw_user_meta_data) values('fd110000-0000-4000-8000-000000000001','correction-admin@example.invalid','{}'),('fd110000-0000-4000-8000-000000000002','correction-doer@example.invalid','{}'),('fd110000-0000-4000-8000-000000000003','correction-outsider@example.invalid','{}');
select set_config('request.jwt.claims','{"sub":"fd110000-0000-4000-8000-000000000001","role":"authenticated"}',true);
create temp table correction_qa(h uuid,tag uuid,c uuid,day date,week date,old_week date,expected jsonb,old_result uuid);
grant all on correction_qa to authenticated,anon;
insert into correction_qa(h) select public.create_household_with_chores('Rollback corrections','Admin','America/Los_Angeles','cats','{}');
insert into public.household_members(household_id,user_id,display_name,role) select h,'fd110000-0000-4000-8000-000000000002','Doer','member' from correction_qa;
update public.households set created_at=now()-interval '30 days',cat_enabled_at=now()-interval '30 days',weekly_competition_started_at=now()-interval '21 days',cat_required_days=1 where id=(select h from correction_qa);
update public.household_members set joined_at=now()-interval '30 days' where household_id=(select h from correction_qa);
update app_private.weekly_history wh set effective_at=now()-interval '30 days',payload=case when kind='household' then (select to_jsonb(h) from public.households h where h.id=wh.household_id) when kind='member' then jsonb_set(payload,'{joined_at}',to_jsonb(now()-interval '30 days')) else payload end where household_id=(select h from correction_qa);
update correction_qa set day=(now() at time zone 'America/Los_Angeles')::date,week=date_trunc('week',now() at time zone 'America/Los_Angeles')::date,old_week=date_trunc('week',now() at time zone 'America/Los_Angeles')::date-7;
select public.cat_dashboard(h) from correction_qa;
update app_private.cat_weeks set eligible_from=week_start,required_days=1 where household_id=(select h from correction_qa);
insert into app_private.cat_weeks(household_id,user_id,week_start,eligible_from,variant,targets,timezone,required_days,companion_id,cat_name,care_plans)
select c.household_id,c.user_id,q.old_week,q.old_week,c.variant,c.targets,c.timezone,1,c.companion_id,'Pudding',c.care_plans from app_private.cat_weeks c join correction_qa q on q.h=c.household_id where c.user_id='fd110000-0000-4000-8000-000000000002';
set local role authenticated;
update correction_qa set tag=public.save_tag_with_cooldown(h,null,'Wash dishes','',20,10,'{}',true,0);
select set_config('request.jwt.claims','{"sub":"fd110000-0000-4000-8000-000000000002","role":"authenticated"}',true);
update correction_qa set c=(public.complete_chore_by_id(tag,gen_random_uuid())->>'id')::uuid;
update correction_qa set expected=(public.chore_social(c)->'completion');
do $$begin
 if (public.chore_social((select c from correction_qa))->>'can_administer')::boolean then raise exception 'Member admin flag exposed';end if;
 begin perform public.admin_edit_completion((select c from correction_qa),'Forged',(select day from correction_qa),900,null,(select expected from correction_qa));raise exception 'Nonadmin edit allowed';exception when others then if sqlerrm<>'Only a household admin can edit completed chores.' then raise;end if;end;
 begin perform public.admin_delete_completion((select c from correction_qa),(select expected from correction_qa));raise exception 'Nonadmin delete allowed';exception when others then if sqlerrm<>'Only a household admin can delete completed chores.' then raise;end if;end;
end $$;
select set_config('request.jwt.claims','{"sub":"fd110000-0000-4000-8000-000000000003","role":"authenticated"}',true);
do $$begin begin perform public.admin_edit_completion((select c from correction_qa),'Foreign',(select day from correction_qa),20,null,(select expected from correction_qa));raise exception 'Foreign edit allowed';exception when others then if sqlerrm<>'Only a household admin can edit completed chores.' then raise;end if;end;end $$;
select set_config('request.jwt.claims','{"sub":"fd110000-0000-4000-8000-000000000001","role":"authenticated"}',true);
-- Move within this week (Monday uses the following day as the original fixture date).
reset role;
update public.chore_completions set completed_at=((select week+1 from correction_qa)::timestamp+time '23:45') at time zone 'America/Los_Angeles',chore_date=(select week+1 from correction_qa) where id=(select c from correction_qa);
-- Use previous week for dates that would be future on a Monday.
update public.chore_completions set completed_at=((select day from correction_qa)::timestamp+time '00:15') at time zone 'America/Los_Angeles',chore_date=(select day from correction_qa) where id=(select c from correction_qa);
set local role authenticated;
update correction_qa set expected=public.chore_social(c)->'completion';
do $$declare q correction_qa;edited jsonb;old_c app_private.cat_weeks;current_c app_private.cat_weeks;begin
 select * into q from correction_qa;
 if not (public.chore_social(q.c)->>'can_administer')::boolean then raise exception 'Missing admin permission';end if;
 edited:=public.admin_edit_completion(q.c,'Dishes corrected',q.old_week+2,30,'Backdated correction',q.expected);
 if edited->>'chore_date'<>(q.old_week+2)::text or (edited->>'completed_at')::timestamptz at time zone 'America/Los_Angeles'<>(q.old_week+2)+time '00:15' then raise exception 'Date/time or timezone wrong';end if;
 begin perform public.admin_edit_completion(q.c,'Stale',q.day,20,null,q.expected);raise exception 'Stale edit allowed';exception when others then if sqlerrm<>'This completion changed. Refresh its details before editing.' then raise;end if;end;
 update correction_qa set expected=edited;
end $$;
reset role;
do $$declare q correction_qa;cw app_private.cat_weeks;d jsonb;begin
 select * into q from correction_qa;
 if app_private.cat_day_points(q.h,'fd110000-0000-4000-8000-000000000002',q.day)<>0 or app_private.cat_day_points(q.h,'fd110000-0000-4000-8000-000000000002',q.old_week+2)<>30 then raise exception 'Points counted on wrong day';end if;
 select * into cw from app_private.cat_weeks where household_id=q.h and user_id='fd110000-0000-4000-8000-000000000002' and week_start=q.old_week;
 if not (app_private.cat_day_progress(cw,q.old_week+2)->>'satisfied')::boolean or cw.earned_at is null or cw.award_points<>30 or cw.cat_name<>'Pudding' then raise exception 'Retroactive cat satisfaction/award failed';end if;
 update app_private.cat_weeks set targets=array_fill(999,array[7]),care_plans=(select jsonb_agg(jsonb_build_object('mode','chores','chores',jsonb_build_object('feed',q.tag,'play',q.tag,'cuddle',q.tag))) from generate_series(1,7)) where id=cw.id;
 select * into cw from app_private.cat_weeks where id=cw.id;
 if not (app_private.cat_day_progress(cw,q.old_week+2)->>'satisfied')::boolean then raise exception 'Mapped chore satisfaction ignored backdated completion';end if;
 if (select count(*) from app_private.cat_weeks where household_id=q.h and user_id='fd110000-0000-4000-8000-000000000002' and companion_id=cw.companion_id)<>1 then raise exception 'Retroactive adoption duplicated companion identity';end if;
 update correction_qa set old_result=(select id from public.household_week_results where household_id=q.h and week_start=q.old_week);
 select s into d from public.household_week_results r cross join lateral jsonb_array_elements(r.team_scores)s where r.id=(select old_result from correction_qa) and s->>'team_id'='fd110000-0000-4000-8000-000000000002';
 if d->>'winner'<>'true' or (d->>'points')::integer<>30 then raise exception 'Closed-week cat result stale: %',d;end if;
 if not exists(select 1 from public.weekly_result_chores where result_id=(select old_result from correction_qa) and completion_id=q.c and details->>'chore'='Dishes corrected') then raise exception 'Archived completion not moved';end if;
end $$;
set local role authenticated;
-- An even earlier week has no cat snapshot. The correction must reconstruct it.
update correction_qa set expected=public.admin_edit_completion(c,'Earlier correction',old_week-5,30,'Missed week',expected);
reset role;
do $$declare q correction_qa;cw app_private.cat_weeks;begin
 select * into q from correction_qa;
 select * into cw from app_private.cat_weeks where household_id=q.h and user_id='fd110000-0000-4000-8000-000000000002' and week_start=q.old_week-7;
 if cw.id is null or cw.earned_at is null or not(app_private.cat_day_progress(cw,q.old_week-5)->>'satisfied')::boolean then raise exception 'Missing cat week was not reconstructed';end if;
end $$;
set local role authenticated;
do $$declare q correction_qa;begin
 select * into q from correction_qa;
 begin perform public.admin_edit_completion(q.c,'Future',q.day+1,20,null,q.expected);raise exception 'Future date allowed';exception when others then if sqlerrm<>'Choose a date during this member’s household membership, no later than today.' then raise;end if;end;
 perform public.admin_delete_completion(q.c,q.expected);
end $$;
reset role;
do $$declare q correction_qa;begin
 select * into q from correction_qa;
 if exists(select 1 from public.chore_completions where id=q.c) or exists(select 1 from public.weekly_result_chores where completion_id=q.c) then raise exception 'Deletion left a completion or archive';end if;
 if exists(select 1 from app_private.cat_weeks where household_id=q.h and user_id='fd110000-0000-4000-8000-000000000002' and earned_at is not null) then raise exception 'Deletion kept an unearned cat award';end if;
 if (select count(*) from app_private.completion_corrections where household_id=q.h)<>3 then raise exception 'Missing admin audit';end if;
 if not exists(select 1 from public.chore_tags where id=q.tag and deleted_at is null) then raise exception 'Deleted chore definition';end if;
 if has_function_privilege('anon','public.admin_edit_completion(uuid,text,date,integer,text,jsonb)','EXECUTE') then raise exception 'Anonymous corrections callable';end if;
end $$;
-- Closed House Cup results must change winners when an admin changes points.
select set_config('request.jwt.claims','{"sub":"fd110000-0000-4000-8000-000000000001","role":"authenticated"}',true);
do $$declare house uuid;candidate uuid;row_doc jsonb;w date;winner text;begin
 house:=public.create_household_with_chores('Rollback Cup correction','Admin','UTC','wizard','{}');w:=date_trunc('week',now() at time zone 'UTC')::date-7;
 insert into public.household_members(household_id,user_id,display_name,role) values(house,'fd110000-0000-4000-8000-000000000002','Doer','member');
 update public.households set created_at=now()-interval '30 days',weekly_competition_started_at=w::timestamp at time zone 'UTC',teams_enabled=false where id=house;
 update public.household_members set joined_at=now()-interval '30 days' where household_id=house;
 update app_private.weekly_history wh set effective_at=now()-interval '30 days',payload=case when kind='household' then (select to_jsonb(h) from public.households h where h.id=wh.household_id) when kind='member' then jsonb_set(payload,'{joined_at}',to_jsonb(now()-interval '30 days')) else payload end where household_id=house;
 insert into public.chore_completions(household_id,user_id,chore,points,chore_date,completed_at,request_id,completion_kind) values(house,auth.uid(),'Admin chore',50,w+2,(w+2)::timestamp at time zone 'UTC',gen_random_uuid(),'unexpected');
 insert into public.chore_completions(household_id,user_id,chore,points,chore_date,completed_at,request_id,completion_kind) values(house,'fd110000-0000-4000-8000-000000000002','Member chore',20,w+2,(w+2)::timestamp at time zone 'UTC',gen_random_uuid(),'unexpected') returning id into candidate;
 row_doc:=public.chore_social(candidate)->'completion';row_doc:=public.admin_edit_completion(candidate,'Member corrected',w+2,80,null,row_doc);
 select s->>'team_id' into winner from public.household_week_results r cross join lateral jsonb_array_elements(r.team_scores)s where r.household_id=house and r.week_start=w and(s->>'winner')::boolean;
 if winner<>'fd110000-0000-4000-8000-000000000002' then raise exception 'Cup did not award corrected winner';end if;
 perform public.admin_edit_completion(candidate,'Member corrected again',w+2,10,null,row_doc);
 select s->>'team_id' into winner from public.household_week_results r cross join lateral jsonb_array_elements(r.team_scores)s where r.household_id=house and r.week_start=w and(s->>'winner')::boolean;
 if winner<>auth.uid()::text then raise exception 'Cup retained stale winner';end if;
end $$;
select 'PASS: admin/foreign/member permissions, optimistic concurrency, household date/time, retroactive cat points/adoption, archived week correction, deletion and audit' as result;
rollback;
