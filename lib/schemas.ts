/** API 요청 본문 검증 (서버 경계) */
import { z } from 'zod';

const questionId = z.string().regex(/^q(0[1-9]|1[0-5])$/);

export const submitSchema = z.object({
  answers: z.record(questionId, z.enum(['A', 'B'])).refine((a) => Object.keys(a).length === 15, {
    message: '15개 문항에 모두 답해야 합니다',
  }),
  questionVersion: z.string().max(20),
  utmSource: z
    .string()
    .max(64)
    .regex(/^[\w.\-]*$/)
    .optional(),
});
export type SubmitBody = z.infer<typeof submitSchema>;

export const publicIdSchema = z.string().regex(/^[A-Za-z0-9_-]{21}$/);

/** 휴대폰 번호: 하이픈·공백 허용, 숫자만 남겨 01X로 시작하는 10~11자리 */
export const phoneSchema = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s-]/g, ''))
  .pipe(z.string().regex(/^01[016789]\d{7,8}$/, '휴대폰 번호를 확인해 주세요 (예: 010-1234-5678)'));

const phonePurposes = {
  consentConsult: z.boolean().default(false),
  consentSmsNotice: z.boolean().default(false),
  consentSmsMarketing: z.boolean().default(false),
};
const PURPOSE_MSG = '휴대폰 번호를 쓰실 목적을 하나 이상 선택해 주세요';
const hasPurpose = (v: { consentConsult: boolean; consentSmsNotice: boolean; consentSmsMarketing: boolean }) =>
  v.consentConsult || v.consentSmsNotice || v.consentSmsMarketing;

export const sendReportSchema = z.object({
  publicId: publicIdSchema,
  name: z.string().trim().min(1, '이름을 입력해 주세요').max(20, '이름은 20자 이내로 입력해 주세요'),
  email: z.string().trim().toLowerCase().max(254).pipe(z.email('이메일 형식을 확인해 주세요')),
  ageConfirmed: z.literal(true, '만 14세 이상인 경우에만 신청할 수 있어요'),
  consentPrivacy: z.literal(true, '개인정보 수집·이용에 동의해 주세요'),
  consentMarketing: z.boolean(),
  phone: z.union([z.literal(''), phoneSchema]).optional(),
  ...phonePurposes,
  turnstileToken: z.string().min(1).max(2048),
})
  .transform((v) => ({ ...v, phone: v.phone ? v.phone : null }))
  .superRefine((v, ctx) => {
    if (v.phone && !hasPurpose(v)) ctx.addIssue({ code: 'custom', path: ['phone'], message: PURPOSE_MSG });
    if (!v.phone && hasPurpose(v)) ctx.addIssue({ code: 'custom', path: ['phone'], message: '휴대폰 번호를 입력해 주세요' });
  });
export type SendReportBody = z.infer<typeof sendReportSchema>;

/** 테스트 링크(D-20): 이메일 없이 이름·휴대폰 번호 등록 */
export const contactSchema = z
  .object({
    publicId: publicIdSchema,
    name: z.string().trim().min(1, '이름을 입력해 주세요').max(20, '이름은 20자 이내로 입력해 주세요'),
    phone: phoneSchema,
    ageConfirmed: z.literal(true, '만 14세 이상인 경우에만 신청할 수 있어요'),
    consentPrivacy: z.literal(true, '개인정보 수집·이용에 동의해 주세요'),
    ...phonePurposes,
    turnstileToken: z.string().min(1).max(2048),
  })
  .superRefine((v, ctx) => {
    if (!hasPurpose(v)) ctx.addIssue({ code: 'custom', path: ['phone'], message: PURPOSE_MSG });
  });
export type ContactBody = z.infer<typeof contactSchema>;
