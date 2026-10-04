begin;
insert into auth.users(id,email,email_confirmed_at) values
('00000000-0000-4000-8000-000000000001','social-a@example.invalid',now()),
('00000000-0000-4000-8000-000000000002','social-b@example.invalid',now()),
('00000000-0000-4000-8000-000000000003','social-c@example.invalid',now());
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
select public.oemp_social('save_profile','{"username":"Unique_A_Test","name":"A"}');
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
do $$ begin
 begin perform public.oemp_social('save_profile','{"username":"UNIQUE_A_TEST","name":"B"}');raise exception 'TEST duplicate allowed';exception when others then if sqlerrm<>'Ce pseudo est déjà utilisé.' then raise;end if;end;
end $$;
select public.oemp_social('save_profile','{"username":"unique_b_test","name":"B"}');
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000003',true);
select public.oemp_social('save_profile','{"username":"unique_c_test","name":"C"}');
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
do $$ begin
 begin perform public.oemp_social('request','{"id":"00000000-0000-4000-8000-000000000001"}');raise exception 'TEST self allowed';exception when others then if sqlerrm<>'Choisis un autre compte.' then raise;end if;end;
end $$;
select public.oemp_social('request','{"id":"00000000-0000-4000-8000-000000000002"}');
select public.oemp_social('request','{"id":"00000000-0000-4000-8000-000000000002"}');
do $$ begin
 begin perform public.oemp_social('accept','{"id":"00000000-0000-4000-8000-000000000002"}');raise exception 'TEST sender accepted';exception when others then if sqlerrm<>'Invitation reçue introuvable.' then raise;end if;end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
select public.oemp_social('accept','{"id":"00000000-0000-4000-8000-000000000001"}');
select public.oemp_social('block','{"id":"00000000-0000-4000-8000-000000000001"}');
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
do $$ begin
 if jsonb_array_length(public.oemp_social('search','{"query":"unique_b_test"}'))<>0 then raise exception 'TEST blocked searchable';end if;
 begin perform public.oemp_social('request','{"id":"00000000-0000-4000-8000-000000000002"}');raise exception 'TEST blocked request allowed';exception when others then if sqlerrm<>'Compte indisponible.' then raise;end if;end;
end $$;
reset role;
do $$ begin
 if exists(select 1 from oemp_private.friendships where a='00000000-0000-4000-8000-000000000001') then raise exception 'TEST block did not remove friendship';end if;
 if has_function_privilege('anon','public.oemp_social(text,jsonb)','execute') then raise exception 'TEST anonymous access';end if;
 if has_table_privilege('authenticated','oemp_private.profiles','select') then raise exception 'TEST table accessible';end if;
end $$;
rollback;
select 'social invariants passed; test accounts rolled back' as result;
