-- Website enquiries (20 Nov 2026)
-- The public website's "Request a site survey" form used to open the
-- visitor's email app or WhatsApp, so most enquiries were never seen. Every
-- enquiry is now saved here through one validating function that the
-- anonymous role may call; visitors never read anything back. Admins and
-- operations/senior managers (sdc_private.is_operator) list and move
-- enquiries; every change is written to website_enquiry_events. Enquiries
-- are kept for 24 months unless they were won (DPDP Act 2023).

create table public.website_enquiries (
 id uuid not null default gen_random_uuid(), tenant_id uuid not null references public.tenants(id),
 reference_code text not null unique check(reference_code ~ '^SDC-ENQ-[A-Z0-9]{6}$'),
 name text not null check(length(name) between 2 and 100),
 -- +91XXXXXXXXXX for Indian mobiles; landlines and other numbers as typed.
 phone text not null check(length(phone) between 6 and 20 and phone ~ '^\+?[0-9][0-9 -]*[0-9]$'),
 organisation text not null check(length(organisation) between 2 and 100),
 service text not null check(service in ('security','facility-management','housekeeping','manpower','payroll-compliance','multiple')),
 headcount text not null check(headcount in ('1-5','6-20','21-50','50+','unsure')),
 location text not null check(length(location) between 2 and 120),
 message text not null default '' check(length(message)<=1000),
 page text not null default '' check(length(page)<=300),
 utm_source text not null default '' check(length(utm_source)<=100),
 utm_medium text not null default '' check(length(utm_medium)<=100),
 utm_campaign text not null default '' check(length(utm_campaign)<=100),
 referrer text not null default '' check(length(referrer)<=500),
 status text not null default 'new' check(status in ('new','contacted','survey_booked','quoted','won','lost','spam')),
 duplicate_of uuid,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 retention_until timestamptz not null default (now()+interval '24 months'),
 primary key(tenant_id,id), unique(id),
 foreign key(tenant_id,duplicate_of) references public.website_enquiries(tenant_id,id) on delete set null (duplicate_of)
);
create index website_enquiries_list on public.website_enquiries(tenant_id,created_at desc,id);
create index website_enquiries_status on public.website_enquiries(tenant_id,status,created_at desc);
create index website_enquiries_phone on public.website_enquiries(tenant_id,phone,created_at desc);
create index website_enquiries_duplicate on public.website_enquiries(tenant_id,duplicate_of);
create index website_enquiries_retention on public.website_enquiries(retention_until) where status<>'won';

create table public.website_enquiry_events (
 id uuid primary key default gen_random_uuid(), tenant_id uuid not null, enquiry_id uuid not null,
 actor_user_id uuid, actor_name text not null default '',
 action text not null check(action in ('submitted','status_changed','note')),
 from_status text, to_status text, note text not null default '' check(length(note)<=1000),
 created_at timestamptz not null default now(),
 foreign key(tenant_id,enquiry_id) references public.website_enquiries(tenant_id,id) on delete cascade
);
create index website_enquiry_events_enquiry on public.website_enquiry_events(tenant_id,enquiry_id,created_at);

-- Optional extra gate: when a row exists for a workspace, submissions must
-- carry the matching token (ENQUIRY_GATE_TOKEN on the server), so the public
-- function cannot be called directly around the web route's checks.
create table sdc_private.enquiry_gates (
 tenant_id uuid primary key references public.tenants(id), token_hash text not null, created_at timestamptz not null default now()
);
revoke all on sdc_private.enquiry_gates from public,anon,authenticated;

alter table public.website_enquiries enable row level security;
alter table public.website_enquiry_events enable row level security;
create policy website_enquiries_read on public.website_enquiries for select to authenticated using(sdc_private.is_operator(tenant_id));
create policy website_enquiry_events_read on public.website_enquiry_events for select to authenticated using(sdc_private.is_operator(tenant_id));
-- Enquiries and events change only through the functions below.
revoke all on public.website_enquiries,public.website_enquiry_events from public,anon,authenticated;
grant select on public.website_enquiries,public.website_enquiry_events to authenticated;

-- Public submission. Validates every field again (the web route validates
-- first), flags repeat phone numbers, throttles, audits and alerts managers
-- in-app. Returns only the reference code.
create function public.website_submit_enquiry(p_tenant uuid,p_payload jsonb,p_gate text default '') returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 enq_id uuid=gen_random_uuid(); ref text; prior uuid; n integer; attempt integer=0;
 alphabet text='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
 v_name text; v_phone text; v_digits text; v_org text; v_service text; v_headcount text; v_location text; v_message text;
 v_page text; v_src text; v_medium text; v_campaign text; v_referrer text; v_service_label text;
