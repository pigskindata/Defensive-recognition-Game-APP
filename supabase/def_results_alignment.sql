-- Defensive Vision alignment tagging (Dec 28, 2026): own position last.
-- Additive only. The app already tries these columns and falls back to the
-- plain result row until this is applied, so applying it is safe any time.
alter table public.def_results add column if not exists own_position_correct boolean;
alter table public.def_results add column if not exists own_position_label text;
alter table public.def_results add column if not exists teammates_correct integer;
alter table public.def_results add column if not exists teammates_total integer;
