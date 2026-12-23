import React from 'react';
import { Check, ChevronDown, ChevronRight, Headphones, RotateCcw, Play, Star, Trophy } from 'lucide-react';
import { UNIT_STATUS_LABEL, stripCircledNumber, type UnitStatus } from '../utils/unitStats';
import { STAGE_CLEAR_PERFECTS } from '../utils/stageRecords';
import { formatText } from '../utils/textFormatter';
import './unit-card.css';

/**
 * 単元カード（2026-09-30）。単元一覧（ChapterSelection）と「英文法・英単語を固める」の英文法タブで共通。
 *
 * ★UIの決まり（CLAUDE.md「UI principles」）★
 *   - 閉じた状態は 80〜100px。番号・単元名・状態・正答率・主ボタンだけを見せる。
 *   - 内容（扱う文法事項）と補助の操作（最初から／音源／解説）はタップで開く。
 *   - 主ボタンは1つだけ：途中保存があれば「続きから」、なければ「学習開始」。
 *     「最初から」は途中保存があるときだけ補助側に出す（同じ操作を2つ並べない）。
 */
export interface UnitCardProps {
  /** 0 始まりの通し番号（表示は 01.） */
  index: number;
  title: string;
  topics?: string[];
  questionCount: number;
  status: UnitStatus;
  /** 正答率（%）。記録が無ければ null */
  accuracy: number | null;
  hasSavedProgress: boolean;
  expanded: boolean;
  onToggle: () => void;
  onStart: () => void;
  onResume?: () => void;
  onAudio?: () => void;
  audioOpen?: boolean;
  /** 開いたときに下に出す追加の中身（問題を選ぶ・音源プレーヤーなど） */
  children?: React.ReactNode;
  accent?: string;
  /** 満点をとった回数（STAGE_CLEAR_PERFECTS 回で「達成」）。省略時は状態だけ出す */
  perfects?: number;
  /** 状態の文字を差し替える（英文法の「達成 1/4回」など） */
  progressLabel?: string;
  /** D1：主ボタンの文字を差し替える（英文法の「第2回の続き」「第3回を始める」など。どこをやるかを明確にする） */
  primaryLabel?: string;
  /** D1：開いた中身を回の一覧だけにする（英文法：文法項目の箇条書き・「最初から」を出さない。一覧に同じ内容がある） */
  roundsMode?: boolean;
  /** D1：「演習 N 大問」の代わりに出す文字 */
  countLabel?: string;
  /** 最後まで解き終えた（主ボタンは「初めから」） */
  finished?: boolean;
  /** 開いたときに出す「問ごと」の一覧 */
  problems?: { id: string; title: string; hint: string; count: number; state: 'new' | 'solved' | 'perfect' }[];
  onPick?: (index: number) => void;
  /** 解き終えたが結果画面をまだ見ていないときの入口 */
  onShowResult?: () => void;
  /** 閉じたカード行のメタ情報に小さく添える設問数バッジ（例：「全4問」） */
  subCountLabel?: string;
  /** 共通テスト対策レベル帯バッジ（基礎固め／共テ本番／共テ満点・2次余裕） */
  levelBadge?: {
    label: string;
    tier: 'foundation' | 'kyotsu_standard' | 'kyotsu_2ji';
  };
}

