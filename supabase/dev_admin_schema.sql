-- Reference schema for the development-only admin panel.
create schema if not exists oemp_private;
revoke all on schema oemp_private from public, anon;
grant usage on schema oemp_private to authenticated;
create table oemp_private.admins(user_id uuid primary key references auth.users(id) on delete cascade);
create table oemp_private.dev_settings(id boolean primary key default true check(id),enabled boolean not null default false);
insert into oemp_private.dev_settings values(true,false);
create table oemp_private.live_locations(
 user_id uuid primary key references auth.users(id) on delete cascade,
 lease_id uuid not null, expires_at timestamptz not null,
 latitude double precision check(latitude between -90 and 90),
 longitude double precision check(longitude between -180 and 180),
 accuracy double precision check(accuracy>0 and accuracy<100000),
 captured_at timestamptz, updated_at timestamptz
);
alter table oemp_private.admins enable row level security;
alter table oemp_private.dev_settings enable row level security;
alter table oemp_private.live_locations enable row level security;
revoke all on all tables in schema oemp_private from public,anon,authenticated;
-- Privileged implementation stays outside the exposed API schema. Every request
-- validates the authenticated user and, for admin operations, the current DB role.
create function oemp_private.dev_action(action text, payload jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); admin boolean; enabled boolean; lease uuid; result jsonb; captured timestamptz;
begin
 if uid is null or not exists(select 1 from auth.users where id=uid and deleted_at is null and (banned_until is null or banned_until<now())) then raise insufficient_privilege using message='Authentication required'; end if;
 select exists(select 1 from oemp_private.admins where user_id=uid) into admin;
 -- Lock configuration before all mutations: disabling cannot race an upload.
 select s.enabled into enabled from oemp_private.dev_settings s where id=true for update;
 delete from oemp_private.live_locations where expires_at<=now();
 if action='status' then return jsonb_build_object('admin',admin,'enabled',enabled); end if;
 if action='start' then
  if not enabled then raise insufficient_privilege using message='Development tracking disabled'; end if;
  lease:=gen_random_uuid();
  insert into oemp_private.live_locations(user_id,lease_id,expires_at) values(uid,lease,now()+interval '30 minutes')
  on conflict(user_id) do update set lease_id=excluded.lease_id,expires_at=excluded.expires_at,latitude=null,longitude=null,accuracy=null,captured_at=null,updated_at=null;
  return jsonb_build_object('lease',lease);
 elsif action='stop' then
  delete from oemp_private.live_locations where user_id=uid and lease_id=(payload->>'lease')::uuid;
  return '{}'::jsonb;
 elsif action='position' then
  if not enabled then raise insufficient_privilege using message='Development tracking disabled'; end if;
  captured:=(payload->>'captured_at')::timestamptz;
  if captured is null or captured<now()-interval '60 seconds' or captured>now()+interval '10 seconds' or payload->>'latitude' is null or payload->>'longitude' is null or payload->>'accuracy' is null then raise exception 'Invalid or stale position'; end if;
  update oemp_private.live_locations set latitude=(payload->>'latitude')::float8,longitude=(payload->>'longitude')::float8,accuracy=(payload->>'accuracy')::float8,captured_at=captured,updated_at=now()
  where user_id=uid and lease_id=(payload->>'lease')::uuid and expires_at>now() and (captured_at is null or captured>=captured_at);
  if not found then raise insufficient_privilege using message='Sharing stopped or expired'; end if;
  return '{}'::jsonb;
 elsif action in ('snapshot','toggle','delete_check') then
  if not admin then raise insufficient_privilege using message='Administrator required'; end if;
  if action='delete_check' then
   if (payload->>'user_id')::uuid=uid or exists(select 1 from oemp_private.admins where user_id=(payload->>'user_id')::uuid) then raise insufficient_privilege using message='Cannot delete an administrator'; end if;
   return jsonb_build_object('allowed',true);
  end if;
  if action='toggle' then
   enabled:=(payload->>'enabled')::boolean;
   if enabled is null then raise exception 'Missing enabled'; end if;
   update oemp_private.dev_settings set enabled=(payload->>'enabled')::boolean where id=true;
   -- Any change revokes all leases: restarting requires explicit consent again.
   delete from oemp_private.live_locations;
   return jsonb_build_object('enabled',enabled);
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('id',u.id,'email',u.email,'name',left(coalesce(u.raw_user_meta_data->>'display_name','Compte de test'),60),'created_at',u.created_at,'last_sign_in_at',u.last_sign_in_at,'sharing',l.user_id is not null,'latitude',case when enabled and l.updated_at>now()-interval '60 seconds' and l.captured_at>now()-interval '60 seconds' then l.latitude end,'longitude',case when enabled and l.updated_at>now()-interval '60 seconds' and l.captured_at>now()-interval '60 seconds' then l.longitude end,'accuracy',l.accuracy,'updated_at',l.updated_at) order by u.created_at desc),'[]'::jsonb) into result from auth.users u left join oemp_private.live_locations l on l.user_id=u.id where u.deleted_at is null;
  return jsonb_build_object('enabled',enabled,'users',result,'server_time',now());
 end if;
 raise exception 'Unknown action';
end $$;
revoke all on function oemp_private.dev_action(text,jsonb) from public,anon;
grant execute on function oemp_private.dev_action(text,jsonb) to authenticated;
create function public.oemp_dev(action text,payload jsonb default '{}'::jsonb) returns jsonb language sql security invoker set search_path='' as $$ select oemp_private.dev_action(action,payload); $$;
revoke all on function public.oemp_dev(text,jsonb) from public,anon;
grant execute on function public.oemp_dev(text,jsonb) to authenticated;
