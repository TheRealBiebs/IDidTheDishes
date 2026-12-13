-- Reproducible source applied with execute_sql. No production fixture data.
begin;
create table app_private.completion_corrections(
 id uuid primary key default gen_random_uuid(),household_id uuid not null references public.households on delete cascade,
 actor_id uuid not null references auth.users,completion_id uuid not null,action text not null check(action in('edited','deleted')),
 before_record jsonb not null,after_record jsonb,created_at timestamptz not null default now()
);
create index completion_corrections_house on app_private.completion_corrections(household_id,created_at);
create index completion_corrections_actor on app_private.completion_corrections(actor_id);
alter table app_private.completion_corrections enable row level security;
create policy completion_corrections_private on app_private.completion_corrections to anon,authenticated using(false) with check(false);
revoke all on app_private.completion_corrections from public,anon,authenticated;

create function app_private.correct_completion_history(p_household uuid,p_user uuid,p_old_day date,p_new_day date) returns void
language plpgsql security definer set search_path='' as $$
declare h public.households;w date;d date;settings_doc jsonb;plans jsonb;targets integer[];previous app_private.cat_weeks;cw app_private.cat_weeks;
 joined date;earliest date;archived public.household_week_results;scores jsonb;boundary timestamptz;used uuid[]:='{}';actual uuid;previous_original uuid;previous_actual uuid;previous_earned boolean:=true;
