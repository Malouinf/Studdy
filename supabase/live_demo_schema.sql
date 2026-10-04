-- Voluntary demo only: signaling data, never audio/video recordings.
create table oemp_private.live_sessions(
 id uuid primary key default gen_random_uuid(), owner_id uuid not null unique references auth.users(id) on delete cascade,
 admin_id uuid not null references auth.users(id) on delete cascade,
 offer jsonb not null, answer jsonb, created_at timestamptz not null default now(),
 expires_at timestamptz not null default now()+interval '15 minutes',
 heartbeat timestamptz not null default now(), viewer_heartbeat timestamptz,
 check(octet_length(offer::text)<100000),check(octet_length(answer::text)<100000)
);
alter table oemp_private.live_sessions enable row level security;
revoke all on oemp_private.live_sessions from public,anon,authenticated;
create function oemp_private.live_action(action text,payload jsonb default '{}') returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); sid uuid; recipient uuid; s oemp_private.live_sessions; result jsonb;
begin
 if uid is null or not exists(select 1 from auth.users where id=uid and deleted_at is null and (banned_until is null or banned_until<now())) then raise insufficient_privilege using message='Authentication required'; end if;
 delete from oemp_private.live_sessions where expires_at<=now() or heartbeat<now()-interval '30 seconds' or (viewer_heartbeat is not null and viewer_heartbeat<now()-interval '30 seconds');
 if action='stop' then delete from oemp_private.live_sessions where id=(payload->>'id')::uuid and (owner_id=uid or admin_id=uid); return '{}'::jsonb; end if;
 perform 1 from oemp_private.dev_settings where id=true for share;
 if not (select enabled from oemp_private.dev_settings where id=true) then delete from oemp_private.live_sessions; raise insufficient_privilege using message='Development mode disabled'; end if;
 if action='recipient' then
 select jsonb_build_object('id',u.id,'email',u.email) into result from oemp_private.admins a join auth.users u on u.id=a.user_id where u.deleted_at is null and (u.banned_until is null or u.banned_until<now()) order by u.created_at limit 1;
 if result is null then raise exception 'No administrator configured'; end if; return result;
 elsif action='start' then
 recipient:=(payload->>'admin_id')::uuid;
 if not exists(select 1 from oemp_private.admins a join auth.users u on u.id=a.user_id where a.user_id=recipient and u.deleted_at is null) then raise insufficient_privilege; end if;
 if payload->'offer'->>'type' is distinct from 'offer' or coalesce(length(payload->'offer'->>'sdp'),0)=0 then raise exception 'Invalid offer'; end if;
 delete from oemp_private.live_sessions where owner_id=uid;
 insert into oemp_private.live_sessions(owner_id,admin_id,offer) values(uid,recipient,payload->'offer') returning id into sid;
 return jsonb_build_object('id',sid);
 elsif action='list' then
 if not exists(select 1 from oemp_private.admins where user_id=uid) then raise insufficient_privilege; end if;
 select coalesce(jsonb_agg(jsonb_build_object('id',l.id,'email',u.email,'offer',l.offer,'answered',l.answer is not null,'expires_at',l.expires_at)),'[]'::jsonb) into result from oemp_private.live_sessions l join auth.users u on u.id=l.owner_id where l.admin_id=uid and u.deleted_at is null;
 return result;
 end if;
 select * into s from oemp_private.live_sessions where id=(payload->>'id')::uuid for update;
 if s.id is null then raise exception 'Session stopped or expired'; end if;
 if not exists(select 1 from oemp_private.admins where user_id=s.admin_id) then raise insufficient_privilege; end if;
 if action='sender_poll' and uid=s.owner_id then
 update oemp_private.live_sessions set heartbeat=now() where id=s.id;
 return jsonb_build_object('answer',s.answer,'expires_at',s.expires_at);
 elsif action in ('answer','viewer_poll') and uid=s.admin_id then
 if action='answer' then
 if s.answer is not null then raise exception 'Already viewed in another window'; end if;
 if payload->'answer'->>'type' is distinct from 'answer' or coalesce(length(payload->'answer'->>'sdp'),0)=0 then raise exception 'Invalid answer'; end if;
 update oemp_private.live_sessions set answer=payload->'answer',viewer_heartbeat=now() where id=s.id;
 else update oemp_private.live_sessions set viewer_heartbeat=now() where id=s.id;
 end if;
 return '{}'::jsonb;
 end if;
 raise insufficient_privilege;
end $$;
revoke all on function oemp_private.live_action(text,jsonb) from public,anon;
grant execute on function oemp_private.live_action(text,jsonb) to authenticated;
create function public.oemp_live(action text,payload jsonb default '{}') returns jsonb language sql security invoker set search_path='' as $$ select oemp_private.live_action(action,payload); $$;
revoke all on function public.oemp_live(text,jsonb) from public,anon;
grant execute on function public.oemp_live(text,jsonb) to authenticated;
-- The global stop atomically revokes live sessions too.
create function oemp_private.stop_live_on_toggle() returns trigger language plpgsql security definer set search_path='' as $$ begin delete from oemp_private.live_sessions; return new; end $$;
revoke all on function oemp_private.stop_live_on_toggle() from public,anon,authenticated;
create trigger stop_live_on_toggle after update of enabled on oemp_private.dev_settings for each row execute function oemp_private.stop_live_on_toggle();
