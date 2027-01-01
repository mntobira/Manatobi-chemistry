import { useState } from 'react';
import { examHistoryOf } from '../../chemistry/examHistory';
import { formatText } from '../../utils/textFormatter';
import './exam-history.css';

/** この単元で実際に出たもの。1画面に収まる件数ずつ見せる */
export function ExamHistory({ chapterId, problemId, wide }: { chapterId: string; problemId: string; wide: boolean }) {
  const rows = examHistoryOf(chapterId, problemId);
  const [page, setPage] = useState(0);
  const per = wide ? 12 : Math.max(4, Math.floor((window.innerHeight - 330) / 64));
  const count = Math.max(1, Math.ceil(rows.length / per));
  const kinds = (['共テ', 'センター'] as const)
    .map((k) => ({ k, n: rows.filter((r) => r.kind === k).length }))
    .filter((x) => x.n);

  if (!rows.length) {
    return <p className="exh-none" data-exam-history>令和6〜8年度の共テ（本試・追試）で、この単元を直接問うた問いはありません。</p>;
  }
  return (
    <div className="exh" data-exam-history>
      <p className="exh-head">
        この単元で出たもの
        {kinds.map(({ k, n }) => <span key={k}>{k} {n}問</span>)}
      </p>
      <ul data-wide={wide || undefined}>
        {rows.slice(page * per, (page + 1) * per).map((r, i) => (
          <li key={i} data-here={r.here || undefined} data-kind={r.kind}>
            <b>{r.tag}</b>
            <span>{formatText(r.topic)}{r.here && <em>この問題</em>}</span>
          </li>
        ))}
      </ul>
      {count > 1 && (
        <nav className="exh-pager" aria-label="出題一覧のページ">
          <button type="button" disabled={page === 0} onClick={() => setPage(page - 1)}>前</button>
          <span>{page + 1} / {count}</span>
          <button type="button" data-exh-next disabled={page === count - 1} onClick={() => setPage(page + 1)}>次</button>
        </nav>
      )}
      <p className="exh-note">共テは令和6〜8年度（本試・追試）。単元との対応はアプリ独自の分類です。</p>
    </div>
  );
}