begin
 select * into h from public.households where id=p_household for no key update;
 select min((wh.payload->>'joined_at')::timestamptz at time zone h.timezone)::date into joined from app_private.weekly_history wh where wh.household_id=p_household and wh.kind='member' and wh.entity_id=p_user;
 joined:=coalesce(joined,(h.created_at at time zone h.timezone)::date);
 -- Preserve existing per-day targets and mapped chores. If a missed historical
 -- cat week has no snapshot, reconstruct it from household settings history.
 for w in select distinct date_trunc('week',day::timestamp)::date from unnest(array[p_old_day,p_new_day]) day where day is not null loop
  if not exists(select 1 from app_private.cat_weeks where household_id=p_household and user_id=p_user and week_start=w) then
   d:=coalesce(case when p_new_day>=w and p_new_day<w+7 then p_new_day end,p_old_day);
   select wh.payload into settings_doc from app_private.weekly_history wh where wh.household_id=p_household and wh.kind='household' and wh.effective_at<(d+1)::timestamp at time zone h.timezone order by wh.effective_at desc,wh.id desc limit 1;
   if settings_doc->>'reward_scheme'='cats' then
    select array_agg(greatest(1,coalesce((settings->>'cat_daily_target')::integer,h.cat_daily_target)) order by i),
     jsonb_agg(jsonb_build_object('mode',coalesce(settings->>'cat_care_mode','points'),'chores',coalesce(settings->'cat_activity_chores','{}')) order by i)
    into targets,plans from generate_series(0,6)i left join lateral(select wh.payload as settings from app_private.weekly_history wh where wh.household_id=p_household and wh.kind='household' and wh.effective_at<(w+i+1)::timestamp at time zone h.timezone order by wh.effective_at desc,wh.id desc limit 1)s on true;
    select * into previous from app_private.cat_weeks where household_id=p_household and user_id=p_user and week_start<w order by week_start desc limit 1;
    earliest:=greatest(w,joined,(coalesce((settings_doc->>'cat_enabled_at')::timestamptz,h.created_at) at time zone h.timezone)::date);
    insert into app_private.cat_weeks(household_id,user_id,week_start,eligible_from,variant,targets,timezone,required_days,companion_id,cat_name,care_plans)
    values(p_household,p_user,w,earliest,coalesce(case when previous.earned_at is null then previous.variant end,floor(random()*28)::smallint),targets,h.timezone,coalesce((settings_doc->>'cat_required_days')::integer,h.cat_required_days),
     coalesce(case when previous.earned_at is null then previous.companion_id end,gen_random_uuid()),coalesce(case when previous.earned_at is null then previous.cat_name end,''),plans);
   end if;
  end if;
  update app_private.cat_weeks set finalized_at=null where household_id=p_household and user_id=p_user and week_start=w and week_start+7<=(now() at time zone timezone)::date;
 end loop;
 perform app_private.settle_cat_weeks(p_household);
 -- A retroactive adoption can split an old carry-over chain. Keep every saved
 -- name/breed/week record while giving later adoptions distinct identities.
 for cw in select * from app_private.cat_weeks where household_id=p_household and user_id=p_user order by week_start for update loop
  actual:=cw.companion_id;
  if actual=any(used) then
   actual:=case when previous_original=cw.companion_id and not previous_earned then previous_actual else gen_random_uuid() end;
   update app_private.cat_weeks set companion_id=actual where id=cw.id;
  end if;
  if cw.earned_at is not null then used:=array_append(used,actual);end if;
  previous_original:=cw.companion_id;previous_actual:=actual;previous_earned:=cw.earned_at is not null;
 end loop;
 -- Settle missing closed weeks once, then update existing result IDs in place
 -- so links, celebrations and sticker placements remain valid.
 perform app_private.settle_household_weeks(p_household);
 for archived in select * from public.household_week_results where household_id=p_household and
  (week_start=date_trunc('week',p_old_day::timestamp)::date or week_start=date_trunc('week',p_new_day::timestamp)::date) order by week_start for update loop
  boundary:=archived.week_end::timestamp at time zone archived.timezone;
  if archived.reward_scheme='cats' then archived.teams_enabled:=false;end if;
  delete from public.weekly_result_chores where result_id=archived.id;
  with members_at_end as(select distinct on(entity_id) entity_id,payload from app_private.weekly_history where household_id=p_household and kind='member' and effective_at<boundary order by entity_id,effective_at desc,id desc),
  teams_at_end as(select distinct on(entity_id) entity_id,payload from app_private.weekly_history where household_id=p_household and kind='team' and effective_at<boundary order by entity_id,effective_at desc,id desc)
  insert into public.weekly_result_chores(result_id,completion_id,team_id,completed_at,proof_path,details)
  select archived.id,c.id,case when archived.teams_enabled then t.entity_id else c.user_id end,c.completed_at,c.proof_path,
   to_jsonb(c)||jsonb_build_object('display_name',coalesce(m.payload->>'display_name','Former member'),'team_id',case when archived.teams_enabled then t.entity_id else c.user_id end,'team_name',case when archived.teams_enabled then t.payload->>'name' else m.payload->>'display_name' end,'team_color',case when archived.teams_enabled then t.payload->>'color' else '#7e9dce' end)
  from public.chore_completions c left join members_at_end m on m.entity_id=c.user_id left join teams_at_end t on t.entity_id::text=m.payload->>'team_id' and not coalesce((t.payload->>'_deleted')::boolean,false)
  where c.household_id=p_household and c.chore_date>=archived.week_start and c.chore_date<archived.week_end;
  if archived.reward_scheme='cats' then
   select coalesce(jsonb_agg(jsonb_build_object('team_id',c.user_id,'name',coalesce((select s->>'name' from jsonb_array_elements(archived.team_scores)s where s->>'team_id'=c.user_id::text),m.display_name,'Former member'),'color','#c99da9','symbol','cat','kind','individual','cat_type',c.variant,'cat_name',c.cat_name,'required_days',c.required_days,'points',coalesce(c.award_points,0),'chores',coalesce(c.award_days,0),'score',coalesce(c.award_days,0),'winner',c.earned_at is not null,'weekly_win_points',case when c.earned_at is not null then 1 else 0 end) order by c.user_id),'[]') into scores
   from app_private.cat_weeks c left join public.household_members m on m.household_id=c.household_id and m.user_id=c.user_id where c.household_id=p_household and c.week_start=archived.week_start;
  else
   select coalesce(jsonb_agg(team||jsonb_build_object('points',points,'chores',chores)||case when archived.reward_scheme='stars' then jsonb_build_object('sticker_days',days,'score',days,'winner',days=7,'weekly_win_points',case when days=7 then 1 else 0 end) else '{}'::jsonb end),'[]') into scores from(
    select t.value as team,coalesce(sum((wc.details->>'points')::bigint),0) as points,count(wc.completion_id) as chores,count(distinct wc.details->>'chore_date') as days
    from jsonb_array_elements(archived.team_scores)t left join public.weekly_result_chores wc on wc.result_id=archived.id and wc.team_id::text=t.value->>'team_id' group by t.value
   )totals;
   scores:=app_private.rank_week_teams(scores,archived.reward_scheme);
  end if;
  update public.household_week_results set team_scores=scores,teams_enabled=archived.teams_enabled where id=archived.id;
  if archived.reward_scheme='stars' then
   delete from app_private.glass_stickers s where s.result_id=archived.id and (select count(distinct wc.details->>'chore_date') from public.weekly_result_chores wc where wc.result_id=archived.id and wc.details->>'user_id'=s.user_id::text)<7;
   update app_private.glass_stickers s set points=(select coalesce(sum((details->>'points')::bigint),0) from public.weekly_result_chores where result_id=archived.id and details->>'user_id'=s.user_id::text),chores=(select count(*) from public.weekly_result_chores where result_id=archived.id and details->>'user_id'=s.user_id::text) where s.result_id=archived.id;
  end if;
 end loop;
 perform app_private.ensure_glass_stickers(p_household);
