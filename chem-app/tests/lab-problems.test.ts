import { REMOVED_QUESTIONS } from '../src/chemistry/removedQuestions.data';
import { splitQuestionLabel } from '../src/utils/questionLabel';
import { describe, expect, it } from 'vitest';
import { ALL_CHEM_CHAPTER_SPECS, FLAT_CHEM_QUESTIONS } from '../src/chemistry/curriculumAdapter';
import { ALL_LABS } from '../src/chemistry/materials/units/labAll';

describe('実験考察テーマの通常問題への組み込み', () => {
  it('すべてのテーマがいずれかの単元に入っている', () => {
    for (const { chapter, problem } of ALL_LABS) {
      // 全小問が他の問題でカバーされて外れたテーマは、単元に出ない。
      if (problem.subItems.every(s => s.id in REMOVED_QUESTIONS)) continue;
      const found = ALL_CHEM_CHAPTER_SPECS.find(c => c.id === chapter)?.problems.some(p => p.id === problem.id);
      expect(found, problem.id).toBe(true);
    }
  });

  it('4択で、対戦などの1問形式でも前提文が付く', () => {
    for (const { problem } of ALL_LABS) {
      for (const sub of problem.subItems) {
        if (sub.id in REMOVED_QUESTIONS) continue;
        expect(sub.choices, sub.id).toHaveLength(4);
        const flat = FLAT_CHEM_QUESTIONS.find(q => q.id === sub.id);
        expect(flat?.instruction.startsWith(problem.stem.split('\n')[0]!), sub.id).toBe(true);
      }
    }
  });
});

describe('本文が丸数字で始まる設問', () => {
  it('「②と③の順を…」「①の呈色…」は枝番として切り出さない', () => {
    for (const body of ['②と③の順を逆にしたとき', '①〜③を順に行ったあと', '①の呈色からわかること']) {
      expect(splitQuestionLabel(`問1　${body}`)).toEqual({ marker: '問1', body, subMarker: '' });
    }
  });
  it('空白で区切った枝番は従来どおり切り出す', () => {
    expect(splitQuestionLabel('問1　① 0.10 mol/L の酢酸')).toEqual({ marker: '問1', body: '0.10 mol/L の酢酸', subMarker: '①' });
  });
});
