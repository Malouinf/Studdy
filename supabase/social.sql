create table oemp_private.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 username text not null unique check(username ~ '^[a-z0-9][a-z0-9_]{2,23}$'),
 display_name text not null check(length(display_name) between 1 and 30)
);
create table oemp_private.friendships (
 a uuid references oemp_private.profiles(id) on delete cascade,
 b uuid references oemp_private.profiles(id) on delete cascade,
 requester uuid not null references oemp_private.profiles(id) on delete cascade,
 status text not null check(status in ('pending','accepted')),
 primary key(a,b), check(a<b), check(requester in(a,b))
);
create index friendships_b on oemp_private.friendships(b);
create table oemp_private.blocks (
 owner uuid references oemp_private.profiles(id) on delete cascade,
 target uuid references oemp_private.profiles(id) on delete cascade,
 primary key(owner,target), check(owner<>target)
);
create index blocks_target on oemp_private.blocks(target);
alter table oemp_private.profiles enable row level security;
alter table oemp_private.friendships enable row level security;
alter table oemp_private.blocks enable row level security;
revoke all on oemp_private.profiles,oemp_private.friendships,oemp_private.blocks from public,anon,authenticated;
create function oemp_private.social_action(action text,payload jsonb default '{}') returns jsonb
language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); tid uuid; lo uuid; hi uuid; uname text; nm text; current_friend oemp_private.friendships; result jsonb; q text;
begin
 if uid is null or not exists(select 1 from auth.users where id=uid and deleted_at is null and email_confirmed_at is not null and (banned_until is null or banned_until<now())) then raise insufficient_privilege using message='Connexion vérifiée requise.'; end if;
 if action='save_profile' then
 uname:=lower(trim(coalesce(payload->>'username',''))); nm:=trim(coalesce(payload->>'name',''));
 if uname !~ '^[a-z0-9][a-z0-9_]{2,23}$' then raise exception 'Pseudo : 3 à 24 lettres, chiffres ou tirets bas.'; end if;
 if length(nm) not between 1 and 30 then raise exception 'Prénom : 1 à 30 caractères.'; end if;
 begin
 insert into oemp_private.profiles values(uid,uname,nm) on conflict(id) do update set username=excluded.username,display_name=excluded.display_name;
 exception when unique_violation then raise exception 'Ce pseudo est déjà utilisé.'; end;
 elsif action in ('request','accept','remove','block','unblock') then
 tid:=(payload->>'id')::uuid;
 if tid is null or tid=uid then raise exception 'Choisis un autre compte.'; end if;
 if not exists(select 1 from oemp_private.profiles where id=uid) then raise exception 'Choisis ton pseudo avant d’ajouter des amis.'; end if;
 lo:=least(uid,tid); hi:=greatest(uid,tid);
 -- Serialize all changes for one pair, including blocks and crossed requests.
 perform pg_advisory_xact_lock(hashtextextended(lo::text||hi::text,0));
 if action='unblock' then delete from oemp_private.blocks where owner=uid and target=tid;
 elsif action='block' then
 if not exists(select 1 from oemp_private.profiles where id=tid) then raise exception 'Compte indisponible.'; end if;
 insert into oemp_private.blocks values(uid,tid) on conflict do nothing;
 delete from oemp_private.friendships where a=lo and b=hi;
 else
 if not exists(select 1 from oemp_private.profiles p join auth.users u on u.id=p.id where p.id=tid and u.deleted_at is null and (u.banned_until is null or u.banned_until<now())) or exists(select 1 from oemp_private.blocks where (owner=uid and target=tid) or (owner=tid and target=uid)) then raise exception 'Compte indisponible.'; end if;
 select * into current_friend from oemp_private.friendships where a=lo and b=hi;
 if action='request' then
 if current_friend.status is null then insert into oemp_private.friendships values(lo,hi,uid,'pending');
 elsif current_friend.status='pending' and current_friend.requester<>uid then raise exception 'Une invitation de ce compte attend ta réponse.'; end if;
 elsif action='accept' then
 if current_friend.status is distinct from 'pending' or current_friend.requester=uid then raise exception 'Invitation reçue introuvable.'; end if;
 update oemp_private.friendships set status='accepted' where a=lo and b=hi;
 elsif action='remove' then delete from oemp_private.friendships where a=lo and b=hi;
 end if;
 end if;
 elsif action not in ('snapshot','search') then raise exception 'Action inconnue.';
 end if;
 if action='search' then
 q:=lower(ltrim(trim(coalesce(payload->>'query','')),'@'));
 if q !~ '^[a-z0-9][a-z0-9_]{2,23}$' then return '[]'::jsonb; end if;
 select coalesce(jsonb_agg(to_jsonb(r)),'[]') into result from (
 select p.id,p.username,p.display_name as name,coalesce(f.status,'none') friendship,coalesce(f.requester<>uid,false) incoming
 from oemp_private.profiles p join auth.users u on u.id=p.id
 left join oemp_private.friendships f on f.a=least(uid,p.id) and f.b=greatest(uid,p.id)
 where p.id<>uid and left(p.username,length(q))=q and u.deleted_at is null and (u.banned_until is null or u.banned_until<now())
 and not exists(select 1 from oemp_private.blocks where (owner=uid and target=p.id) or (owner=p.id and target=uid))
 order by p.username limit 20) r;
 return result;
 end if;
 return jsonb_build_object('profile',(select jsonb_build_object('username',username,'name',display_name) from oemp_private.profiles where id=uid),
 'people',coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'username',p.username,'name',p.display_name,'friendship',f.status,'incoming',f.requester<>uid)) from oemp_private.friendships f join oemp_private.profiles p on p.id=case when f.a=uid then f.b else f.a end join auth.users u on u.id=p.id where (f.a=uid or f.b=uid) and u.deleted_at is null and (u.banned_until is null or u.banned_until<now())),'[]'),
 'blocked',coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'username',p.username,'name',p.display_name)) from oemp_private.blocks b join oemp_private.profiles p on p.id=b.target where b.owner=uid),'[]'));
end $$;
revoke all on function oemp_private.social_action(text,jsonb) from public,anon;
grant execute on function oemp_private.social_action(text,jsonb) to authenticated;
create function public.oemp_social(action text,payload jsonb default '{}') returns jsonb language sql security invoker set search_path='' as $$ select oemp_private.social_action(action,payload); $$;
revoke all on function public.oemp_social(text,jsonb) from public,anon;
grant execute on function public.oemp_social(text,jsonb) to authenticated;
