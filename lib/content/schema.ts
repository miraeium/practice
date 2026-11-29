/** 콘텐츠 원본 검증용 zod 스키마 (빌드 시) */
import { z } from 'zod';
import { AXIS_IDS, POLES } from './types';

const pole = z.enum(POLES);
const axisId = z.enum(AXIS_IDS);

export const questionSetSchema = z
  .object({
    version: z.string(),
    updatedAt: z.string(),
    estimatedSeconds: z.number().int().positive(),
    axes: z
      .array(
        z.object({
          id: axisId,
          order: z.number().int(),
          name: z.string(),
          poles: z.object({
            first: z.object({ code: pole, label: z.string() }),
            second: z.object({ code: pole, label: z.string() }),
          }),
        }),
      )
      .length(5),
    questions: z
      .array(
        z.object({
          id: z.string().regex(/^q\d{2}$/),
          axis: axisId,
          reverse: z.boolean(),
          domain: z.string(),
          text: z.string().min(5),
          options: z.object({
            A: z.object({ label: z.string(), pole }),
            B: z.object({ label: z.string(), pole }),
          }),
        }),
      )
      .length(15),
    interstitials: z.array(z.object({ afterQuestion: z.number().int(), text: z.string() })),
  })
  .superRefine((set, ctx) => {
    for (const axis of set.axes) {
      const items = set.questions.filter((q) => q.axis === axis.id);
      const poles = new Set([axis.poles.first.code, axis.poles.second.code]);
      if (items.length !== 3) ctx.addIssue({ code: 'custom', message: `${axis.id}: 문항 3개 필요` });
      if (items.filter((q) => q.reverse).length !== 1) {
        ctx.addIssue({ code: 'custom', message: `${axis.id}: 역채점 문항 1개 필요` });
      }
      for (const q of items) {
        const qp = new Set([q.options.A.pole, q.options.B.pole]);
        if (qp.size !== 2 || [...qp].some((p) => !poles.has(p))) {
          ctx.addIssue({ code: 'custom', message: `${q.id}: 선택지 극이 축과 맞지 않음` });
        }
        if ((q.options.A.pole === axis.poles.second.code) !== q.reverse) {
          ctx.addIssue({ code: 'custom', message: `${q.id}: 역채점 표시와 A 극이 맞지 않음` });
        }
      }
    }
  });

export const evidenceSchema = z
  .record(z.string(), z.union([z.string(), z.partialRecord(pole, z.string())]))
  .transform((raw) => {
    const out: Record<string, Partial<Record<(typeof POLES)[number], string>>> = {};
    for (const [key, value] of Object.entries(raw)) {
      if (key.startsWith('_') || typeof value === 'string') continue;
      out[key] = value;
    }
    return out;
  });