export function UnitCard({ index, title, topics, questionCount, status, accuracy, hasSavedProgress, expanded, onToggle, onStart, onResume, onAudio, audioOpen, children, accent, perfects, progressLabel, primaryLabel, roundsMode, countLabel, subCountLabel, levelBadge, finished, problems, onPick, onShowResult }: UnitCardProps) {
  const ready = questionCount > 0;
  const number = String(index + 1).padStart(2, '0');
  const name = stripCircledNumber(title);
  const panelId = `unit-card-panel-${number}`;
  return (
    <article className="unit-card" data-status={status} data-expanded={expanded || undefined} data-empty={!ready || undefined}
      style={accent ? ({ '--unit-accent': accent } as React.CSSProperties) : undefined}>
      <div className="unit-card-row">
        <button type="button" className="unit-card-main" onClick={onToggle} aria-expanded={expanded} aria-controls={panelId}>
          <span className="unit-card-title"><b>{number}.</b> {formatText(name)}</span>
          <span className="unit-card-meta">
            <span className="mt-status" data-status={status}>{!ready ? '準備中' : progressLabel ? progressLabel : status === 'doing' && perfects !== undefined ? `満点 ${perfects}/${STAGE_CLEAR_PERFECTS}` : UNIT_STATUS_LABEL[status]}</span>
            {levelBadge && (
              <span className="unit-card-level" data-tier={levelBadge.tier}>
                {levelBadge.label}
              </span>
            )}
            {subCountLabel && <span className="unit-card-qcount">{subCountLabel}</span>}
            <span className="mt-meter unit-card-meter" data-status={status} aria-hidden="true"><i style={{ width: `${accuracy ?? 0}%` }} /></span>
            <span className="unit-card-acc">{accuracy === null ? '正答率 —' : `正答率 ${accuracy}%`}</span>
            <span className="unit-card-pickhint">{expanded ? '閉じる' : '問を選ぶ'}<ChevronDown size={14} className="unit-card-chev" aria-hidden="true" /></span>
          </span>
        </button>
        {ready && (
          <button type="button" className="unit-card-primary" onClick={hasSavedProgress && onResume ? onResume : onStart}>
            {finished ? <RotateCcw size={15} aria-hidden="true" /> : <Play size={15} aria-hidden="true" />}{primaryLabel ?? (hasSavedProgress && onResume ? '続きから' : finished ? '初めから' : '学習開始')}
          </button>
        )}
      </div>
      {expanded && (
        <div className="unit-card-panel" id={panelId}>
          {!roundsMode && ready && problems && (
            <>
              <p className="unit-card-count">問ごとに解く（押すとその大問だけ）</p>
              <ol className="unit-problems" data-unit-problems>
                {problems.map((p, i) => (
                  <li key={p.id}>
                    <button type="button" data-unit-problem={i} data-state={p.state} onClick={() => onPick?.(i)}>
                      <span className="unit-problem-no">{p.state === 'perfect' ? <Trophy size={15} aria-label="満点" /> : p.state === 'solved' ? <Check size={16} aria-label="解いた" /> : i + 1}</span>
                      <span className="unit-problem-body">
                        <b>大問{i + 1}<em>{p.title}</em><small>{p.count}問</small></b>
                        <span>{formatText(p.hint)}</span>
                      </span>
                      <ChevronRight size={16} aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ol>
            </>
          )}
          {!roundsMode && !ready && <p className="unit-card-count">問題を準備中です</p>}
          {!roundsMode && ready && countLabel && <p className="unit-card-count">{countLabel}</p>}
          {ready && (onAudio || onShowResult || (!roundsMode && hasSavedProgress && onResume)) && (
            <div className="unit-card-secondary">
              {!roundsMode && hasSavedProgress && onResume && <button type="button" onClick={onStart}><RotateCcw size={15} aria-hidden="true" />初めから</button>}
              {onShowResult && <button type="button" data-unit-result onClick={onShowResult}><Star size={15} aria-hidden="true" />最後の解説と結果を見る</button>}
              {onAudio && <button type="button" onClick={onAudio} aria-pressed={!!audioOpen} title="復習用の音源を聞く（問題を解かずに音声だけ再生）"><Headphones size={15} aria-hidden="true" />音源</button>}
            </div>
          )}
          {!roundsMode && topics && topics.length > 0 && (
            <details className="unit-card-scope">
              <summary>この単元で出る内容</summary>
              <ul className="unit-card-topics">{topics.map(t => <li key={t}>{formatText(t)}</li>)}</ul>
            </details>
          )}
          {children}
        </div>
      )}
    </article>
  );
}
