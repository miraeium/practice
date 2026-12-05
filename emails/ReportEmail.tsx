/**
 * 리포트 메일 (implementation-plan.md §5, design-system.md §9)
 * - 600px 단일 열 table 레이아웃(React Email 컴포넌트가 table로 렌더), 인라인 스타일, flex/grid 금지
 * - 웹폰트 미사용(시스템 서체), 흰 바탕 + 진한 남색 글자 → Gmail·네이버 자동 다크 반전에도 읽힘
 * - Apple Mail 등 prefers-color-scheme 지원 클라이언트용 다크 스타일 추가
 */
import { Body, Column, Container, Head, Heading, Hr, Html, Link, Preview, Row, Section, Text } from '@react-email/components';
import type { CSSProperties, ReactNode } from 'react';
import { parseMarkdown, type Inline, type MdNode } from '../lib/markdown';
import { DISCLAIMER_FULL, PORTFOLIO_BOTTOM, PORTFOLIO_TOP } from '../lib/copy';

export interface ReportEmailProps {
  name: string;
  typeCode: string;
  nickname: string;
  catchphrase: string;
  axes: { first: string; second: string; winner: string; strength: number; label: string }[];
  blocks: { no: number; title: string; markdown: string }[];
  reportUrl: string;
  unsubscribeUrl: string;
  operator: { name: string; representative: string; phone: string; email: string; address: string | null };
}

const C = {
  ink: '#0B132B',
  muted: '#3A506B',
  navy: '#1C2541',
  soft: '#D6EFEE',
  surface: '#F0F7F7',
  line: '#D3DEE5',
  mintText: '#23716F',
  noticeBg: '#FFF8E6',
  noticeInk: '#5C4400',
};
const FONT = "-apple-system, 'Apple SD Gothic Neo', 'Malgun Gothic', '맑은 고딕', 'Noto Sans KR', sans-serif";
const p: CSSProperties = { margin: '0 0 10px', fontSize: '15px', lineHeight: '24px', color: C.ink, wordBreak: 'keep-all' };
const CIRCLED = '①②③④⑤⑥⑦⑧⑨';

function Inl({ items }: { items: Inline[] }) {
  return (
    <>
      {items.map((x, i) =>
        x.kind === 'bold' ? (
          <strong key={i}>{x.text}</strong>
        ) : x.kind === 'italic' ? (
          <em key={i}>{x.text}</em>
        ) : x.kind === 'evidence' ? (
          <span key={i} style={{ borderLeft: `3px solid ${C.mintText}`, paddingLeft: '6px', marginRight: '4px' }}>
            {x.text}
          </span>
        ) : (
          <span key={i}>{x.text}</span>
        ),
      )}
    </>
  );
}

