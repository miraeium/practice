-- 머니코드 초기 스키마 (docs/implementation-plan.md §4, decisions.md D-04·D-06·D-20 휴대폰 목적별 동의)
-- 원칙: 전 테이블 RLS 활성 + 정책 없음 → anon/authenticated 접근 불가. 서버(service_role)만 사용.

create extension if not exists citext;
create extension if not exists pgcrypto;

-- ─────────────────────────────────────────────────────────── leads
create table public.leads (
  id                   uuid primary key default gen_random_uuid(),
  name                 text not null check (char_length(name) between 1 and 20),
  email                citext,                                   -- 이메일 리포트 신청 시
  phone                text check (phone ~ '^01[016789][0-9]{7,8}$'), -- 숫자만, 예: 01012345678 (선택)
  type_code            text not null check (type_code ~ '^[CR][DV][LH][BO]-[GW]$'),
  axis_scores          jsonb not null,
  age_confirmed        boolean not null check (age_confirmed),
  consent_privacy      boolean not null check (consent_privacy),  -- (필수) 기본 수집·이용
  consent_at           timestamptz not null,
  consent_version      text not null,
  -- (선택) 이메일 마케팅
  consent_marketing    boolean not null default false,
  consent_marketing_at timestamptz,
  unsubscribed_at      timestamptz,
  -- (선택) 휴대폰: 목적별 동의 (D-20)
  consent_consult      boolean not null default false,          -- 1:1 재무상담 연락
  consent_consult_at   timestamptz,
  consent_sms_notice   boolean not null default false,          -- 서비스 알림 문자
  consent_sms_notice_at timestamptz,
  consent_sms_marketing boolean not null default false,         -- 문자 광고
  consent_sms_marketing_at timestamptz,
  sms_unsubscribed_at  timestamptz,
  utm_source           text,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  constraint contact_present check (email is not null or phone is not null),
  constraint marketing_at_matches check (consent_marketing = (consent_marketing_at is not null)),
  constraint consult_at_matches check (consent_consult = (consent_consult_at is not null)),
  constraint sms_notice_at_matches check (consent_sms_notice = (consent_sms_notice_at is not null)),
  constraint sms_marketing_at_matches check (consent_sms_marketing = (consent_sms_marketing_at is not null)),
  -- 번호를 저장하려면 목적 동의가 하나 이상 있어야 한다(목적 없는 수집 금지)
  constraint phone_has_purpose check (phone is null or consent_consult or consent_sms_notice or consent_sms_marketing),
  constraint purpose_needs_phone check (phone is not null or not (consent_consult or consent_sms_notice or consent_sms_marketing))
);
create unique index leads_email_key on public.leads (email) where email is not null;
create unique index leads_phone_key on public.leads (phone) where phone is not null;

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
  bucket     text not null check (bucket in ('submit_ip', 'report_ip', 'report_email', 'contact_ip', 'contact_phone')),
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

