-- All-Subject Exam Centre results follow the learner too.
alter table public.learner_progress drop constraint if exists learner_progress_kind_check;
alter table public.learner_progress add constraint learner_progress_kind_check
  check (kind in ('jamb', 'plan', 'reading', 'mysteries', 'exams'));