begin
 if p_payload is null or jsonb_typeof(p_payload)<>'object' then raise exception 'Invalid enquiry' using errcode='22023';end if;
 if not exists(select 1 from public.tenants where id=p_tenant) then raise exception 'Invalid enquiry' using errcode='22023';end if;
 if exists(select 1 from sdc_private.enquiry_gates g where g.tenant_id=p_tenant) and not exists(select 1 from sdc_private.enquiry_gates g where g.tenant_id=p_tenant and g.token_hash=encode(sha256(convert_to(coalesce(p_gate,''),'UTF8')),'hex')) then raise exception 'Submission not authorised' using errcode='42501';end if;

 v_name=btrim(regexp_replace(coalesce(p_payload->>'name',''),'\s+',' ','g'));
 if length(v_name) not between 2 and 100 or v_name ~ '[<>{}\[\]\\|`~^=]' or v_name ~ '[[:cntrl:]]' then raise exception 'Enter your name' using errcode='22023';end if;

 -- Phone: digits, +, spaces and dashes only. Indian mobiles (with or without
 -- +91, 91 or 0) become +91XXXXXXXXXX; other numbers are kept as typed.
 v_phone=btrim(regexp_replace(coalesce(p_payload->>'phone',''),'\s+',' ','g'));
 if v_phone !~ '^\+?[0-9 -]{6,20}$' or length(v_phone)>20 then raise exception 'Enter a valid phone number' using errcode='22023';end if;
 v_digits=regexp_replace(v_phone,'\D','','g');
 if length(v_digits)=12 and v_digits like '91%' then v_digits=substr(v_digits,3);
 elsif length(v_digits)=11 and v_digits like '0%' then v_digits=substr(v_digits,2);
 end if;
 if v_digits ~ '^[6-9][0-9]{9}$' then v_phone='+91'||v_digits;
 elsif length(regexp_replace(v_phone,'\D','','g')) not between 6 and 15 or v_phone !~ '^\+?[0-9][0-9 -]*[0-9]$' then raise exception 'Enter a valid phone number' using errcode='22023';
 end if;

 v_org=btrim(regexp_replace(coalesce(p_payload->>'organisation',''),'\s+',' ','g'));
 if length(v_org) not between 2 and 100 or v_org ~ '[<>]' or v_org ~ '[[:cntrl:]]' then raise exception 'Enter your company or property' using errcode='22023';end if;
 v_service=coalesce(p_payload->>'service','');
 if v_service not in ('security','facility-management','housekeeping','manpower','payroll-compliance','multiple') then raise exception 'Choose a service' using errcode='22023';end if;
 v_headcount=coalesce(p_payload->>'headcount','');
 if v_headcount not in ('1-5','6-20','21-50','50+','unsure') then raise exception 'Choose a headcount range' using errcode='22023';end if;
 v_location=btrim(regexp_replace(coalesce(p_payload->>'location',''),'\s+',' ','g'));
 if length(v_location) not between 2 and 120 or v_location ~ '[<>]' or v_location ~ '[[:cntrl:]]' then raise exception 'Enter the site location' using errcode='22023';end if;
 v_message=btrim(coalesce(p_payload->>'message',''));
 if length(v_message)>1000 or v_message ~ '[\x01-\x08\x0b\x0c\x0e-\x1f\x7f]' then raise exception 'Keep the message under 1000 characters' using errcode='22023';end if;

 -- Where the enquiry came from. Optional; the web route trims these first.
 v_page=btrim(coalesce(p_payload->>'page',''));
 v_src=btrim(coalesce(p_payload->>'utm_source',''));
 v_medium=btrim(coalesce(p_payload->>'utm_medium',''));
 v_campaign=btrim(coalesce(p_payload->>'utm_campaign',''));
 v_referrer=btrim(coalesce(p_payload->>'referrer',''));
 if length(v_page)>300 or (v_page<>'' and v_page !~ '^/') or length(v_src)>100 or length(v_medium)>100 or length(v_campaign)>100 or length(v_referrer)>500 or (v_referrer<>'' and v_referrer !~* '^https?://')
  or (v_page||v_src||v_medium||v_campaign||v_referrer) ~ '[[:cntrl:]]' then raise exception 'Invalid enquiry source' using errcode='22023';end if;

 -- Throttles: per phone (5 per 24 hours) and per workspace (100 per hour).
 perform pg_advisory_xact_lock(hashtextextended('enquiry:'||p_tenant::text||v_phone,0));
 select count(*) into n from public.website_enquiries where tenant_id=p_tenant and phone=v_phone and created_at>now()-interval '24 hours';
 if n>=5 then raise exception 'We already have your enquiry. We will call you soon.' using errcode='P0001', hint='throttled';end if;
 select count(*) into n from public.website_enquiries where tenant_id=p_tenant and created_at>now()-interval '1 hour';
 if n>=100 then raise exception 'We are receiving many enquiries. Please try again in an hour, or call us.' using errcode='P0001', hint='throttled';end if;

 select id into prior from public.website_enquiries where tenant_id=p_tenant and phone=v_phone order by created_at desc limit 1;
 loop
  attempt=attempt+1;
  ref='SDC-ENQ-'||(select string_agg(substr(alphabet,1+floor(random()*length(alphabet))::integer,1),'') from generate_series(1,6));
  exit when not exists(select 1 from public.website_enquiries where reference_code=ref);
  if attempt>10 then raise exception 'Please try again' using errcode='40001';end if;
 end loop;

 insert into public.website_enquiries(id,tenant_id,reference_code,name,phone,organisation,service,headcount,location,message,page,utm_source,utm_medium,utm_campaign,referrer,duplicate_of)
 values(enq_id,p_tenant,ref,v_name,v_phone,v_org,v_service,v_headcount,v_location,v_message,v_page,v_src,v_medium,v_campaign,v_referrer,prior);

 insert into public.website_enquiry_events(tenant_id,enquiry_id,action,to_status,note)
 values(p_tenant,enq_id,'submitted','new',case when prior is not null then 'Same phone number sent an enquiry before.' else '' end);

 -- In-app alert for administrators and managers (the notification bell).
 v_service_label=case v_service when 'security' then 'Security services' when 'facility-management' then 'Facility management' when 'housekeeping' then 'Housekeeping'
  when 'manpower' then 'Manpower supply' when 'payroll-compliance' then 'Payroll & compliance' else 'More than one service' end;
 insert into public.workforce_notifications(tenant_id,membership_id,title,body,href,dedupe_key)
 select p_tenant,m.id,'New website enquiry',left(v_name||' · '||v_org||' · '||v_service_label||' · '||v_location||case when prior is not null then ' · enquired before' else '' end,500),'/enquiries?id='||enq_id,'enquiry:'||enq_id
 from public.memberships m where m.tenant_id=p_tenant and m.active and m.role in ('admin','operations_manager','senior_manager')
 on conflict(tenant_id,membership_id,dedupe_key) where dedupe_key is not null do nothing;

 return jsonb_build_object('reference',ref);
