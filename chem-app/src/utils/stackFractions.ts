/**
 * 本文の「a/b」を縦書きの分数にする（化学の解説・問題文用）。
 * 単位（mol/L など）、m/z、区切りとしての「/」は変えない。判断に迷う形はそのまま残す。
 */
import { buildFractionHtml } from './mathNotation';

const OPEN = '([{（';
const CLOSE = ')]}）';
/** 分子・分母になる文字（かな・漢字と区切り記号は含めない） */
const ATOM = /[0-9A-Za-z_.^²³¹⁰⁴-⁹⁺⁻ⁿ₀-₉ₐ-ₜ₊₋Α-ωΔ√%％̄̅\u200B]/;
const UNIT = /^(?:mol|mmol|L|mL|g|kg|mg|μg|cm|nm|m|s|min|h|K|J|kJ|Pa|kPa|hPa|A|V|C|W|N|unit)(?:[0-9²³⁻¹−^-]*)$/;
/** 数字で始まらなくても分数にする文字式 */
const VARIABLE = /^(?:[nwxyzabcdkrIVTMPRZN]|NA|N_A|Nₐ|PV|RT|nRT|wRT|PM|ZM|Kw|Ka|Kb|Kh|Ksp|ln2|Vmax|dt|Δt|[A-Z]_[A-Za-z0-9]+|[A-Za-z]{1,2}[0-9₀-₉]|[Α-ωΔ][A-Za-z0-9\[\]]*)$/;

/** end の直前にある項の開始位置。かけ算の「×」でつながる並びはまとめる */
function scanLeft(s: string, end: number): number {
  let i = end;
  for (;;) {
    const from = i;
    while (i > 0) {
      const c = s[i - 1];
      if (CLOSE.includes(c)) {
        let depth = 0;
        let j = i - 1;
        for (; j >= 0; j -= 1) {
          if (CLOSE.includes(s[j])) depth += 1;
          else if (OPEN.includes(s[j]) && (depth -= 1) === 0) break;
        }
        if (j < 0) return i;
        i = j;
      } else if (ATOM.test(c) || (/[−-]/.test(c) && s[i - 2] === '^') || (/[−-]/.test(c) && /10$/.test(s.slice(0, i - 1)))) i -= 1;
      else break;
    }
    if (i < from && /[×·]/.test(s[i - 1] ?? '') && i > 1 && !/\s/.test(s[i - 2])) i -= 1;
    else return i;
  }
}

/** start から始まる項の終了位置 */
function scanRight(s: string, start: number): number {
  let i = start;
  for (;;) {
    const from = i;
    while (i < s.length) {
      const c = s[i];
      const note = i > start && (c === '（' || (c === '(' && !/(?:^|[^0-9.])[A-Za-z]+$/.test(s.slice(start, i)) && !/[\])）}]$/.test(s.slice(start, i))));
      if (note) break;
      if (OPEN.includes(c)) {
        let depth = 0;
        let j = i;
        for (; j < s.length; j += 1) {
          if (OPEN.includes(s[j])) depth += 1;
          else if (CLOSE.includes(s[j]) && (depth -= 1) === 0) break;
        }
        if (j >= s.length) return i;
        i = j + 1;
      } else if (ATOM.test(c) || (/[−-]/.test(c) && (s[i - 1] === '^' || /10$/.test(s.slice(0, i))))) i += 1;
      else break;
    }
    const sci = i > from && s.slice(i).match(/^\s*×\s*(?=10(?:\^|[⁻⁰¹²³⁴-⁹]))/);
    if (sci) i += sci[0].length;
    else return i;
  }
}

/** 全体が1組の丸かっこなら外す */
function unwrap(t: string): string {
  if (!/^[(（].*[)）]$/.test(t)) return t;
  let depth = 0;
  for (let i = 0; i < t.length - 1; i += 1) {
    if (OPEN.includes(t[i])) depth += 1;
    else if (CLOSE.includes(t[i])) depth -= 1;
    if (depth === 0) return t;
  }
  return t.slice(1, -1).trim();
}

const isUnits = (t: string) =>
  unwrap(t).replace(/^\[(.*)\]$/, '$1').replace(/^([A-Za-z]+)[(（][^()（）]*[)）]$/, '$1').split(/[·⋅・/\s]+/).every(p => UNIT.test(p));

/** 分数の中の「V_A」「V_全」は添字にする */
const subscript = (t: string) => (t.includes('<') ? t : t.replace(/_([A-Za-z0-9]+|[一-龥])/g, '<sub>$1</sub>'));

