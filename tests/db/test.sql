-- 실패하면 예외로 중단된다 (ON_ERROR_STOP)
\set QUIET on

-- 1) anon은 어떤 테이블도 읽거나 쓸 수 없다
set role anon;
do $$ begin
  begin perform 1 from public.leads; raise exception 'anon read leads'; exception when insufficient_privilege then null; end;
  begin insert into public.responses(public_id, answers, type_code, axis_scores, question_version)
        values ('aaaaaaaaaaaaaaaaaaaaa', '{}', 'CDLB-G', '{}', '1'); raise exception 'anon insert';
  exception when insufficient_privilege then null; end;
  begin perform public.hit_rate_limit('submit_ip', repeat('a',64), 5, '1 hour'); raise exception 'anon rpc';
  exception when insufficient_privilege then null; end;
end $$;
reset role;

-- 2) service_role: 결과 저장 → 리드 연결 → 재제출(D-06) → 수신거부
set role service_role;
insert into public.responses(public_id, answers, type_code, axis_scores, question_version)
values ('AAAAAAAAAAAAAAAAAAAA1', '{"q01":"A"}', 'CVHO-G', '{"info":{}}', '1.0.0'),
       ('AAAAAAAAAAAAAAAAAAAA2', '{"q01":"B"}', 'RDLB-W', '{"info":{}}', '1.0.0');

do $$
declare r record; l record;
begin
  -- 이메일 신청(마케팅 동의 O, 번호 없음)
  select * into r from public.upsert_lead_and_link('AAAAAAAAAAAAAAAAAAAA1', '김머니', 'Money@Example.com', null, true, false, false, false, 'v1', 'insta');
  select * into l from public.leads where id = r.lead_id;
  assert l.type_code = 'CVHO-G' and l.consent_marketing and l.consent_marketing_at is not null, 'first lead';
  assert l.phone is null and not l.consent_consult, 'no phone consents without phone';
  assert (select lead_id from public.responses where public_id = 'AAAAAAAAAAAAAAAAAAAA1') = r.lead_id, 'linked';

  -- 같은 이메일(대소문자 무시) 재제출 + 번호·상담 동의 추가, 마케팅 미체크 → 같은 리드 갱신
  select * into r from public.upsert_lead_and_link('AAAAAAAAAAAAAAAAAAAA2', '김머니', 'money@example.com', '01012345678', false, true, true, false, 'v1', null);
  select * into l from public.leads where id = r.lead_id;
  assert (select count(*) from public.leads) = 1, 'single lead per email';
  assert l.type_code = 'RDLB-W' and not l.consent_marketing and l.consent_marketing_at is null, 'resubmit';
  assert l.phone = '01012345678' and l.consent_consult and l.consent_sms_notice and not l.consent_sms_marketing, 'phone consents';
  assert (select count(*) from public.responses where lead_id = r.lead_id) = 2, 'responses accumulate';

  -- 테스트 링크: 이메일 없이 번호만 → 기존 리드(번호로 찾음) 갱신, 이메일 채널 동의는 그대로
  update public.leads set consent_marketing = true, consent_marketing_at = now() where id = r.lead_id;
  select * into r from public.upsert_lead_and_link('AAAAAAAAAAAAAAAAAAAA1', '김머니', null, '01012345678', false, false, false, true, 'v1', null);
  select * into l from public.leads where id = r.lead_id;
  assert (select count(*) from public.leads) = 1, 'found by phone';
  assert l.consent_marketing, 'email consent untouched when no email given';
  assert l.consent_sms_marketing and not l.consent_consult and l.consent_consult_at is null, 'sms consents replaced';

  -- 번호만 있는 새 리드
  select * into r from public.upsert_lead_and_link('AAAAAAAAAAAAAAAAAAAA2', '이저축', null, '01098765432', false, true, false, false, 'v1', null);
  assert (select email is null and consent_consult from public.leads where id = r.lead_id), 'phone-only lead';

  -- 연락처 없이 제출은 거부, 없는 결과는 거부
  begin perform public.upsert_lead_and_link('AAAAAAAAAAAAAAAAAAAA1', 'x', null, null, false, false, false, false, 'v1', null); assert false, 'contact';
  exception when invalid_parameter_value then null; end;
  begin perform public.upsert_lead_and_link('ZZZZZZZZZZZZZZZZZZZZZ', 'x', 'x@x.com', null, false, false, false, false, 'v1', null); assert false, 'missing';
  exception when no_data_found then null; end;

  -- 채널별 수신거부
  assert public.unsubscribe_lead(r.lead_id, 'sms'), 'sms unsubscribe returns';
  select * into l from public.leads where email = 'money@example.com';
  assert public.unsubscribe_lead(l.id, 'email'), 'email unsubscribe';
  assert public.unsubscribe_lead(l.id, 'sms'), 'sms unsubscribe';
  select * into l from public.leads where id = l.id;
  assert not l.consent_marketing and l.unsubscribed_at is not null, 'email unsubscribed';
  assert not l.consent_sms_marketing and l.sms_unsubscribed_at is not null, 'sms unsubscribed';
  -- 문자 마케팅만 동의했던 번호는 수신거부와 함께 삭제
  select * into r from public.upsert_lead_and_link('AAAAAAAAAAAAAAAAAAAA1', '박광고', null, '01055556666', false, false, false, true, 'v1', null);
  assert public.unsubscribe_lead(r.lead_id, 'sms'), 'sms-only unsubscribe';
  assert not exists (select 1 from public.leads where id = r.lead_id), 'contactless lead deleted';
  assert (select lead_id is null from public.responses where public_id = 'AAAAAAAAAAAAAAAAAAAA1'), 'result kept anonymously';
  -- 이메일도 있는 리드는 번호만 지워지고 리드는 유지
  select * into r from public.upsert_lead_and_link('AAAAAAAAAAAAAAAAAAAA2', '최메일', 'choi@example.com', '01033334444', false, false, false, true, 'v1', null);
  assert public.unsubscribe_lead(r.lead_id, 'sms'), 'sms unsubscribe with email';
  assert (select phone is null and email = 'choi@example.com' from public.leads where id = r.lead_id), 'phone removed, lead kept';
  -- 목적 없이 번호만 제출 → 거부
  begin perform public.upsert_lead_and_link('AAAAAAAAAAAAAAAAAAAA1', 'x', null, '01077778888', false, false, false, false, 'v1', null); assert false, 'purpose';
  exception when invalid_parameter_value then null; end;