end $$;
revoke all on function public.website_submit_enquiry(uuid,jsonb,text) from public;
grant execute on function public.website_submit_enquiry(uuid,jsonb,text) to anon,authenticated;

-- Staff list, newest first, optionally by status or a search for a name,
-- organisation, reference or phone digits. Plain substring matching
-- (strpos), so search text cannot act as a LIKE pattern.
create function public.website_list_enquiries(p_tenant uuid,p_status text default '',p_search text default '',p_offset integer default 0,p_limit integer default 50) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare q text=lower(left(btrim(coalesce(p_search,'')),60)); digits text; lim integer=least(greatest(coalesce(p_limit,50),1),100); off integer=least(greatest(coalesce(p_offset,0),0),100000); result jsonb;
begin
 if auth.uid() is null or not sdc_private.is_operator(p_tenant) then raise exception 'Your role does not allow this action' using errcode='42501';end if;
 if coalesce(p_status,'')<>'' and p_status not in ('new','contacted','survey_booked','quoted','won','lost','spam') then raise exception 'Choose a valid status';end if;
 digits=regexp_replace(q,'\D','','g');
 if length(digits)>10 then digits=right(digits,10);end if;
 with f as (
  select e.* from public.website_enquiries e
  where e.tenant_id=p_tenant and (coalesce(p_status,'')='' or e.status=p_status)
   and (q='' or (length(digits)>=4 and strpos(regexp_replace(e.phone,'\D','','g'),digits)>0)
        or (length(digits)<4 and (strpos(lower(e.name),q)>0 or strpos(lower(e.organisation),q)>0 or strpos(lower(e.reference_code),q)>0 or strpos(lower(e.location),q)>0)))
 )
 select jsonb_build_object(
  'rows',coalesce((select jsonb_agg(to_jsonb(x) order by x.created_at desc,x.id) from (select * from f order by created_at desc,id limit lim offset off) x),'[]'::jsonb),
  'total',(select count(*) from f),
  'new_count',(select count(*) from public.website_enquiries where tenant_id=p_tenant and status='new')
 ) into result;
 return result;
end $$;

