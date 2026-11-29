import type { CSSProperties } from 'react';
import type { AxisScore } from '@/lib/scoring';

const LABEL = { clear: '뚜렷함', slight: '살짝', balanced: '양쪽이 비슷해요' } as const;

/**
 * 성향 게이지 — 두 극은 같은 색·같은 굵기 규칙(우열 없음). 이긴 쪽 이름만 굵게.
 * animate=true면 0에서 값까지 채워진다(움직임 줄이기 설정 시 즉시).
 */
export function Gauge({
  first,
  second,
  score,
  index,
  animate,
}: {
  first: { code: string; label: string };
  second: { code: string; label: string };
  score: AxisScore;
  index: number;
  animate: boolean;
}) {
  const leftWins = score.pole === first.code;
  const winner = leftWins ? first : second;
  const style = {
    '--value': score.strength,
    [leftWins ? 'left' : 'right']: 0,
    animationDelay: `${index * 80}ms`,
  } as CSSProperties;
  return (
    <div className="py-1.5">
      <div className="flex justify-between text-caption">
        <span className={leftWins ? 'font-extrabold text-text' : 'text-text-muted'}>
          {first.code} {first.label}
        </span>
        <span className={!leftWins ? 'font-extrabold text-text' : 'text-text-muted'}>
          {second.label} {second.code}
        </span>
      </div>
      <div
        className="gauge-track my-1"
        role="meter"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={score.strength}
        aria-valuetext={`${winner.label} 쪽으로 ${LABEL[score.label]}, ${score.strength}%`}
        aria-label={`${first.label}·${second.label} 축`}
      >
        <div className={`gauge-fill ${animate ? 'gauge-animate' : ''}`} style={style} />
      </div>
      <p className="tabular text-right text-caption text-text-muted">
        {LABEL[score.label]} · {score.strength}%
      </p>
    </div>
  );
}