end $$;

create function app_private.admin_edit_completion(p_completion uuid,p_chore text,p_date date,p_base_points integer,p_comment text,p_expected jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare c public.chore_completions;before_doc jsonb;h public.households;earliest date;local_clock time;
begin
 select * into c from public.chore_completions where id=p_completion;
 if c.id is null or not app_private.is_admin(c.household_id) then raise exception 'Only a household admin can edit completed chores.';end if;
 perform 1 from public.chore_refutations where completion_id=c.id order by id for update;
 select * into h from public.households where id=c.household_id for no key update;
 if c.tag_id is not null then perform 1 from public.chore_tags where id=c.tag_id for update;end if;
 select * into c from public.chore_completions where id=p_completion for update;
 if c.id is null or not app_private.is_admin(c.household_id) then raise exception 'Only a household admin can edit completed chores.';end if;
 if p_expected is distinct from to_jsonb(c) then raise exception 'This completion changed. Refresh its details before editing.';end if;
 if p_chore is null or length(trim(p_chore)) not between 1 and 160 then raise exception 'Enter a chore description between 1 and 160 characters.';end if;
 if p_base_points is null or p_base_points not between 0 and 1000 then raise exception 'Choose base points from 0 to 1000.';end if;
 if length(p_comment)>2000 then raise exception 'Comments can contain up to 2000 characters.';end if;
 select greatest((h.created_at at time zone h.timezone)::date,coalesce((joined_at at time zone h.timezone)::date,c.chore_date)) into earliest from public.household_members where household_id=c.household_id and user_id=c.user_id;
 earliest:=coalesce(earliest,(h.created_at at time zone h.timezone)::date);
 if p_date is null or p_date<earliest or p_date>(now() at time zone h.timezone)::date then raise exception 'Choose a date during this member’s household membership, no later than today.';end if;
 before_doc:=to_jsonb(c);local_clock:=(c.completed_at at time zone h.timezone)::time;
 update public.chore_completions set chore=trim(p_chore),chore_date=p_date,completed_at=(p_date+local_clock) at time zone h.timezone,base_points=p_base_points,
  points=app_private.trait_reward_points(p_base_points,c.trait_adjustments,c.quality,c.starting_condition),comment=nullif(trim(p_comment),''),details_updated_at=clock_timestamp()
 where id=c.id returning * into c;
 perform app_private.correct_completion_history(c.household_id,c.user_id,(before_doc->>'chore_date')::date,c.chore_date);
 insert into app_private.completion_corrections(household_id,actor_id,completion_id,action,before_record,after_record) values(c.household_id,auth.uid(),c.id,'edited',before_doc,to_jsonb(c));
 return to_jsonb(c);
end $$;
create function app_private.admin_delete_completion(p_completion uuid,p_expected jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$declare c public.chore_completions;begin
 select * into c from public.chore_completions where id=p_completion;
 if c.id is null or not app_private.is_admin(c.household_id) then raise exception 'Only a household admin can delete completed chores.';end if;
 perform 1 from public.chore_refutations where completion_id=c.id order by id for update;
 perform 1 from public.households where id=c.household_id for no key update;
 if c.tag_id is not null then perform 1 from public.chore_tags where id=c.tag_id for update;end if;
 select * into c from public.chore_completions where id=p_completion for update;
 if c.id is null or not app_private.is_admin(c.household_id) then raise exception 'Only a household admin can delete completed chores.';end if;
 if p_expected is distinct from to_jsonb(c) then raise exception 'This completion changed. Refresh its details before deleting.';end if;
 insert into app_private.completion_corrections(household_id,actor_id,completion_id,action,before_record) values(c.household_id,auth.uid(),c.id,'deleted',to_jsonb(c));
 delete from public.chore_completions where id=c.id;
 perform app_private.correct_completion_history(c.household_id,c.user_id,c.chore_date,null);
 return jsonb_build_object('removed',true);
end $$;
create function public.admin_edit_completion(p_completion uuid,p_chore text,p_date date,p_base_points integer,p_comment text,p_expected jsonb) returns jsonb language sql security invoker set search_path='' as $$select app_private.admin_edit_completion(p_completion,p_chore,p_date,p_base_points,p_comment,p_expected)$$;
create function public.admin_delete_completion(p_completion uuid,p_expected jsonb) returns jsonb language sql security invoker set search_path='' as $$select app_private.admin_delete_completion(p_completion,p_expected)$$;
revoke all on function app_private.correct_completion_history(uuid,uuid,date,date),app_private.admin_edit_completion(uuid,text,date,integer,text,jsonb),app_private.admin_delete_completion(uuid,jsonb),public.admin_edit_completion(uuid,text,date,integer,text,jsonb),public.admin_delete_completion(uuid,jsonb) from public,anon,authenticated;
grant execute on function app_private.admin_edit_completion(uuid,text,date,integer,text,jsonb),app_private.admin_delete_completion(uuid,jsonb),public.admin_edit_completion(uuid,text,date,integer,text,jsonb),public.admin_delete_completion(uuid,jsonb) to authenticated;
CREATE OR REPLACE FUNCTION app_private.chore_social(p_completion uuid, p_offset integer DEFAULT 0)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c public.chore_completions;result jsonb;
begin
 select * into c from public.chore_completions where id=p_completion;
 if c.id is null or not app_private.is_member(c.household_id) then raise exception 'This chore is not available to your household.';end if;
 if p_offset is null or p_offset<0 then raise exception 'Choose a valid comment page.';end if;
 select jsonb_build_object('completion',to_jsonb(c),'likes_count',(select count(*) from public.chore_likes where completion_id=c.id and liked),
  'liked_by_me',exists(select 1 from public.chore_likes where completion_id=c.id and user_id=auth.uid() and liked),
  'liked_by',(select coalesce(jsonb_agg(name order by name),'[]') from (select coalesce(m.display_name,'Former household member') as name from public.chore_likes l left join public.household_members m on m.household_id=l.household_id and m.user_id=l.user_id where l.completion_id=c.id and l.liked order by name,l.user_id limit 25) names),
  'comments',(select coalesce(jsonb_agg(to_jsonb(rows) order by rows.created_at desc,rows.id desc),'[]') from (select s.id,s.body,s.created_at,coalesce(m.display_name,'Former household member') as display_name from public.chore_comments s left join public.household_members m on m.household_id=s.household_id and m.user_id=s.user_id where s.completion_id=c.id order by s.created_at desc,s.id desc offset p_offset limit 50) rows),
  'total_comments',(select count(*) from public.chore_comments where completion_id=c.id)) into result;
 return result||jsonb_build_object(
  'is_doer',c.user_id=auth.uid(),
  'can_administer',app_private.is_admin(c.household_id),
  'timezone',(select timezone from public.households where id=c.household_id),
  'today',(select (now() at time zone timezone)::date from public.households where id=c.household_id),
  'can_refute',c.user_id<>auth.uid() and exists(select 1 from public.household_members where household_id=c.household_id and user_id=c.user_id) and not exists(select 1 from public.chore_refutations where completion_id=c.id and status='pending'),
  'refutations',(select coalesce(jsonb_agg(to_jsonb(rows) order by rows.created_at desc,rows.id desc),'[]') from (select r.id,r.reason,r.status,r.created_at,r.resolved_at,coalesce(m.display_name,'Former household member') as refuter_name from public.chore_refutations r left join public.household_members m on m.household_id=r.household_id and m.user_id=r.refuter_id where r.completion_id=c.id order by r.created_at desc,r.id desc limit 20) rows));
end $function$;
notify pgrst,'reload schema';
commit;
