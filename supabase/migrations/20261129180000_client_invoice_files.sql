-- Clients see invoice files that SDC uploads. Figures generated from attendance stay internal.
alter table public.foundation_documents drop constraint foundation_documents_category_check;
alter table public.foundation_documents add constraint foundation_documents_category_check check(category in ('contract','floor_plan','sop','invoice'));
alter table public.foundation_documents add column billing_month date;
alter table public.foundation_documents add constraint foundation_documents_invoice_shape check(
 category<>'invoice' or (site_id is null and billing_month is not null and extract(day from billing_month)=1));

-- Finance staff, plus client users whose access covers the whole client. Site-scoped people never see invoices.
create function sdc_private.can_invoice_file(t uuid,c uuid) returns boolean language sql stable security definer set search_path='' as $$
 select sdc_private.is_operator(t) or sdc_private.is_hr(t) or exists(
 select 1 from public.memberships m join public.member_scopes g on g.tenant_id=m.tenant_id and g.membership_id=m.id
 where m.tenant_id=t and m.user_id=auth.uid() and m.active and m.role='client_user' and g.client_id=c)
$$;
revoke all on function sdc_private.can_invoice_file(uuid,uuid) from public,anon;
grant execute on function sdc_private.can_invoice_file(uuid,uuid) to authenticated;

create policy invoice_file_read on public.foundation_documents for select to authenticated
 using(category='invoice' and deleted_at is null and sdc_private.can_invoice_file(tenant_id,client_id));
create policy invoice_file_hr_read on public.foundation_documents for select to authenticated
 using(category='invoice' and sdc_private.is_hr(tenant_id));
create policy sdc_invoice_file_insert on storage.objects for insert to authenticated
 with check(bucket_id='sdc-foundation' and sdc_private.is_hr((storage.foldername(name))[1]::uuid));
create policy sdc_invoice_orphan_remove on storage.objects for delete to authenticated using(
 bucket_id='sdc-foundation' and sdc_private.is_hr((storage.foldername(name))[1]::uuid)
 and not exists(select 1 from public.foundation_documents d where d.object_path=name));

create or replace function sdc_private.document_visible(t uuid,d uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.foundation_documents x where x.tenant_id=t and x.id=d and x.deleted_at is null and
 (sdc_private.is_operator(t)
 or (x.category='invoice' and sdc_private.can_invoice_file(t,x.client_id))
 or (x.site_id is not null and x.category not in ('contract','invoice') and sdc_private.can_site(t,x.site_id))))
$$;

-- Generated invoices and their receipts are for SDC staff only.
drop policy invoice_read on public.billing_invoices;
create policy invoice_read on public.billing_invoices for select to authenticated
 using(sdc_private.is_hr(tenant_id) or sdc_private.is_operator(tenant_id));

-- What a client may know about the guards rostered at their sites: name, code and valid certificates.
create function public.client_guard_training(p_tenant uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null or not sdc_private.foundation_member(p_tenant) then raise exception 'Access denied' using errcode='42501';end if;
 return coalesce((select jsonb_agg(to_jsonb(x) order by x.site_name,x.full_name) from(
  select distinct e.id,e.full_name,e.employee_code,s.id as site_id,s.name as site_name,
  coalesce((select jsonb_agg(jsonb_build_object('title',c.title,'expires_on',a.expires_on) order by c.title) from public.training_awards a join public.training_courses c on c.tenant_id=a.tenant_id and c.id=a.course_id where a.tenant_id=p_tenant and a.employee_id=e.id and a.revoked_at is null and a.deleted_at is null and (a.expires_on is null or a.expires_on>=(now() at time zone 'Asia/Kolkata')::date)),'[]') as certificates
  from public.roster_live r join public.employees e on e.tenant_id=r.tenant_id and e.id=r.employee_id join public.sites s on s.tenant_id=r.tenant_id and s.id=r.site_id
  where r.tenant_id=p_tenant and r.deleted_at is null and r.status='published' and r.work_date between (now() at time zone 'Asia/Kolkata')::date-14 and (now() at time zone 'Asia/Kolkata')::date+14
  and sdc_private.can_site(p_tenant,r.site_id)) x),'[]');
end $$;
revoke all on function public.client_guard_training(uuid) from public,anon,authenticated;
grant execute on function public.client_guard_training(uuid) to authenticated;

-- Upload and removal run through checked functions so HR & payroll can use them without wider client write access.
create function public.invoice_file_add(p_tenant uuid,p_id uuid,p_client uuid,p_month date,p_name text,p_mime text,p_size integer,p_path text) returns uuid language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or not (sdc_private.is_operator(p_tenant) or sdc_private.is_hr(p_tenant)) then raise exception 'Access denied' using errcode='42501';end if;
 if p_mime not in ('application/pdf','image/png','image/jpeg') or length(trim(p_name))<1 or p_path not like p_tenant::text||'/'||p_id::text||'/%' then raise exception 'Invalid invoice file';end if;
 insert into public.foundation_documents(id,tenant_id,client_id,category,billing_month,file_name,mime_type,size_bytes,object_path) values(p_id,p_tenant,p_client,'invoice',date_trunc('month',p_month)::date,left(p_name,150),p_mime,p_size,p_path);
 return p_id;
end $$;
create function public.invoice_file_remove(p_tenant uuid,p_id uuid,p_version integer) returns boolean language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or not (sdc_private.is_operator(p_tenant) or sdc_private.is_hr(p_tenant)) then raise exception 'Access denied' using errcode='42501';end if;
 update public.foundation_documents set deleted_at=now(),row_version=p_version+1 where tenant_id=p_tenant and id=p_id and category='invoice' and row_version=p_version and deleted_at is null;
 return found;
end $$;
revoke all on function public.invoice_file_add(uuid,uuid,uuid,date,text,text,integer,text),public.invoice_file_remove(uuid,uuid,integer) from public,anon,authenticated;
grant execute on function public.invoice_file_add(uuid,uuid,uuid,date,text,text,integer,text),public.invoice_file_remove(uuid,uuid,integer) to authenticated;
