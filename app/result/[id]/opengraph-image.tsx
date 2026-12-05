import { publicIdSchema } from '@/lib/schemas';
import { buildResultView } from '@/lib/server/result-view';
import { getStore } from '@/lib/server/store';
import { OG_SIZE, OG_TYPE, resultCard, siteCard } from '@/lib/server/og-card';

export const alt = '머니코드 진단 결과 카드';
export const size = OG_SIZE;
export const contentType = OG_TYPE;

/** 결과별 공유 카드 (D-27). 결과를 못 찾으면 서비스 기본 카드 */
export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!publicIdSchema.safeParse(id).success) return siteCard();
  const stored = await getStore().getResult(id);
  return stored ? resultCard(buildResultView(stored)) : siteCard();
}
