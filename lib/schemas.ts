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

export const sendReportSchema = z.object({
  publicId: publicIdSchema,
  name: z.string().trim().min(1, '이름을 입력해 주세요').max(20, '이름은 20자 이내로 입력해 주세요'),
  email: z.string().trim().toLowerCase().max(254).pipe(z.email('이메일 형식을 확인해 주세요')),
  ageConfirmed: z.literal(true, '만 14세 이상인 경우에만 신청할 수 있어요'),
  consentPrivacy: z.literal(true, '개인정보 수집·이용에 동의해 주세요'),
  consentMarketing: z.boolean(),
  turnstileToken: z.string().min(1).max(2048),
});
export type SendReportBody = z.infer<typeof sendReportSchema>;