function Md({ source }: { source: string }) {
  return (
    <>
      {parseMarkdown(source).map((n: MdNode, i) => {
        if (n.type === 'p') return <Text key={i} style={p}><Inl items={n.inlines} /></Text>;
        if (n.type === 'source')
          return <Text key={i} style={{ ...p, fontSize: '12px', lineHeight: '18px', color: C.muted }}><Inl items={n.inlines} /></Text>;
        if (n.type === 'table')
          return (
            <table key={i} role="presentation" width="100%" cellPadding={0} cellSpacing={0} style={{ borderCollapse: 'collapse', margin: '4px 0 12px' }}>
              <tbody>
                <tr>
                  {n.header.map((h, j) => (
                    <td key={j} style={{ fontSize: '13px', fontWeight: 700, color: C.ink, padding: '6px 4px', borderBottom: `1px solid ${C.muted}` }}>
                      <Inl items={h} />
                    </td>
                  ))}
                </tr>
                {n.rows.map((r, j) => (
                  <tr key={j}>
                    {r.map((c, k) => (
                      <td key={k} style={{ fontSize: '13px', color: C.ink, padding: '6px 4px', borderBottom: `1px solid ${C.line}`, fontWeight: k === 0 ? 700 : 400 }}>
                        <Inl items={c} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          );
        const items = n.items;
        const mark = (j: number) => (n.type === 'ol' ? `${j + 1}.` : n.type === 'checklist' ? '☐' : '•');
        return (
          <table key={i} role="presentation" width="100%" cellPadding={0} cellSpacing={0} style={{ margin: '0 0 10px' }}>
            <tbody>
              {items.map((it, j) => (
                <tr key={j}>
                  <td width="22" valign="top" style={{ fontSize: '15px', lineHeight: '24px', color: C.muted }}>{mark(j)}</td>
                  <td style={{ fontSize: '15px', lineHeight: '24px', color: C.ink, paddingBottom: '6px', wordBreak: 'keep-all' }}>
                    <Inl items={it} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        );
      })}
    </>
  );
}

function Card({ children }: { children: ReactNode }) {
  return (
    <Section style={{ backgroundColor: C.surface, borderRadius: '14px', padding: '18px 18px 8px', margin: '0 0 12px' }} className="mc-card">
      {children}
    </Section>
  );
}

export default function ReportEmail(props: ReportEmailProps) {
  const [base, risk] = props.typeCode.split('-');
  return (
    <Html lang="ko">
      <Head>
        <meta name="color-scheme" content="light dark" />
        <meta name="supported-color-schemes" content="light dark" />
        <style>{`
          @media (prefers-color-scheme: dark) {
            .mc-body { background:#0B132B !important; }
            .mc-card { background:#1C2541 !important; }
            .mc-card p, .mc-card td, .mc-card h1, .mc-card h2, .mc-hero p, .mc-hero h1 { color:#EEF4F6 !important; }
            .mc-hero { background:#1D3B4A !important; }
            .mc-card strong { color:#EEF4F6 !important; }
            .mc-fill { background:#5BC0BE !important; }
            .mc-track { background:#2B3A57 !important; }
            .mc-card a { color:#7FD3D1 !important; }
          }
        `}</style>
      </Head>
      <Preview>{`${props.name}님의 머니코드는 ${props.typeCode} ${props.nickname}`}</Preview>
      <Body className="mc-body" style={{ backgroundColor: '#FFFFFF', margin: 0, padding: '24px 0', fontFamily: FONT }}>
        <Container style={{ width: '100%', maxWidth: '600px', padding: '0 16px' }}>
          <Text style={{ ...p, fontSize: '13px', color: C.muted, textAlign: 'center' }}>교육·엔터테인먼트 목적이며 투자 권유가 아닙니다</Text>

          <Section className="mc-hero" style={{ backgroundColor: C.soft, borderRadius: '16px', padding: '22px 20px', margin: '0 0 12px' }}>
            <Text style={{ ...p, fontSize: '13px', color: C.muted, margin: '0 0 4px' }}>{props.name}님의 머니코드</Text>
            <Heading as="h1" style={{ margin: '0', fontSize: '36px', lineHeight: '44px', fontWeight: 800, color: C.ink, letterSpacing: '1px' }}>
              {base}<span style={{ opacity: 0.7 }}>-{risk}</span>
            </Heading>
            <Text style={{ ...p, fontSize: '20px', lineHeight: '28px', fontWeight: 700, margin: '4px 0 2px' }}>{props.nickname}</Text>
            <Text style={{ ...p, fontSize: '14px', color: C.muted, margin: 0 }}>{props.catchphrase}</Text>
          </Section>

          <Card>
            {props.axes.map((a, i) => (
              <Row key={i} style={{ margin: '0 0 10px' }}>
                <Column>
                  <Text style={{ ...p, fontSize: '13px', margin: '0 0 4px', color: C.muted }}>
                    {a.first} · {a.second} → <strong style={{ color: C.ink }}>{a.winner}</strong> ({a.label} · {a.strength}%)
                  </Text>
                  <table role="presentation" width="100%" cellPadding={0} cellSpacing={0} style={{ borderCollapse: 'separate' }}>
                    <tbody>
                      <tr>
                        <td className="mc-fill" width={`${a.strength}%`} style={{ height: '8px', backgroundColor: C.navy, borderRadius: '8px', fontSize: '1px', lineHeight: '8px' }}>&nbsp;</td>
                        <td className="mc-track" style={{ height: '8px', backgroundColor: '#D9E3EA', borderRadius: '8px', fontSize: '1px', lineHeight: '8px' }}>&nbsp;</td>
                      </tr>
                    </tbody>
                  </table>
                </Column>
              </Row>
            ))}
          </Card>

          {props.blocks.map((b) => (
            <Card key={b.no}>
              <Heading as="h2" style={{ margin: '0 0 10px', fontSize: '17px', lineHeight: '24px', fontWeight: 700, color: C.ink }}>
                {CIRCLED.charAt(b.no - 1)} {b.title}
              </Heading>
              {b.no === 6 ? <Text style={{ ...p, fontSize: '13px', color: C.muted }}>{PORTFOLIO_TOP}</Text> : null}
              <Md source={b.markdown} />
              {b.no === 6 ? <Text style={{ ...p, fontSize: '12px', color: C.muted }}>{PORTFOLIO_BOTTOM}</Text> : null}
            </Card>
          ))}

          <Section style={{ textAlign: 'center', margin: '8px 0 16px' }}>
            <Link href={props.reportUrl} style={{ display: 'inline-block', backgroundColor: C.navy, color: '#FFFFFF', fontSize: '16px', fontWeight: 700, padding: '14px 28px', borderRadius: '12px', textDecoration: 'none' }}>
              웹에서 리포트 보기
            </Link>
          </Section>

          <Section style={{ backgroundColor: C.noticeBg, borderRadius: '14px', padding: '14px 16px', margin: '0 0 16px' }}>
            <Text style={{ ...p, fontSize: '13px', lineHeight: '20px', color: C.noticeInk, margin: 0 }}>{DISCLAIMER_FULL}</Text>
          </Section>

          <Hr style={{ borderColor: C.line, margin: '8px 0 12px' }} />
          <Text style={{ ...p, fontSize: '12px', lineHeight: '18px', color: C.muted }}>
            이 메일은 머니코드에서 리포트를 신청하신 분께 보내는 안내 메일입니다.
            <br />
            발신: {props.operator.name} · 대표 {props.operator.representative} · {props.operator.phone} · {props.operator.email}
            {props.operator.address ? ` · ${props.operator.address}` : ''}
            <br />
            광고성 정보 수신을 원하지 않으시면{' '}
            <Link href={props.unsubscribeUrl} style={{ color: C.mintText, textDecoration: 'underline' }}>
              여기에서 수신거부
            </Link>
            할 수 있어요.
          </Text>
        </Container>
      </Body>
    </Html>
  );
}
