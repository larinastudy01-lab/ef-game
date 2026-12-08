-- Isolated-fixture-only compatibility proof. No production application authorization.
-- PM can have multiple omission/selection error EVENTS per Trial. Preserve counts,
-- payloads and scores; retain nonnegative count checks, FK, unique and all RLS.
begin;
set local lock_timeout = '5s';
set local statement_timeout = '60s';
do $$
declare definition text;
begin
  if current_setting('p0b.environment', true) is distinct from 'isolated'
     or current_setting('p0b.project_ref', true) is distinct from 'native-concurrency-fixture'
     or current_database() !~ '^p0conc_[a-f0-9]{12}$' then
    raise exception 'Requires this task isolated fixture identity';
  end if;
  if not exists(select 1 from pg_class where oid='public.game_results'::regclass and relrowsecurity) then
    raise exception 'RLS must remain enabled';
  end if;
  select pg_get_constraintdef(oid) into definition from pg_constraint
    where conrelid='public.game_results'::regclass and conname='game_results_check2' and contype='c';
  if definition is null then
    -- Idempotent only if the independent nonnegative check still exists.
    null;
  elsif definition <> 'CHECK ((error_count <= total_trials))' then
    raise exception 'Unexpected error-count constraint; inspect catalog';
  end if;
  if not exists(select 1 from pg_constraint where conrelid='public.game_results'::regclass
    and contype='c' and convalidated and pg_get_constraintdef(oid)='CHECK ((error_count >= 0))') then
    raise exception 'Nonnegative error count check required';
  end if;
  if definition is not null then
    alter table public.game_results drop constraint game_results_check2;
  end if;
end $$;
commit;
