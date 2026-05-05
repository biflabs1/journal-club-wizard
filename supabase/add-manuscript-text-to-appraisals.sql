-- Persist raw manuscript text with each appraisal so resumed coaching
-- remains grounded in manuscript context after reloads.
alter table if exists public.appraisals
add column if not exists manuscript_text text;
