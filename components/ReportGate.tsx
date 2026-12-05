import { DisclaimerBox, DisclaimerLine } from './Disclaimer';
import { ReportRequest } from './ReportRequest';

/**
 * 결과 직전 리포트 신청 화면 (D-25)
 * - 15문항 직후 한 번만 보여 준다(?new=1). 건너뛰면 요약 화면으로 간다.
 * - 신청하면 리포트 전문이 바로 열리고 같은 내용을 메일로 보낸다.
 */
export function ReportGate({ publicId }: { publicId: string }) {
  return (
    <div className="space-y-4">
      <DisclaimerLine />
      <section className="rounded-card bg-accent-soft p-5 animate-reveal-pop" aria-labelledby="gate-title">
        <p className="text-caption text-text-muted">15문항 분석 완료</p>
        <h1 id="gate-title" className="text-h1">
          결과가 준비됐어요
        </h1>
        <p className="mt-2 text-body-sm text-text-muted">
          이름과 이메일을 남기면 <b className="text-text">9가지 분석과 30일 액션 체크리스트</b>가 담긴 리포트 전문을 이 화면에서 바로 열어 드리고, 같은 내용을
          메일로도 보내 드려요.
        </p>
      </section>
      <section className="card">
        <ReportRequest publicId={publicId} inline skipHref={`/result/${publicId}?new=1&skip=1`} />
      </section>
      <p className="text-center text-caption text-text-muted">건너뛰어도 결과 요약은 볼 수 있고, 요약 화면에서 언제든 리포트를 신청할 수 있어요.</p>
      <DisclaimerBox />
    </div>
  );
}
