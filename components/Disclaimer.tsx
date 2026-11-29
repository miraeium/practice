import { DISCLAIMER_FULL, DISCLAIMER_SHORT } from '@/lib/copy';

/** D-05: 상단 1줄 + 하단 전문 박스 */
export function DisclaimerLine() {
  return <p className="text-center text-caption text-text-muted">{DISCLAIMER_SHORT}</p>;
}

export function DisclaimerBox() {
  return (
    <aside className="disclaimer" aria-label="면책 안내">
      {DISCLAIMER_FULL}
    </aside>
  );
}