-- 리드 등록·갱신 + 결과 연결(D-06, D-20)
-- 찾는 순서: 이메일 → 휴대폰. 최신 유형으로 갱신하고 응답은 누적한다.
-- 각 선택 동의는 '이번 제출의 선택'을 현재 상태로 본다: 체크 → 기존 동의 시각 유지(없으면 지금), 미체크 → 해제.
-- 단, 이번 제출에 해당 연락처(이메일/번호)가 없으면 그 채널의 동의는 건드리지 않는다.
create function public.upsert_lead_and_link(
  p_public_id text,
  p_name text,
  p_email citext,
  p_phone text,
  p_consent_marketing boolean,
  p_consent_consult boolean,
  p_consent_sms_notice boolean,
  p_consent_sms_marketing boolean,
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
  v_lead leads%rowtype;
  v_found boolean := false;
  v_attempt int := 0;
begin
  if p_email is null and p_phone is null then
    raise exception 'CONTACT_REQUIRED' using errcode = '22023';
  end if;
  if p_phone is not null and not (p_consent_consult or p_consent_sms_notice or p_consent_sms_marketing) then
    raise exception 'PHONE_PURPOSE_REQUIRED' using errcode = '22023';
  end if;
  select * into v_resp from responses where public_id = p_public_id;
  if not found then
    raise exception 'RESULT_NOT_FOUND' using errcode = 'P0002';
  end if;

  loop
    v_attempt := v_attempt + 1;
    v_found := false;
    if p_email is not null then
      select * into v_lead from leads where email = p_email for update;
      v_found := found;
    end if;
    if not v_found and p_phone is not null then
      select * into v_lead from leads where phone = p_phone for update;
      v_found := found;
    end if;
    begin
      if v_found then
        update leads l set
          name       = p_name,
          email      = coalesce(p_email, l.email),
          phone      = coalesce(p_phone, l.phone),
          type_code  = v_resp.type_code,
          axis_scores = v_resp.axis_scores,
          consent_at = now(),
          consent_version = p_consent_version,
          consent_marketing    = case when p_email is null then l.consent_marketing else p_consent_marketing end,
          consent_marketing_at = case when p_email is null then l.consent_marketing_at
                                      when p_consent_marketing then coalesce(l.consent_marketing_at, now()) end,
          unsubscribed_at      = case when p_email is not null and p_consent_marketing then null else l.unsubscribed_at end,
          consent_consult      = case when p_phone is null then l.consent_consult else p_consent_consult end,
          consent_consult_at   = case when p_phone is null then l.consent_consult_at
                                      when p_consent_consult then coalesce(l.consent_consult_at, now()) end,
          consent_sms_notice   = case when p_phone is null then l.consent_sms_notice else p_consent_sms_notice end,
          consent_sms_notice_at = case when p_phone is null then l.consent_sms_notice_at
                                      when p_consent_sms_notice then coalesce(l.consent_sms_notice_at, now()) end,
          consent_sms_marketing = case when p_phone is null then l.consent_sms_marketing else p_consent_sms_marketing end,
          consent_sms_marketing_at = case when p_phone is null then l.consent_sms_marketing_at
                                      when p_consent_sms_marketing then coalesce(l.consent_sms_marketing_at, now()) end,
          sms_unsubscribed_at  = case when p_phone is not null and p_consent_sms_marketing then null else l.sms_unsubscribed_at end,
          updated_at = now()
        where l.id = v_lead.id
        returning * into v_lead;
      else
        insert into leads (name, email, phone, type_code, axis_scores, age_confirmed, consent_privacy, consent_at, consent_version,
                           consent_marketing, consent_marketing_at,
                           consent_consult, consent_consult_at, consent_sms_notice, consent_sms_notice_at,
                           consent_sms_marketing, consent_sms_marketing_at, utm_source)
        values (p_name, p_email, p_phone, v_resp.type_code, v_resp.axis_scores, true, true, now(), p_consent_version,
                coalesce(p_consent_marketing, false) and p_email is not null,
                case when p_consent_marketing and p_email is not null then now() end,
                coalesce(p_consent_consult, false) and p_phone is not null,
                case when p_consent_consult and p_phone is not null then now() end,
                coalesce(p_consent_sms_notice, false) and p_phone is not null,
                case when p_consent_sms_notice and p_phone is not null then now() end,
                coalesce(p_consent_sms_marketing, false) and p_phone is not null,
                case when p_consent_sms_marketing and p_phone is not null then now() end,
                coalesce(p_utm_source, v_resp.utm_source))
        returning * into v_lead;
      end if;
      exit;
    exception when unique_violation then
      if v_attempt >= 2 then raise; end if;  -- 동시 제출 경합 시 한 번 더 조회 후 갱신
    end;
  end loop;

  update responses set lead_id = v_lead.id where id = v_resp.id;
  return query select v_lead.id, v_resp.id, v_resp.type_code;
end;
$$;

-- 수신거부: 채널별 광고 동의 해제 + 시각 기록 (리포트·서비스 알림 같은 거래성 메시지와 무관)
create function public.unsubscribe_lead(p_lead_id uuid, p_channel text default 'email')
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_channel = 'email' then
    update leads set consent_marketing = false, consent_marketing_at = null,
                     unsubscribed_at = coalesce(unsubscribed_at, now()), updated_at = now()
     where id = p_lead_id;
  elsif p_channel = 'sms' then
    -- 번호를 쓸 목적이 하나도 남지 않으면 번호도 지운다(목적 없는 보관 금지).
    -- 그 결과 연락처가 전혀 남지 않으면 리드 자체를 삭제한다(진단 결과는 익명으로 남음).
    delete from leads
     where id = p_lead_id and email is null and not (consent_consult or consent_sms_notice);
    if found then
      return true;
    end if;
    update leads set consent_sms_marketing = false, consent_sms_marketing_at = null,
                     sms_unsubscribed_at = coalesce(sms_unsubscribed_at, now()),
                     phone = case when consent_consult or consent_sms_notice then phone end,
                     updated_at = now()
     where id = p_lead_id;
  else
    raise exception 'BAD_CHANNEL' using errcode = '22023';
  end if;
  return found;
end;
$$;

revoke all on function public.hit_rate_limit(text, text, int, interval) from public, anon, authenticated;
revoke all on function public.upsert_lead_and_link(text, text, citext, text, boolean, boolean, boolean, boolean, text, text) from public, anon, authenticated;
revoke all on function public.unsubscribe_lead(uuid, text) from public, anon, authenticated;
grant execute on function public.hit_rate_limit(text, text, int, interval) to service_role;
grant execute on function public.upsert_lead_and_link(text, text, citext, text, boolean, boolean, boolean, boolean, text, text) to service_role;
grant execute on function public.unsubscribe_lead(uuid, text) to service_role;
grant select, insert, update on public.leads, public.responses, public.email_logs to service_role;
grant select, insert, delete on public.rate_limit_events to service_role;

-- Supabase API(PostgREST)가 새 표·함수를 바로 인식하도록 스키마 캐시 새로고침
notify pgrst, 'reload schema';