-- One enquiry with its history and other enquiries from the same phone.
create function public.website_get_enquiry(p_tenant uuid,p_enquiry uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare e public.website_enquiries;
begin
 if auth.uid() is null or not sdc_private.is_operator(p_tenant) then raise exception 'Your role does not allow this action' using errcode='42501';end if;
 select * into e from public.website_enquiries where tenant_id=p_tenant and id=p_enquiry;
 if not found then raise exception 'Enquiry not found' using errcode='P0002';end if;
 return jsonb_build_object(
  'record',to_jsonb(e),
  'events',coalesce((select jsonb_agg(jsonb_build_object('id',v.id,'action',v.action,'from_status',v.from_status,'to_status',v.to_status,'note',v.note,'actor_name',v.actor_name,'created_at',v.created_at) order by v.created_at desc) from public.website_enquiry_events v where v.tenant_id=p_tenant and v.enquiry_id=p_enquiry),'[]'::jsonb),
  'related',coalesce((select jsonb_agg(jsonb_build_object('id',r.id,'reference_code',r.reference_code,'service',r.service,'status',r.status,'created_at',r.created_at) order by r.created_at desc) from (select * from public.website_enquiries where tenant_id=p_tenant and phone=e.phone and id<>e.id order by created_at desc limit 10) r),'[]'::jsonb)
 );
end $$;

-- Staff move an enquiry between statuses, or add a note, with an audit event.
create function public.website_set_enquiry_status(p_tenant uuid,p_enquiry uuid,p_status text,p_note text default '') returns jsonb
language plpgsql security definer set search_path='' as $$
declare e public.website_enquiries;
begin
 if auth.uid() is null or not sdc_private.is_operator(p_tenant) then raise exception 'Your role does not allow this action' using errcode='42501';end if;
 if p_status not in ('new','contacted','survey_booked','quoted','won','lost','spam') then raise exception 'Choose a valid status';end if;
 if length(coalesce(p_note,''))>1000 then raise exception 'Keep the note under 1000 characters';end if;
 select * into e from public.website_enquiries where tenant_id=p_tenant and id=p_enquiry for update;
 if not found then raise exception 'Enquiry not found' using errcode='P0002';end if;
 if e.status=p_status then
  if btrim(coalesce(p_note,''))='' then raise exception 'Choose a different status or add a note';end if;
  insert into public.website_enquiry_events(tenant_id,enquiry_id,actor_user_id,actor_name,action,note) values(p_tenant,p_enquiry,auth.uid(),sdc_private.careers_actor_name(p_tenant),'note',btrim(p_note));
 else
  update public.website_enquiries set status=p_status,updated_at=now() where tenant_id=p_tenant and id=p_enquiry;
  insert into public.website_enquiry_events(tenant_id,enquiry_id,actor_user_id,actor_name,action,from_status,to_status,note) values(p_tenant,p_enquiry,auth.uid(),sdc_private.careers_actor_name(p_tenant),'status_changed',e.status,p_status,btrim(coalesce(p_note,'')));
 end if;
 return jsonb_build_object('status',p_status);
end $$;
revoke all on function public.website_list_enquiries(uuid,text,text,integer,integer),public.website_get_enquiry(uuid,uuid),public.website_set_enquiry_status(uuid,uuid,text,text) from public,anon,authenticated;
grant execute on function public.website_list_enquiries(uuid,text,text,integer,integer),public.website_get_enquiry(uuid,uuid),public.website_set_enquiry_status(uuid,uuid,text,text) to authenticated;

-- Retention: enquiries past retention_until (24 months) that were not won
-- are deleted with their events and alerts.
create function sdc_private.website_enquiries_retention() returns integer language plpgsql security definer set search_path='' as $$
declare n integer;
begin
 delete from public.notification_deliveries d using public.workforce_notifications w, public.website_enquiries e
 where d.notification_id=w.id and w.dedupe_key='enquiry:'||e.id and w.tenant_id=e.tenant_id and e.retention_until<now() and e.status<>'won';
 delete from public.workforce_notifications w using public.website_enquiries e
 where w.dedupe_key='enquiry:'||e.id and w.tenant_id=e.tenant_id and e.retention_until<now() and e.status<>'won';
 delete from public.website_enquiries where retention_until<now() and status<>'won';
 get diagnostics n=row_count;
 return n;
end $$;
revoke all on function sdc_private.website_enquiries_retention() from public,anon,authenticated;

do $$begin
 if exists(select 1 from pg_available_extensions where name='pg_cron') then
  create extension if not exists pg_cron;
  perform cron.schedule('sdc-enquiries-retention','35 21 * * *','select sdc_private.website_enquiries_retention()');
 end if;
end $$;
