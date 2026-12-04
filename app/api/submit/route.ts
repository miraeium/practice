import { NextResponse } from 'next/server';
import { nanoid } from 'nanoid';
import { questionSet } from '@/lib/content';
import { submitSchema } from '@/lib/schemas';
import { InvalidAnswersError, score } from '@/lib/scoring';
import { hitRateLimit } from '@/lib/server/rate-limit';
import { clientIp } from '@/lib/server/request';
import { getStore } from '@/lib/server/store';

/** 답안 제출 → 서버 채점 → 결과 저장 → 공개 ID 반환 (이메일 없이 결과 요약 열람) */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: '요청 형식이 올바르지 않아요' }, { status: 400 });
  }
  const parsed = submitSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: '응답을 다시 확인해 주세요' }, { status: 400 });
  }
  if (parsed.data.questionVersion !== questionSet.version) {
    return NextResponse.json({ error: '문항이 업데이트되었어요. 새로고침 후 다시 진행해 주세요' }, { status: 409 });
  }

  try {
    if (!(await hitRateLimit('submit_ip', clientIp(request)))) {
      return NextResponse.json({ error: '요청이 많아요. 잠시 후 다시 시도해 주세요' }, { status: 429 });
    }
    const result = score(questionSet, parsed.data.answers);
    const publicId = nanoid(21);
    await getStore().createResult({
      publicId,
      answers: parsed.data.answers,
      typeCode: result.typeCode,
      axisScores: result.axisScores,
      questionVersion: questionSet.version,
      utmSource: parsed.data.utmSource ?? null,
    });
    return NextResponse.json({ publicId }, { status: 201 });
  } catch (error) {
    if (error instanceof InvalidAnswersError) {
      return NextResponse.json({ error: '응답을 다시 확인해 주세요' }, { status: 400 });
    }
    console.error('submit failed', error);
    return NextResponse.json({ error: '잠시 후 다시 시도해 주세요' }, { status: 500 });
  }
}
