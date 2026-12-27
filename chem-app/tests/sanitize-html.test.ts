import { describe, expect, it } from 'vitest';
import { sanitizeInlineHtml } from '../src/utils/sanitizeHtml';
import { escapeCsvCell } from '../src/utils/studySummaryCsv';

describe('sanitizeInlineHtml', () => {
  it('removes scripts, event handlers and links', () => {
    const out = sanitizeInlineHtml('<img src=x onerror=alert(1)><script>alert(2)</script><a href="javascript:alert(3)">a</a><b onclick="x()">b</b>');
    expect(out).toBe('a<b>b</b>');
  });
  it('drops styles that load files, hide them with escapes, or cover the screen', () => {
    for (const style of [
      'background:url(//e.example/a)', 'background:u&#114;l(//e.example/a)', 'background:\\75 rl(//e.example/a)',
      "background:image-set('//e.example/a' 1x)", 'position:fixed;inset:0', 'position : sticky',
    ]) expect(sanitizeInlineHtml(`<span style="${style}">x</span>`)).toBe('<span>x</span>');
    expect(sanitizeInlineHtml('<div class="fixed inset-0 md:sticky text-sm">x</div>')).toBe('<div class="inset-0 text-sm">x</div>');
  });
  it('keeps the styles used by materials and formulas', () => {
    const html = '<span style="position:relative; top:-0.2em; font-family: \'Cambria Math\', serif; font-size:max(12px, 0.8em)">x</span>';
    expect(sanitizeInlineHtml(html)).toBe(html);
  });
});

describe('escapeCsvCell', () => {
  it('neutralizes formula prefixes, including full-width ones', () => {
    for (const cell of ['=1+1', '+1', '-1', '@a', '＝1+1', '＋1', '－1', '＠a']) expect(escapeCsvCell(cell)).toBe(`'${cell}`);
    expect(escapeCsvCell('山田')).toBe('山田');
  });
});
