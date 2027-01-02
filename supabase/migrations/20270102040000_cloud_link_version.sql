-- The dashboard opens with a signed link. Raising this number cancels every link sent before; 0 keeps the links
-- already in customers' inboxes working.
alter table public.cloud_apps add column link_version integer not null default 0 check (link_version >= 0);
