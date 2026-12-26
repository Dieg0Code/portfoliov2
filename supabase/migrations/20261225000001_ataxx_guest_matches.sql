-- Keep the games of people who play without signing the board.
--
-- A guest's game has no player and carries nothing that identifies them. The
-- random id the browser made for it is what lets them claim it by signing later.

alter table public.ataxx_matches
  alter column player_id drop not null;

comment on column public.ataxx_matches.player_id is
  'Null for a game played without an account.';

-- Claiming a game is the only update the server ever makes.
grant update (player_id) on table public.ataxx_matches to service_role;
