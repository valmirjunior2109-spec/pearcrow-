-- The Feedback button now also lives inside the signed-in app: accept 'app' as a section.
-- The earlier sections stay valid, so existing feedback is untouched.
alter table public.product_feedback drop constraint if exists product_feedback_area_check;
alter table public.product_feedback add constraint product_feedback_area_check
  check (area in ('home', 'app', 'check', 'report', 'fix', 'monitor', 'billing', 'founding', 'guides', 'other'));
