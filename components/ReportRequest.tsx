'use client';

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Turnstile } from './Turnstile';
import { CONSENT_TEXT, OPERATOR } from '@/lib/copy';

const WAITING = '자동 입력 방지 확인을 기다리고 있어요. 잠시 후 다시 눌러 주세요';

type Mode = 'report' | 'contact';
type Status = 'idle' | 'sending' | 'done' | 'error';
type FieldKey = 'name' | 'email' | 'phone' | 'ageConfirmed' | 'consentPrivacy' | 'form';
type FieldErrors = Partial<Record<FieldKey, string>>;
type CheckKey = 'ageConfirmed' | 'consentPrivacy' | 'consentMarketing' | 'consentConsult' | 'consentSmsNotice' | 'consentSmsMarketing';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^01[016789]\d{7,8}$/;
const digits = (v: string) => v.replace(/[\s-]/g, '');

/**
 * 신청 바텀시트 (design-system.md §5.4, D-20)
 * - report: 이메일 리포트 신청(정식). 휴대폰 번호는 선택.
 * - contact: 테스트 링크용 상담·소식 신청. 이메일 없이 이름·휴대폰 번호.
 */
export function ReportRequest({
  publicId,
  mode = 'report',
  inline = false,
  skipHref,
}: {
  publicId: string;
  mode?: Mode;
  /** true: 버튼·바텀시트 없이 화면에 바로 폼을 그린다 (D-25 결과 직전 신청 화면) */
  inline?: boolean;
  /** inline일 때 폼 아래 '건너뛰기' 링크 */
  skipHref?: string;
}) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [status, setStatus] = useState<Status>('idle');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [token, setToken] = useState('');
  const [turnstileReset, setTurnstileReset] = useState(0);
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    ageConfirmed: false,
    consentPrivacy: false,
    consentMarketing: false,
    consentConsult: false,
    consentSmsNotice: false,
    consentSmsMarketing: false,
  });

  const isReport = mode === 'report';
  const phoneEntered = digits(form.phone).length > 0;
  const hasPurpose = form.consentConsult || form.consentSmsNotice || form.consentSmsMarketing;
  const requiredOk = form.ageConfirmed && form.consentPrivacy;

  const validate = (): FieldErrors => {
    const e: FieldErrors = {};
    if (!form.name.trim()) e.name = '이름을 입력해 주세요';
    else if (form.name.trim().length > 20) e.name = '이름은 20자 이내로 입력해 주세요';
    if (isReport && !EMAIL_RE.test(form.email.trim())) e.email = '이메일 형식을 확인해 주세요';
    if (!isReport || phoneEntered) {
      if (!PHONE_RE.test(digits(form.phone))) e.phone = '휴대폰 번호를 확인해 주세요 (예: 010-1234-5678)';
      else if (!hasPurpose) e.phone = '휴대폰 번호를 쓰실 목적을 하나 이상 선택해 주세요';
    }
    if (!form.ageConfirmed) e.ageConfirmed = '만 14세 이상인 경우에만 신청할 수 있어요';
    if (!form.consentPrivacy) e.consentPrivacy = '개인정보 수집·이용에 동의해 주세요';
    return e;
  };

  // 새 확인값이 도착하면 '기다리고 있어요' 안내는 지운다
  useEffect(() => {
    if (token) setErrors((prev) => (prev.form === WAITING ? {} : prev));
  }, [token]);

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) return;
    if (!token) {
      setErrors({ form: WAITING });
      return;
    }
    setStatus('sending');
    const phone = phoneEntered ? digits(form.phone) : '';
    const purposes = phone
      ? {
          consentConsult: form.consentConsult,
          consentSmsNotice: form.consentSmsNotice,
          consentSmsMarketing: form.consentSmsMarketing,
        }
      : {
          consentConsult: false,
          consentSmsNotice: false,
          consentSmsMarketing: false,
        };
    const payload = isReport
      ? {
          publicId,
          name: form.name.trim(),
          email: form.email.trim(),
          phone,
          ageConfirmed: true,
          consentPrivacy: true,
          consentMarketing: form.consentMarketing,
          ...purposes,
          turnstileToken: token,
        }
      : {
          publicId,
          name: form.name.trim(),
          phone,
          ageConfirmed: true,
          consentPrivacy: true,
          ...purposes,
          turnstileToken: token,
        };
    try {
      const res = await fetch(isReport ? '/api/send-report' : '/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        fieldErrors?: FieldErrors;
      };
      if (isReport && res.status === 502) {
        dialogRef.current?.close();
        router.push(`/result/${publicId}?report=full&mail=failed`);
        router.refresh();
        return;
      }
      if (!res.ok) {
        setErrors(
          data.fieldErrors ?? {
            form: data.error ?? '잠시 후 다시 시도해 주세요',
          },
        );
        setStatus('error');
        setTurnstileReset((n) => n + 1); // 토큰은 1회용 → 다시 누를 수 있게 새로 받기
        return;
      }
      if (isReport) {
        dialogRef.current?.close();
        router.push(`/result/${publicId}?report=full&sent=1`);
        router.refresh();
      } else {
        setStatus('done');
      }
    } catch {
      setErrors({ form: '네트워크 연결을 확인하고 다시 시도해 주세요' });
      setStatus('error');
      setTurnstileReset((n) => n + 1);
    }
  };

  const input = (key: 'name' | 'email' | 'phone', label: ReactNode, type: string, autoComplete: string, hint?: string) => (
    <div>
      <label htmlFor={`rr-${key}`} className="mb-1 block text-body-sm font-bold">
        {label}
      </label>
      <input
        id={`rr-${key}`}
        type={type}
        autoComplete={autoComplete}
        inputMode={key === 'email' ? 'email' : key === 'phone' ? 'tel' : undefined}
        placeholder={key === 'phone' ? '010-1234-5678' : undefined}
        value={form[key]}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
        aria-invalid={Boolean(errors[key])}
        aria-describedby={[hint ? `rr-${key}-hint` : '', errors[key] ? `rr-${key}-err` : ''].join(' ').trim() || undefined}
        className={`h-12 w-full rounded-control border-[1.5px] bg-bg px-4 text-body ${errors[key] ? 'border-danger' : 'border-border-strong'}`}
      />
      {hint ? (
        <p id={`rr-${key}-hint`} className="mt-1 text-caption text-text-muted">
          {hint}
        </p>
      ) : null}
      {errors[key] ? (
        <p id={`rr-${key}-err`} className="mt-1 text-caption text-danger">
          {errors[key]}
        </p>
      ) : null}
    </div>
  );

  const check = (key: CheckKey, label: string, required: boolean, detail?: string) => {
    const errKey = key === 'ageConfirmed' || key === 'consentPrivacy' ? key : null;
    return (
      <div className="flex gap-3">
        <input
          id={`rr-${key}`}
          type="checkbox"
          checked={form[key]}
          onChange={(e) => setForm({ ...form, [key]: e.target.checked })}
          className="mt-0.5 size-5 flex-none accent-[rgb(var(--c-primary))]"
          aria-describedby={errKey && errors[errKey] ? `rr-${key}-err` : undefined}
        />
        <div className="text-body-sm">
          <label htmlFor={`rr-${key}`}>
            <b>{required ? '(필수)' : '(선택)'}</b> {label}
          </label>
          {detail ? (
            <details className="mt-1">
              <summary className="cursor-pointer text-caption text-accent-strong underline">자세히 보기</summary>
              <p className="mt-1 text-caption text-text-muted">{detail}</p>
            </details>
          ) : null}
          {errKey && errors[errKey] ? (
            <p id={`rr-${key}-err`} className="mt-1 text-caption text-danger">
              {errors[errKey]}
            </p>
          ) : null}
        </div>
      </div>
    );
  };

  const phonePurposes = (
    <fieldset className="space-y-3 rounded-card bg-surface p-4">
      <legend className="sr-only">휴대폰 번호 사용 목적</legend>
      <p className="text-caption text-text-muted">번호를 쓰실 곳을 골라 주세요. 고른 목적으로만 연락드려요.</p>
      {check('consentConsult', '1:1 재무상담 연락 받기(보험·금융상품 안내 포함)', false, CONSENT_TEXT.consult)}
      {check('consentSmsNotice', '서비스 알림 문자 받기(리포트 링크·재검사 안내)', false, CONSENT_TEXT.smsNotice)}
      {check('consentSmsMarketing', '문자로 강의·이벤트 소식 받기(광고)', false, CONSENT_TEXT.smsMarketing)}
    </fieldset>
  );

  const formEl = (
    <form onSubmit={onSubmit} noValidate className={inline ? 'space-y-4' : 'space-y-4 p-5'}>
      {inline ? null : (
        <>
          <div className="mx-auto h-1.5 w-10 rounded-full bg-border" aria-hidden />
          <div className="flex items-start justify-between">
            <h2 id="rr-title" className="text-h2">
              {isReport ? (
                <>
                  전체 리포트를
                  <br />
                  보내드릴게요
                </>
              ) : (
                <>
                  상담·소식을
                  <br />
                  받아보시겠어요?
                </>
              )}
            </h2>
            <button type="button" onClick={() => dialogRef.current?.close()} className="size-tap text-h3" aria-label="닫기">
              ✕
            </button>
          </div>
          <p className="text-body-sm text-text-muted">
            {isReport
              ? '9가지 분석과 30일 액션 체크리스트를 이메일로 보내드려요.'
              : '원하시는 분께만 1:1 재무상담 안내나 새 소식을 보내드려요. 상담에서는 보험 등 금융상품 안내가 있을 수 있어요. 신청하지 않아도 리포트는 그대로 볼 수 있어요.'}
          </p>
        </>
      )}
      {input('name', '이름', 'text', 'name')}
      {isReport ? input('email', '이메일', 'email', 'email') : null}
      {input(
        'phone',
        isReport ? (
          <>
            휴대폰 번호 <span className="font-normal text-text-muted">(선택)</span>
          </>
        ) : (
          '휴대폰 번호'
        ),
        'tel',
        'tel',
        isReport ? '적지 않아도 리포트를 받을 수 있어요' : undefined,
      )}
      {!isReport || phoneEntered ? phonePurposes : null}
      <div className="space-y-3 pt-1">
        {check('ageConfirmed', '만 14세 이상입니다', true)}
        {check('consentPrivacy', '개인정보 수집·이용 동의', true, CONSENT_TEXT.privacy)}
        {isReport ? check('consentMarketing', '이메일로 강의·이벤트 소식 받기(광고)', false, CONSENT_TEXT.marketing) : null}
      </div>
      <Turnstile onToken={setToken} resetSignal={turnstileReset} />
      {errors.form ? (
        <p role="alert" className="text-body-sm text-danger">
          {errors.form}
        </p>
      ) : null}
      <button type="submit" className="btn-primary" disabled={!requiredOk || status === 'sending'} aria-busy={status === 'sending'}>
        {status === 'sending' ? '보내는 중…' : isReport ? '리포트 받기' : '신청하기'}
      </button>
      {!requiredOk ? <p className="text-center text-caption text-text-muted">필수 항목 2개에 동의하면 버튼이 활성화돼요</p> : null}
      {inline && skipHref ? (
        <Link href={skipHref} className="btn-secondary">
          건너뛰고 결과 요약 보기
        </Link>
      ) : null}
      <p className="text-center text-caption text-text-muted">
        <Link href="/privacy" className="underline">
          개인정보처리방침
        </Link>
      </p>
    </form>
  );

  if (inline) return formEl;

  return (
    <>
      <button type="button" className={isReport ? 'btn-primary' : 'btn-secondary'} onClick={() => dialogRef.current?.showModal()}>
        {isReport ? '전체 리포트 이메일로 받기' : '상담·소식 받기 (선택)'}
      </button>
      <dialog
        ref={dialogRef}
        aria-labelledby="rr-title"
        className="fixed inset-x-0 bottom-0 top-auto m-0 max-h-[92dvh] w-full text-left max-w-none overflow-y-auto rounded-t-[24px] bg-bg p-0 text-text backdrop:bg-[rgb(11_19_43/0.5)] md:inset-0 md:m-auto md:h-fit md:max-w-app md:rounded-card"
      >
        {status === 'done' ? (
          <div className="space-y-4 p-5 text-center" role="status">
            <h2 id="rr-title" className="text-h2">
              신청을 받았어요
            </h2>
            <p className="text-body text-text-muted">고르신 목적으로만 연락드릴게요. 철회는 언제든 {OPERATOR.email}으로 요청할 수 있어요.</p>
            <button type="button" className="btn-primary" onClick={() => dialogRef.current?.close()}>
              닫기
            </button>
          </div>
        ) : (
          formEl
        )}
      </dialog>
    </>
  );
}
