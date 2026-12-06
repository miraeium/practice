import 'server-only';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import { DISCLAIMER_SHORT } from '../copy';
import type { ResultView } from './result-view';

/**
 * 공유 카드(OG 이미지) 1200×630 (D-27)
 * - 개인정보(이름·이메일)는 넣지 않는다. 결과 주소를 아는 사람만 볼 수 있는 유형 정보만.
 * - 'MBTI' 문구 금지(CLAUDE.md §3-1). 하단에 짧은 면책 문구.
 */
export const OG_SIZE = { width: 1200, height: 630 };
export const OG_TYPE = 'image/png';

const C = { navy: '#1C2541', ink: '#0B132B', muted: '#3A506B', mint: '#5BC0BE', mintSoft: '#D6EFEE', surface: '#F0F7F7', mintText: '#23716F' };
/** 카드에 찍는 주소: 운영 주소(NEXT_PUBLIC_SITE_URL)를 따른다. 주소를 바꿔도 코드 수정 없이 반영(D-29) */
function siteHost(): string {
  try {
    return new URL(process.env.NEXT_PUBLIC_SITE_URL ?? '').host || 'moneyid.miraeium.com';
  } catch {
    return 'moneyid.miraeium.com';
  }
}

let fonts: Promise<{ name: string; data: Buffer; weight: 500 | 700; style: 'normal' }[]> | null = null;
function loadFonts() {
  fonts ??= Promise.all([
    readFile(join(process.cwd(), 'assets/fonts/og-bold.otf')).then((data) => ({ name: 'P', data, weight: 700 as const, style: 'normal' as const })),
    readFile(join(process.cwd(), 'assets/fonts/og-medium.otf')).then((data) => ({ name: 'P', data, weight: 500 as const, style: 'normal' as const })),
  ]);
  return fonts;
}

function Footer({ dark }: { dark?: boolean }) {
  return (
    <div
      style={{ display: 'flex', flexDirection: dark ? 'column' : 'row', justifyContent: 'space-between', alignItems: dark ? 'flex-start' : 'center', gap: dark ? 6 : 0, fontSize: dark ? 20 : 22, color: dark ? '#B9C7D6' : C.muted }}
    >
      <div style={{ display: 'flex', fontWeight: 700, color: dark ? '#FFFFFF' : C.ink }}>머니ID · {siteHost()}</div>
      <div style={{ display: 'flex' }}>{DISCLAIMER_SHORT}</div>
    </div>
  );
}

/** 결과 공유 카드 */
export async function resultCard(view: ResultView) {
  const [base, risk] = view.typeCode.split('-');
  const rows = view.axes.map((axis) => {
    const s = view.axisScores[axis.id];
    const winner = s.pole === axis.poles.first.code ? axis.poles.first.label : axis.poles.second.label;
    return { name: axis.name, winner, strength: s.strength };
  });
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', fontFamily: 'P', background: C.surface }}>
        <div style={{ width: 640, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', background: C.navy, color: '#FFFFFF', padding: '56px 56px 44px' }}>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', fontSize: 28, fontWeight: 500, color: C.mint }}>나의 머니ID</div>
            <div style={{ display: 'flex', alignItems: 'baseline', marginTop: 8 }}>
              <div style={{ display: 'flex', fontSize: 132, fontWeight: 700, letterSpacing: 4, lineHeight: 1 }}>{base}</div>
              <div style={{ display: 'flex', fontSize: 72, fontWeight: 700, color: C.mint, marginLeft: 8 }}>-{risk}</div>
            </div>
            <div style={{ display: 'flex', fontSize: 50, fontWeight: 700, marginTop: 26, lineHeight: 1.2 }}>{view.nickname}</div>
            <div style={{ display: 'flex', fontSize: 28, fontWeight: 500, color: '#D6E2EC', marginTop: 16, lineHeight: 1.4 }}>{view.catchphrase}</div>
          </div>
          <Footer dark />
        </div>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 52px' }}>
          <div style={{ display: 'flex', fontSize: 26, fontWeight: 700, color: C.ink, marginBottom: 22 }}>다섯 가지 성향</div>
          {rows.map((r) => (
            <div key={r.name} style={{ display: 'flex', flexDirection: 'column', marginBottom: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 23, color: C.muted, marginBottom: 8 }}>
                <div style={{ display: 'flex' }}>{r.name}</div>
                <div style={{ display: 'flex', fontWeight: 700, color: C.ink }}>
                  {r.winner} {r.strength}%
                </div>
              </div>
              <div style={{ display: 'flex', height: 14, borderRadius: 14, background: '#D9E3EA' }}>
                <div style={{ display: 'flex', width: `${r.strength}%`, height: 14, borderRadius: 14, background: C.navy }} />
              </div>
            </div>
          ))}
          <div style={{ display: 'flex', fontSize: 22, color: C.mintText, fontWeight: 700, marginTop: 6 }}>15문항으로 나의 머니ID 찾기 →</div>
        </div>
      </div>
    ),
    { ...OG_SIZE, fonts: await loadFonts() },
  );
}

/** 서비스 기본 공유 카드(메인·소개 등) */
export async function siteCard() {
  const codes = ['CDLB-G', 'RVHO-W', 'CVLO-G', 'RDHB-W', 'CDHO-G', 'RVLB-W'];
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', fontFamily: 'P', background: C.mintSoft, padding: '64px 72px 48px' }}>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', fontSize: 30, fontWeight: 700, color: C.mintText }}>머니ID</div>
          <div style={{ display: 'flex', fontSize: 76, fontWeight: 700, color: C.ink, marginTop: 18, lineHeight: 1.2 }}>나는 돈을 어떻게</div>
          <div style={{ display: 'flex', fontSize: 76, fontWeight: 700, color: C.ink, lineHeight: 1.2 }}>관리하는 사람일까?</div>
          <div style={{ display: 'flex', fontSize: 32, fontWeight: 500, color: C.muted, marginTop: 22 }}>15문항, 약 100초 · 32가지 머니ID · 30일 액션 체크리스트</div>
        </div>
        <div style={{ display: 'flex', gap: 14 }}>
          {codes.map((c) => (
            <div key={c} style={{ display: 'flex', fontSize: 26, fontWeight: 700, color: C.navy, background: '#FFFFFF', borderRadius: 999, padding: '8px 20px' }}>
              {c}
            </div>
          ))}
        </div>
        <Footer />
      </div>
    ),
    { ...OG_SIZE, fonts: await loadFonts() },
  );
}
