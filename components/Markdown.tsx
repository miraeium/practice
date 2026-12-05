import type { ReactNode } from 'react';
import { parseMarkdown, type Inline } from '@/lib/markdown';

function Inlines({ items }: { items: Inline[] }) {
  return (
    <>
      {items.map((x, i) => {
        if (x.kind === 'bold') return <strong key={i}>{x.text}</strong>;
        if (x.kind === 'italic') return <em key={i}>{x.text}</em>;
        if (x.kind === 'evidence')
          return (
            <span key={i} className="mr-1 border-l-[3px] border-accent-strong pl-2 text-text">
              {x.text}
            </span>
          );
        return <span key={i}>{x.text}</span>;
      })}
    </>
  );
}

/** 리포트 블록 렌더러. checkable이면 30일 액션을 체크박스로(이 기기에만 저장) */
export function Markdown({
  source,
  renderCheck,
}: {
  source: string;
  renderCheck?: (label: string, index: number, content: ReactNode) => ReactNode;
}) {
  const nodes = parseMarkdown(source);
  return (
    <div className="space-y-3 text-body">
      {nodes.map((n, i) => {
        switch (n.type) {
          case 'p':
            return (
              <p key={i}>
                <Inlines items={n.inlines} />
              </p>
            );
          case 'ul':
            return (
              <ul key={i} className="space-y-2">
                {n.items.map((it, j) => (
                  <li key={j}>
                    <Inlines items={it} />
                  </li>
                ))}
              </ul>
            );
          case 'ol':
            return (
              <ol key={i} className="list-decimal space-y-2 pl-5">
                {n.items.map((it, j) => (
                  <li key={j}>
                    <Inlines items={it} />
                  </li>
                ))}
              </ol>
            );
          case 'checklist':
            return (
              <ul key={i} className="space-y-2">
                {n.items.map((it, j) => {
                  const content = <Inlines items={it} />;
                  return (
                    <li key={j}>
                      {renderCheck ? renderCheck(it.map((x) => x.text).join(''), j, content) : <>☐ {content}</>}
                    </li>
                  );
                })}
              </ul>
            );
          case 'table':
            return (
              <div key={i} className="overflow-x-auto">
                <table className="w-full border-collapse text-body-sm">
                  <thead>
                    <tr>
                      {n.header.map((h, j) => (
                        <th key={j} scope="col" className="border-b border-border-strong px-2 py-2 text-left font-bold">
                          <Inlines items={h} />
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {n.rows.map((r, j) => (
                      <tr key={j}>
                        {r.map((c, k) => (
                          <td key={k} className={`border-b border-border px-2 py-2 ${k === 0 ? 'font-bold' : ''}`}>
                            <Inlines items={c} />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          case 'source':
            return (
              <p key={i} className="text-caption text-text-muted">
                <Inlines items={n.inlines} />
              </p>
            );
        }
      })}
    </div>
  );
}
