'use client';

import { useRef, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Turnstile } from './Turnstile';

type Status = 'idle' | 'sending' | 'error';
type FieldErrors = Partial<Record<'name' | 'email' | 'ageConfirmed' | 'consentPrivacy' | 'form', string>>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** 이메일 입력 바텀시트 (design-system.md §5.4). 네이티브 <dialog>로 포커스 가둠·Esc 닫기 */
export function ReportRequest({ publicId }: { publicId: string }) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [status, setStatus] = useState<Status>('idle');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [token, setToken] = useState('');
  const [form, setForm] = useState({ name: '', email: '', ageConfirmed: false, consentPrivacy: false, consentMarketing: false });

  const requiredOk = form.ageConfirmed && form.consentPrivacy;

  const validate = (): FieldErrors => {
    const e: FieldErrors = {};
    if (!form.name.trim()) e.name = '이름을 입력해 주세요';
    else if (form.name.trim().length > 20) e.name = '이름은 20자 이내로 입력해 주세요';
    if (!EMAIL_RE.test(form.email.trim())) e.email = '이메일 형식을 확인해 주세요';
    if (!form.ageConfirmed) e.ageConfirmed = '만 14세 이상인 경우에만 신청할 수 있어요';
    if (!form.consentPrivacy) e.consentPrivacy = '개인정보 수집·이용에 동의해 주세요';
    return e;
  };

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) return;
    if (!token) {
      setErrors({ form: '자동 입력 방지 확인을 기다리고 있어요. 잠시 후 다시 눌러 주세요' });
      return;
    }
    setStatus('sending');
    try {
      const res = await fetch('/api/send-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ publicId, ...form, name: form.name.trim(), email: form.email.trim(), turnstileToken: token }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; fieldErrors?: FieldErrors };
      if (res.status === 502) {
        // 리포트는 열렸지만 메일만 실패: 화면 리포트로 이동하고 안내
        dialogRef.current?.close();
        router.push(`/result/${publicId}?report=full&mail=failed`);
        router.refresh();
        return;
      }
      if (!res.ok) {
        setErrors(data.fieldErrors ?? { form: data.error ?? '잠시 후 다시 시도해 주세요' });
        setStatus('error');
        setToken('');
        return;
      }
      dialogRef.current?.close();
      router.push(`/result/${publicId}?report=full&sent=1`);
      router.refresh();
    } catch {
      setErrors({ form: '네트워크 연결을 확인하고 다시 시도해 주세요' });
      setStatus('error');
    }
  };

  const field = (key: 'name' | 'email', label: string, type: string, autoComplete: string) => (
    <div>
      <label htmlFor={`rr-${key}`} className="mb-1 block text-body-sm font-bold">
        {label}
      </label>
      <input
        id={`rr-${key}`}
        type={type}
        autoComplete={autoComplete}
        inputMode={key === 'email' ? 'email' : undefined}
        value={form[key]}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
        aria-invalid={Boolean(errors[key])}
        aria-describedby={errors[key] ? `rr-${key}-err` : undefined}
        className={`h-12 w-full rounded-control border-[1.5px] bg-bg px-4 text-body ${errors[key] ? 'border-danger' : 'border-border-strong'}`}
      />
      {errors[key] ? (
        <p id={`rr-${key}-err`} className="mt-1 text-caption text-danger">
          {errors[key]}
        </p>
      ) : null}
    </div>
  );

  const check = (key: 'ageConfirmed' | 'consentPrivacy' | 'consentMarketing', label: string, required: boolean, detail?: string) => (
    <div className="flex gap-3">
      <input
        id={`rr-${key}`}
        type="checkbox"
        checked={form[key]}
        onChange={(e) => setForm({ ...form, [key]: e.target.checked })}
        className="mt-0.5 size-5 flex-none accent-[rgb(var(--c-primary))]"
        aria-describedby={key !== 'consentMarketing' && errors[key] ? `rr-${key}-err` : undefined}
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
        {key !== 'consentMarketing' && errors[key] ? (
          <p id={`rr-${key}-err`} className="mt-1 text-caption text-danger">
            {errors[key]}
          </p>
        ) : null}
      </div>
    </div>
  );

  return (
    <>
      <button type="button" className="btn-primary" onClick={() => dialogRef.current?.showModal()}>
        전체 리포트 이메일로 받기
      </button>
      <dialog
        ref={dialogRef}
        aria-labelledby="rr-title"
        className="fixed inset-x-0 bottom-0 top-auto m-0 max-h-[92dvh] w-full max-w-none overflow-y-auto rounded-t-[24px] bg-bg p-0 text-text backdrop:bg-[rgb(11_19_43/0.5)] md:inset-0 md:m-auto md:h-fit md:max-w-app md:rounded-card"
      >
        <form onSubmit={onSubmit} noValidate className="space-y-4 p-5">
          <div className="mx-auto h-1.5 w-10 rounded-full bg-border" aria-hidden />
          <div className="flex items-start justify-between">
            <h2 id="rr-title" className="text-h2">
              전체 리포트를
              <br />
              보내드릴게요
            </h2>
            <button type="button" onClick={() => dialogRef.current?.close()} className="size-tap text-h3" aria-label="닫기">
              ✕
            </button>
          </div>
          <p className="text-body-sm text-text-muted">9가지 분석과 30일 액션 체크리스트를 이메일로 보내드려요.</p>
          {field('name', '이름', 'text', 'name')}
          {field('email', '이메일', 'email', 'email')}
          <div className="space-y-3 pt-1">
            {check('ageConfirmed', '만 14세 이상입니다', true)}
            {check(
              'consentPrivacy',
              '개인정보 수집·이용 동의',
              true,
              '수집 항목: 이름, 이메일, 진단 결과 · 목적: 리포트 발송, 문의 응대 · 보유 기간: 2년 또는 동의 철회 시까지. 동의를 거부할 수 있으나, 거부 시 리포트를 이메일로 받을 수 없어요.',
            )}
            {check(
              'consentMarketing',
              '마케팅 정보 수신 동의',
              false,
              '새 콘텐츠·강의·이벤트 소식을 이메일로 보내드려요. 동의하지 않아도 리포트를 받을 수 있고, 언제든 메일 하단에서 수신을 거부할 수 있어요.',
            )}
          </div>
          <Turnstile onToken={setToken} />
          {errors.form ? (
            <p role="alert" className="text-body-sm text-danger">
              {errors.form}
            </p>
          ) : null}
          <button type="submit" className="btn-primary" disabled={!requiredOk || status === 'sending'} aria-busy={status === 'sending'}>
            {status === 'sending' ? '보내는 중…' : '리포트 받기'}
          </button>
          {!requiredOk ? <p className="text-center text-caption text-text-muted">필수 항목 2개에 동의하면 버튼이 활성화돼요</p> : null}
          <p className="text-center text-caption text-text-muted">
            <Link href="/privacy" className="underline">
              개인정보처리방침
            </Link>
          </p>
        </form>
      </dialog>
    </>
  );
}
