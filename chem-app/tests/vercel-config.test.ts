import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const app = JSON.parse(readFileSync('vercel.json', 'utf8'));
const root = JSON.parse(readFileSync('../vercel.json', 'utf8'));

describe('公開設定（vercel.json）', () => {
  it('画面のURLは index.html に回し、実ファイルの置き場は回さない', () => {
    const re = new RegExp(`^${app.rewrites[0].source}$`);
    for (const p of ['/', '/privacy', '/chapters/1']) expect(re.test(p), p).toBe(true);
    for (const p of ['/assets/a.js', '/audio/a.mp3', '/sfx/a.mp3', '/data/a.json', '/chemistry/figures/a.png', '/sw.js']) expect(re.test(p), p).toBe(false);
  });
  it('2つの設定に同じ安全ヘッダーがある', () => {
    const fromApp = Object.fromEntries(app.headers[0].headers.map((h: { key: string; value: string }) => [h.key, h.value]));
    expect(root.routes[0]).toMatchObject({ src: '/(.*)', continue: true, headers: fromApp });
    // PDF の予備表示は自分のサイトを枠に入れるので DENY にしない
    expect(fromApp['X-Frame-Options']).toBe('SAMEORIGIN');
  });
});