end $$;

-- 3) 요청 횟수 제한: 한도 5 → 6번째 거부, 다른 키는 독립
do $$
declare i int; ok boolean;
begin
  for i in 1..5 loop
    assert public.hit_rate_limit('report_ip', repeat('b',64), 5, '1 hour'), 'within limit';
  end loop;
  assert not public.hit_rate_limit('report_ip', repeat('b',64), 5, '1 hour'), '6th blocked';
  assert public.hit_rate_limit('report_ip', repeat('c',64), 5, '1 hour'), 'other key';
end $$;
-- 창 밖의 기록은 세지 않는다 (시간 조작은 관리자 권한으로; service_role은 수정 권한 없음)
reset role;
update public.rate_limit_events set created_at = now() - interval '2 hours' where key_hash = repeat('b',64);
set role service_role;
do $$ begin
  assert public.hit_rate_limit('report_ip', repeat('b',64), 5, '1 hour'), 'window reset';
  begin update public.rate_limit_events set created_at = now(); assert false, 'no update';
  exception when insufficient_privilege then null; end;
end $$;

-- 4) 제약: 잘못된 유형 코드, 목적 없는 번호, 잘못된 번호 형식 거부
reset role;
do $$ begin
  begin insert into public.leads(name, phone, type_code, axis_scores, age_confirmed, consent_privacy, consent_at, consent_version)
        values ('x', '01011112222', 'CDLB-G', '{}', true, true, now(), 'v1'); assert false, 'phone without purpose';
  exception when check_violation then null; end;
  begin insert into public.leads(name, phone, type_code, axis_scores, age_confirmed, consent_privacy, consent_at, consent_version, consent_consult, consent_consult_at)
        values ('x', '02-123-4567', 'CDLB-G', '{}', true, true, now(), 'v1', true, now()); assert false, 'bad phone';
  exception when check_violation then null; end;
end $$;
set role service_role;
do $$ begin
  begin insert into public.responses(public_id, answers, type_code, axis_scores, question_version)
        values ('BBBBBBBBBBBBBBBBBBBBB', '{}', 'XXXX-G', '{}', '1'); assert false, 'bad code';
  exception when check_violation then null; end;
end $$;
reset role;
