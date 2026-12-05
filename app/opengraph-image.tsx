import { OG_SIZE, OG_TYPE, siteCard } from '@/lib/server/og-card';

export const alt = '머니코드 — 나는 돈을 어떻게 관리하는 사람일까? 15문항으로 찾는 나의 금융 성향';
export const size = OG_SIZE;
export const contentType = OG_TYPE;

export default function Image() {
  return siteCard();
}
