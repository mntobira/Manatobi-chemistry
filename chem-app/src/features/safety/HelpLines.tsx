/**
 * 困ったとき・つらいときの相談窓口（無料の公的な番号と、子ども専用の番号）。
 * 番号と受付時間は文部科学省・チャイルドラインの公開情報（2026-12-23 確認）。
 */
export const HELP_LINES = [
  { name: '24時間子供SOSダイヤル', tel: '0120-0-78310', note: '24時間・通話無料（文部科学省）' },
  { name: 'チャイルドライン', tel: '0120-99-7777', note: '18歳まで・毎日16〜21時（12/29〜1/3は休み）・無料' },
] as const;

export function HelpLines({ title = 'こまったとき・つらいときは相談してね' }: { title?: string }) {
  return (
    <div className="rounded-xl border border-[#f0c36d] bg-[#fff8e8] p-2.5 text-left" data-help-lines>
      <p className="text-xs font-bold text-[#7a4a00]">{title}</p>
      <ul className="mt-1 space-y-1">
        {HELP_LINES.map((h) => (
          <li key={h.tel}>
            <a href={`tel:${h.tel.replace(/-/g, '')}`} className="block min-h-11 rounded-lg bg-white px-2 py-1">
              <span className="block text-xs font-bold text-[#1B2631]">{h.name}　{h.tel}</span>
              <span className="block text-xs text-gray-600">{h.note}</span>
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-1 text-xs font-bold text-[#C0392B]">今あぶないときは 110番（警察）か 119番（救急）へ。</p>
    </div>
  );
}
