-- 머니코드 초기 스키마 (docs/implementation-plan.md §4, decisions.md D-04·D-06)
-- 원칙: 전 테이블 RLS 활성 + 정책 없음 → anon/authenticated 접근 불가. 서버(service_role)만 사용.

create extension if not exists citext;
create extension if not exists pgcrypto;

-- ─────────────────────────────────────────────────────────── leads
create table public.leads (
  id                   uuid primary key default gen_random_uuid(),
  name                 text not null check (char_length(name) between 1 and 20),
  email                citext not null,
  type_code            text not null check (type_code ~ '^[CR][DV][LH][BO]-[GW]$'),
  axis_scores          jsonb not null,
  age_confirmed        boolean not null check (age_confirmed),
  consent_privacy      boolean not null check (consent_privacy),
  consent_marketing    boolean not null default false,
  consent_at           timestamptz not null,
  consent_marketing_at timestamptz,
  consent_version      text not null,
  unsubscribed_at      timestamptz,
  utm_source           text,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  constraint marketing_at_matches check (consent_marketing = (consent_marketing_at is not null))
);
create unique index leads_email_key on public.leads (email);

-- ─────────────────────────────────────────────────────────── responses
create table public.responses (
  id               uuid primary key default gen_random_uuid(),
  public_id        text not null unique check (public_id ~ '^[A-Za-z0-9_-]{21}$'),
  lead_id          uuid references public.leads(id) on delete set null,
  answers          jsonb not null,
  type_code        text not null check (type_code ~ '^[CR][DV][LH][BO]-[GW]$'),
  axis_scores      jsonb not null,
  question_version text not null,
  utm_source       text,
  created_at       timestamptz not null default now()
);
create index responses_lead_id_idx on public.responses (lead_id);

-- ─────────────────────────────────────────────────────────── email_logs
create table public.email_logs (
  id                  uuid primary key default gen_random_uuid(),
  lead_id             uuid references public.leads(id) on delete set null,
  response_id         uuid references public.responses(id) on delete set null,
  kind                text not null check (kind in ('report', 'marketing')),
  attempt             smallint not null check (attempt between 1 and 10),
  status              text not null check (status in ('sent', 'failed', 'skipped')),
  provider_message_id text,
  error               text,
  created_at          timestamptz not null default now()
);
create index email_logs_lead_idx on public.email_logs (lead_id, created_at desc);

-- ─────────────────────────────────────────────────────────── rate_limit_events
create table public.rate_limit_events (
  id         bigint generated always as identity primary key,
  bucket     text not null check (bucket in ('submit_ip', 'report_ip', 'report_email')),
  key_hash   text not null check (char_length(key_hash) = 64),
  created_at timestamptz not null default now()
);
create index rate_limit_lookup_idx on public.rate_limit_events (bucket, key_hash, created_at desc);

-- ─────────────────────────────────────────────────────────── RLS (정책 없음 = 전면 차단)
alter table public.leads enable row level security;
alter table public.responses enable row level security;
alter table public.email_logs enable row level security;
alter table public.rate_limit_events enable row level security;

revoke all on public.leads, public.responses, public.email_logs, public.rate_limit_events from anon, authenticated;

-- ─────────────────────────────────────────────────────────── 함수
-- 요청 횟수 제한: 같은 키의 동시 요청을 직렬화(advisory lock)한 뒤 창 안의 횟수를 세고, 한도 안이면 기록 후 true
create function public.hit_rate_limit(p_bucket text, p_key_hash text, p_limit int, p_window interval)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count int;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_bucket || ':' || p_key_hash, 0));
  select count(*) into v_count
    from rate_limit_events
   where bucket = p_bucket and key_hash = p_key_hash and created_at > now() - p_window;
  if v_count >= p_limit then
    return false;
  end if;
  insert into rate_limit_events (bucket, key_hash) values (p_bucket, p_key_hash);
  return true;
end;
$$;

-- 리드 등록·갱신 + 결과 연결(D-06): 이메일 기준 upsert, 최신 유형으로 갱신, 응답은 누적.
-- 마케팅 동의는 '이번 제출의 선택'을 현재 상태로 본다: 체크 → 동의 시각 기록(기존 동의면 유지), 미체크 → 동의 해제.
create function public.upsert_lead_and_link(
  p_public_id text,
  p_name text,
  p_email citext,
  p_consent_marketing boolean,
  p_consent_version text,
  p_utm_source text
)
returns table (lead_id uuid, response_id uuid, type_code text)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_resp responses%rowtype;
  v_lead uuid;
begin
  select * into v_resp from responses where public_id = p_public_id;
  if not found then
    raise exception 'RESULT_NOT_FOUND' using errcode = 'P0002';
  end if;

  insert into leads as l (name, email, type_code, axis_scores, age_confirmed, consent_privacy,
                          consent_marketing, consent_at, consent_marketing_at, consent_version, utm_source)
  values (p_name, p_email, v_resp.type_code, v_resp.axis_scores, true, true,
          p_consent_marketing, now(), case when p_consent_marketing then now() end, p_consent_version,
          coalesce(p_utm_source, v_resp.utm_source))
  on conflict (email) do update set
    name                 = excluded.name,
    type_code            = excluded.type_code,
    axis_scores          = excluded.axis_scores,
    consent_at           = now(),
    consent_version      = excluded.consent_version,
    consent_marketing    = excluded.consent_marketing,
    consent_marketing_at = case when excluded.consent_marketing
                                then coalesce(l.consent_marketing_at, now()) end,
    unsubscribed_at      = case when excluded.consent_marketing then null else l.unsubscribed_at end,
    updated_at           = now()
  returning l.id into v_lead;

  update responses set lead_id = v_lead where id = v_resp.id;
  return query select v_lead, v_resp.id, v_resp.type_code;
end;
$$;

-- 수신거부: 마케팅 동의 해제 + 시각 기록 (리포트 등 거래성 메일과 무관)
create function public.unsubscribe_lead(p_lead_id uuid)
returns boolean
language sql
security definer
set search_path = public
as $$
  update leads
     set consent_marketing = false, consent_marketing_at = null,
         unsubscribed_at = coalesce(unsubscribed_at, now()), updated_at = now()
   where id = p_lead_id
  returning true;
$$;

revoke all on function public.hit_rate_limit(text, text, int, interval) from public, anon, authenticated;
revoke all on function public.upsert_lead_and_link(text, text, citext, boolean, text, text) from public, anon, authenticated;
revoke all on function public.unsubscribe_lead(uuid) from public, anon, authenticated;
grant execute on function public.hit_rate_limit(text, text, int, interval) to service_role;
grant execute on function public.upsert_lead_and_link(text, text, citext, boolean, text, text) to service_role;
grant execute on function public.unsubscribe_lead(uuid) to service_role;
grant select, insert, update on public.leads, public.responses, public.email_logs to service_role;
grant select, insert, delete on public.rate_limit_events to service_role;
