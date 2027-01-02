/*
 * 解説ページの中身（2027-01-01）: 方針 → ①②③… → 答え。
 * 流れ図ではなく、考える順に番号を振った文章にする。ブロックの配列を返し、
 * ページ分けは呼び出し側が実測して決める（文字は小さくしない）。
 */
import React from 'react';
import { formatText } from '../../utils/textFormatter';
import { splitTop } from './solveMap';
import type { SolutionFrame } from '../../chemistry/solutionFrames';
import './solution-steps.css';

const NUMBERS = '①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮';

/** 「見出し：中身」の文は、見出しと中身に分ける */
function headBody(text: string): [string, string[]] {
  const [first, ...rest] = splitTop(text, '：', true);
  const body = rest.join('').trim();
  return first?.endsWith('：') && body && first.length <= 22 ? [first.slice(0, -1), [body]] : ['', [text]];
}

export interface SolutionInput {
  frame?: SolutionFrame;
  rules: readonly string[];
  steps: readonly string[];
  answer: React.ReactNode;
}

export function solutionBlocks({ frame, rules, steps, answer }: SolutionInput): React.ReactNode[] {
  const plan = frame ? [frame.plan].filter(Boolean) : rules.slice(0, 2);
  const list = frame
    ? frame.steps.map(([head, ...lines]) => [head, lines] as const)
    : steps.map(headBody);
  const out: React.ReactNode[] = [];
  if (plan.length) {
    out.push(<div className="sol-plan"><b>方針</b>{plan.map((t) => <p key={t}>{formatText(t)}</p>)}</div>);
  }
  let no = 0;
  for (const [head, lines] of list) {
    // 「❶ …」で始まる行は、式を立てる相手ごとのまとまりの見出し（番号は振り直す）
    if (/^[❶-❿]/.test(head)) {
      no = 0;
      out.push(<p className="sol-block">{formatText(head)}</p>);
      if (!lines.length) continue;
    }
    const mark = NUMBERS[no++] ?? String(no);
    out.push(
      <div className="sol-step">
        <span className="sol-no" aria-hidden="true">{mark}</span>
        <div>
          {head && !/^[❶-❿]/.test(head) && <b>{formatText(head)}</b>}
          {lines.map((l, i) => <p key={i}>{formatText(l)}</p>)}
        </div>
      </div>,
    );
  }
  if (answer) out.push(<div className="sol-answer"><b>答え</b><div>{answer}</div></div>);
  return out;
}
