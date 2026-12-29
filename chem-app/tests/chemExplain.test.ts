import { describe, expect, it } from 'vitest';
import { askExcerpt, conditionExcerpt, emphasize, isNegativeAsk, keyRest, optionDiff, parseWhy, shortAsk, stripEcho } from '../src/components/explanation/chemExplain';

describe('解説の文の整え方', () => {
  it('「誤りを含むもの」を選ぶ設問を見分ける', () => {
    expect(isNegativeAsk('記述として誤りを含むものを一つ選べ')).toBe(true);
    expect(isNegativeAsk('記述として正しいものを一つ選べ')).toBe(false);
  });

  it('問いの決まり文句は落とし、かっこの数値条件は残す', () => {
    expect(shortAsk('分子量はいくらか。次の①〜④のうちから一つ選べ。')).toBe('分子量はいくらか');
    expect(shortAsk('析出する氷の質量を①〜④から選べ（Kf = 1.85 K·kg/mol）。')).toBe('析出する氷の質量を（Kf = 1.85 K·kg/mol）');
  });

  it('長い問いの抜粋には「何を問うているか」が残る', () => {
    const ask = '実験で次の誤操作のいずれか一つだけを行ってしまったとき、算出される濃度が真の値よりも大きくなる操作の組合せ';
    const cut = askExcerpt(ask, 30);
    expect(cut.cut).toBe(true);
    expect(cut.text.startsWith('…')).toBe(true);
    expect(ask.endsWith(cut.text.slice(1))).toBe(true);
  });

  it('条件の抜粋は元の文の一部だけで作る', () => {
    const lead = '水溶液を用意した。温度は 27 ℃ とする。気体定数は 8.3 とする。ろ過は行わない。';
    const cut = conditionExcerpt(lead, '27 ℃ の浸透圧', 16);
    expect(cut.cut).toBe(true);
    expect(cut.text).toContain('27 ℃');
    for (const piece of cut.text.split('…').filter(Boolean)) expect(lead).toContain(piece);
  });

  it('理由文の冒頭の「誤り。」と要点を分ける', () => {
    const why = parseWhy('誤り。質量は変わらない。（要点：質量保存）');
    expect(why.parts).toEqual([{ text: '質量は変わらない。' }]);
    expect(why.point).toBe('質量保存');
  });

  it('組合せの理由は項目ごとに整理できる', () => {
    const why = parseWhy('誤り。Aは「上方置換」（A NH₃ は空気より軽いので上方置換。）であり、「下方置換」ではない。');
    expect(why.swaps).toEqual([{ head: 'A', text: 'NH₃ は空気より軽いので上方置換。' }]);
  });

  it('自動で足した「選択肢の文は条件に合わない」のくり返しは出さない', () => {
    const option = '「酸化」されるため。';
    expect(stripEcho(`還元される。（「${option}」は条件に合わない。次の順で調べる：）`, option)).toBe('還元される。');
    const kept = '「白色」ではない（黒色）。（「白色」は条件に合わない理由を述べる。）';
    expect(stripEcho(kept, option)).toBe(kept);
  });

  it('正解と違う項目だけを取り出す', () => {
    expect(optionDiff('A：上方置換　／　B：下方置換', 'A：上方置換　／　B：水上置換')).toEqual([
      { index: 1, label: 'B', mine: '下方置換', right: '水上置換' },
    ]);
  });

  it('強調しても文字は変えない', () => {
    const text = '「酸化」ではなく還元である。電子を受け取るため。';
    expect(emphasize(text, false).replace(/\*\*|<\/?u>/g, '')).toBe(text);
  });

  it('要点と補足に分けても、文は欠けない', () => {
    const parts = [{ text: '一つ目の理由はこうである。二つ目の説明が続いている。三つ目の補足もここに書かれている。' }];
    const { key, rest } = keyRest(parts);
    expect([...key, ...rest].map((u) => u.text).join('')).toBe(parts[0]!.text);
  });
});
