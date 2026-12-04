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
  select * into r from public.upsert_lead_and_link('AAAAAAAAAAAAAAAAAAAA1', '김머니', 'Money@Example.com', true, 'v1', 'insta');
  select * into l from public.leads where id = r.lead_id;
  assert l.type_code = 'CVHO-G' and l.consent_marketing and l.consent_marketing_at is not null, 'first lead';
  assert (select lead_id from public.responses where public_id = 'AAAAAAAAAAAAAAAAAAAA1') = r.lead_id, 'linked';

  -- 같은 이메일(대소문자 무시) 재제출, 마케팅 미체크 → 최신 유형 갱신 + 동의 해제, 리드는 1개 유지
  select * into r from public.upsert_lead_and_link('AAAAAAAAAAAAAAAAAAAA2', '김머니', 'money@example.com', false, 'v1', null);
  select * into l from public.leads where id = r.lead_id;
  assert (select count(*) from public.leads) = 1, 'single lead per email';
  assert l.type_code = 'RDLB-W' and not l.consent_marketing and l.consent_marketing_at is null, 'resubmit';
  assert (select count(*) from public.responses where lead_id = r.lead_id) = 2, 'responses accumulate';

  -- 없는 결과는 거부
  begin perform public.upsert_lead_and_link('ZZZZZZZZZZZZZZZZZZZZZ', 'x', 'x@x.com', false, 'v1', null); assert false, 'missing';
  exception when no_data_found then null; end;

  -- 수신거부
  update public.leads set consent_marketing = true, consent_marketing_at = now() where id = r.lead_id;
  assert public.unsubscribe_lead(r.lead_id), 'unsubscribe';
  select * into l from public.leads where id = r.lead_id;
  assert not l.consent_marketing and l.unsubscribed_at is not null, 'unsubscribed';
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

-- 4) 제약: 잘못된 유형 코드·동의 없는 리드 거부
do $$ begin
  begin insert into public.responses(public_id, answers, type_code, axis_scores, question_version)
        values ('BBBBBBBBBBBBBBBBBBBBB', '{}', 'XXXX-G', '{}', '1'); assert false, 'bad code';
  exception when check_violation then null; end;
end $$;
reset role;
