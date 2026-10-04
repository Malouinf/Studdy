-- Applied to Appli_lycée: retire demo APIs without deleting accounts.
begin;
update oemp_private.dev_settings set enabled=false;
delete from oemp_private.live_locations;
revoke execute on function public.oemp_dev(text,jsonb), public.oemp_live(text,jsonb),
 oemp_private.dev_action(text,jsonb), oemp_private.live_action(text,jsonb)
 from public, anon, authenticated;
commit;