function stackSegment(s: string): string {
  let out = '';
  let done = 0;
  for (let at = s.indexOf('/'); at >= 0; at = s.indexOf('/', at + 1)) {
    if (at < done || depthAt(s, at) > 0) continue;
    let le = at;
    while (s[le - 1] === ' ') le -= 1;
    let rs = at + 1;
    while (s[rs] === ' ') rs += 1;
    const ls = scanLeft(s, le);
    let re = scanRight(s, rs);
    if (ls < done || ls === le || re === rs) continue;
    let num = s.slice(ls, le);
    // 水和物「CaSO₄·1/2H₂O」は「·」の後ろの数だけが分子
    const hydrate = /^[0-9]+[A-Z]/.test(s.slice(rs)) && num.match(/[·⋅]([0-9]+)$/);
    const skip = hydrate ? num.length - hydrate[1].length : 0;
    num = num.slice(skip);
    const lead = skip + num.length - num.replace(/^[.×·]+/, '').length;
    num = num.slice(lead - skip);
    let den = s.slice(rs, re);
    // 「P_前」のような日本語の添字は途中で切れるので触らない
    if (/_$/.test(den) || /^_/.test(num)) continue;
    den = den.replace(/[.]+$/, '');
    re = rs + den.length;
    // 半減期の記号 t1/2 は添字
    if (/t$|t_?$/.test(num.slice(0, -1)) && /1$/.test(num) && den === '2' && /^t_?1$/.test(num)) {
      out += stackInside(s.slice(done, ls)) + 't<sub>1/2</sub>';
      done = re;
      continue;
    }
    // 1/2H2O・1/2mv² は「½」と後ろの式
    const coef = /^[0-9]+$/.test(num) && den.match(/^([0-9]+)[A-Za-zΑ-ω]/);
    if (coef) {
      den = coef[1];
      re = rs + den.length;
    }
    if (s[re] === '/' || s[ls - 1] === '/' || den === '0') continue;
    const grouped = (t: string) => /^[(（\[{]|^Δ?\[|[\]）)][²³0-9ⁿ]*$/.test(t);
    const mathy = (t: string) => /^[0-9√]/.test(t) || grouped(t) || VARIABLE.test(t);
    if (!mathy(num) || !mathy(den)) continue;
    // 年の表記・酸化数（II/III）は区切り
    if ((/^20\d\d$/.test(num) && /^20\d\d$/.test(den)) || (/^[IV]{2,}$/.test(num) && /^[IV]{2,}$/.test(den))) continue;
    // α/β は「αまたはβ」の意味
    if (num === 'α' && den === 'β') continue;
    // V/T・w/V などは単位の記号ではなく量の割り算
    const quantity = (/^[wVnPmM]$/.test(num) && /^[VTMP]$/.test(den)) || (num === 'V' && /^[0-9]/.test(den)) || (num === 'N' && /^N[₀0]$/.test(den));
    if ((!quantity && (isUnits(num) || isUnits(den))) || (num === 'm' && den === 'z')) continue;
    // 「A=T(2本)/G≡C」のような区切りは残す
    if (/[ぁ-んァ-ヶ一-龥]/.test((num + den).replace(/_[一-龥]+/g, '')) && !(grouped(num) && grouped(den)) && !/^[0-9]+$/.test(num + den)) {
      if (!/質量|物質量|体積|圧力|温度|時間|数|量/.test(num + den)) continue;
    }
    out += stackInside(s.slice(done, ls + lead)) + buildFractionHtml(subscript(stackSegment(unwrap(num))), subscript(stackSegment(unwrap(den))));
    done = re;
  }
  // かっこの中に残った分数（[(10−y)/0.05] など）はここで拾う
  return out + stackInside(s.slice(done));
}

function depthAt(s: string, at: number): number {
  let depth = 0;
  for (let i = 0; i < at; i += 1) {
    if (OPEN.includes(s[i])) depth += 1;
    else if (CLOSE.includes(s[i]) && depth > 0) depth -= 1;
  }
  return depth;
}

function stackInside(s: string): string {
  for (let i = 0; i < s.length; i += 1) {
    if (!OPEN.includes(s[i])) continue;
    let depth = 0;
    for (let j = i; j < s.length; j += 1) {
      if (OPEN.includes(s[j])) depth += 1;
      else if (CLOSE.includes(s[j]) && (depth -= 1) === 0) {
        const inner = s.slice(i + 1, j);
        return s.slice(0, i + 1) + (inner.includes('/') ? stackSegment(inner) : inner) + s[j] + stackInside(s.slice(j + 1));
      }
    }
  }
  return s;
}

/** $…$ の中の数の割り算も横線の分数にする */
const stackLatex = (tex: string) =>
  tex
    .replace(/(?<![A-Za-z0-9_.{])([0-9]+)\/([0-9]+)(?![0-9.])/g, '\\frac{$1}{$2}')
    .replace(/(?<![A-Za-z\\])N\s*\/\s*N_(\{0\}|0)/g, '\\frac{N}{N_0}')
    .replace(/(?<![A-Za-z\\])I\s*\/\s*I_(\{0\}|0)/g, '\\frac{I}{I_0}');

export function stackFractions(text: string): string {
  if (!text.includes('/')) return text;
  // タグ・数式（$…$, \ce{…}）・URL は触らない
  return text
    .split(/(<[^>]*>|\$\$[\s\S]*?\$\$|\$[^$]*\$|\\\([\s\S]*?\\\)|\\ce\{(?:[^{}]|\{[^{}]*\})*\}|https?:\/\/\S+)/)
    .map((part, i) => (i % 2 ? (part.startsWith('$') ? stackLatex(part) : part) : stackSegment(part)))
    .join('');
}
