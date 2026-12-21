#!/usr/bin/env python3
"""
先生の docx（定期テスト対策プリント）を XML から直接「文字起こし」して、
アプリ描画用の構造化データ（JSON）にする。PDF・ページ画像は一切使わない。

  python3 extract_docx.py <docx を unzip したディレクトリ> <出力 json>

出力: { units: { <unitId>: {blocks: [...]} }, media: [使った画像ファイル名...] }

ブロック種別
  p   段落   { t:'p', r:[run...], al, li, fi, sa, h }
  tbl 表     { t:'tbl', cols:[pt], rows:[{cells:[{cs,rs,bg,va,bl:[block],bd}]}], bd }
  cv  キャンバス（図：本文の流れ + 絶対配置の図形）{ t:'cv', w, h, flow:[block], sh:[shape] }
  sp  空行   { t:'sp', h }
run:  { t, b, i, u('w'|'t'|'d'|'s'), v('sub'|'sup'), sz(pt), c, sh, bd, st, rb(ルビ), h(赤シートで隠す) }
      { m:'LaTeX' }（数式）
"""
import sys, re, json, math, unicodedata, os
from lxml import etree

W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'
NS = {
    'w': W,
    'mc': 'http://schemas.openxmlformats.org/markup-compatibility/2006',
    'wp': 'http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing',
    'a': 'http://schemas.openxmlformats.org/drawingml/2006/main',
    'wps': 'http://schemas.microsoft.com/office/word/2010/wordprocessingShape',
    'pic': 'http://schemas.openxmlformats.org/drawingml/2006/picture',
    'm': 'http://schemas.openxmlformats.org/officeDocument/2006/math',
    'r': 'http://schemas.openxmlformats.org/officeDocument/2006/relationships',
    'w14': 'http://schemas.microsoft.com/office/word/2010/wordml',
}
q = lambda t: '{%s}%s' % (W, t)
mq = lambda t: '{%s}%s' % (NS['m'], t)
aq = lambda t: '{%s}%s' % (NS['a'], t)
wpq = lambda t: '{%s}%s' % (NS['wp'], t)
EMU = 12700.0  # 1pt

SRC = sys.argv[1] if len(sys.argv) > 1 else '/tmp/docx'
OUT = sys.argv[2] if len(sys.argv) > 2 else '/tmp/ex/doc.json'

root = etree.parse(f'{SRC}/word/document.xml').getroot()
body = root.find('w:body', NS)
RELS = {r.get('Id'): r.get('Target') for r in etree.parse(f'{SRC}/word/_rels/document.xml.rels').getroot()}

# ---- テーマ色 -------------------------------------------------------------
THEME = {'dk1': '000000', 'lt1': 'FFFFFF', 'dk2': '0E2841', 'lt2': 'E8E8E8', 'accent1': '156082', 'accent2': 'E97132',
         'accent3': '196B24', 'accent4': '0F9ED5', 'accent5': 'A02B93', 'accent6': '4EA72E',
         'tx1': '000000', 'bg1': 'FFFFFF', 'tx2': '0E2841', 'bg2': 'E8E8E8', 'window': 'FFFFFF', 'windowText': '000000'}


def color_of(el):
    """a:solidFill 等の中の色 → 'RRGGBB'。"""
    if el is None or len(el) == 0:
        return None
    c = el[0]
    v = c.get('val')
    if etree.QName(c).localname == 'srgbClr':
        return v.upper()
    base = THEME.get(v)
    if base is None:
        return None
    mod = {etree.QName(x).localname: int(x.get('val')) for x in c if x.get('val', '').lstrip('-').isdigit()}
    r, g, b = int(base[0:2], 16), int(base[2:4], 16), int(base[4:6], 16)
    if 'lumMod' in mod:
        f = mod['lumMod'] / 100000
        r, g, b = int(r * f), int(g * f), int(b * f)
    if 'lumOff' in mod:
        o = mod['lumOff'] / 100000
        r, g, b = [int(x + (255 - x) * o) for x in (r, g, b)]
    if 'shade' in mod:
        f = mod['shade'] / 100000
        r, g, b = int(r * f), int(g * f), int(b * f)
    return '%02X%02X%02X' % (r, g, b)


# ---- 番号付け ---------------------------------------------------------------
numroot = etree.parse(f'{SRC}/word/numbering.xml').getroot()
ABS = {}
for an in numroot.findall('w:abstractNum', NS):
    lv = {}
    for l in an.findall('w:lvl', NS):
        lv[int(l.get(q('ilvl')))] = (l.find('w:numFmt', NS).get(q('val')), l.find('w:lvlText', NS).get(q('val')),
                                      int((l.find('w:start', NS).get(q('val')) if l.find('w:start', NS) is not None else 1)))
    ABS[an.get(q('abstractNumId'))] = lv
NUMMAP = {n.get(q('numId')): n.find('w:abstractNumId', NS).get(q('val')) for n in numroot.findall('w:num', NS)}
COUNTERS = {}
CIRCLED = '①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯⑰⑱⑲⑳'
AIUEO = 'アイウエオカキクケコサシスセソ'


def fmt_num(fmt, n):
    if fmt == 'decimalEnclosedCircle':
        return CIRCLED[n - 1] if 1 <= n <= 20 else str(n)
    if fmt == 'decimalFullWidth':
        return str(n)
    if fmt == 'aiueoFullWidth':
        return AIUEO[n - 1] if 1 <= n <= len(AIUEO) else str(n)
    return str(n)


def list_prefix(p):
    npr = p.find('w:pPr/w:numPr', NS)
    if npr is None:
        return None
    nid = npr.find('w:numId', NS).get(q('val'))
    il = int(npr.find('w:ilvl', NS).get(q('val'))) if npr.find('w:ilvl', NS) is not None else 0
    if nid == '0' or nid not in NUMMAP:
        return None
    lv = ABS[NUMMAP[nid]].get(il)
    if not lv:
        return None
    fmt, txt, start = lv
    if fmt == 'bullet':
        return '・'
    key = (nid, il)
    COUNTERS[key] = COUNTERS.get(key, start - 1) + 1
    return re.sub(r'%\d', lambda m: fmt_num(fmt, COUNTERS[key]), txt)


# ---- 文字の正規化 -----------------------------------------------------------
def norm(s):
    out = []
    for ch in s:
        o = ord(ch)
        if 0xFF21 <= o <= 0xFF3A or 0xFF41 <= o <= 0xFF5A or 0xFF10 <= o <= 0xFF19:
            out.append(chr(o - 0xFEE0))
        elif ch == '＋':
            out.append('+')
        elif ch in ('−', '－', 'ー') and False:
            out.append('-')
        else:
            out.append(ch)
    return ''.join(out)


def infb(e):
    while e is not None:
        if e.tag == '{%s}Fallback' % NS['mc']:
            return True
        e = e.getparent()
    return False


# ---- 数式 (OMML → LaTeX) -------------------------------------------------------
def tex_text(s, plain):
    s = norm(s)
    if re.search(r'[\u3000-\u9fff\uff00-\uffef]', s):
        parts = re.split(r'([\u3000-\u9fff\uff00-\uffef]+)', s)
        return ''.join((r'\text{%s}' % p) if re.match(r'[\u3000-\u9fff\uff00-\uffef]', p) else tex_text(p, plain) for p in parts if p)
    s = s.replace('%', r'\%').replace('×', r'\times ').replace('÷', r'\div ').replace('＝', '=').replace('−', '-').replace('（', '(').replace('）', ')')
    if plain or re.fullmatch(r'[A-Za-z]{2,}', s):
        return re.sub(r'[A-Za-z]+', lambda m: r'\mathrm{%s}' % m.group(0), s)
    return s


def omml(e):
    t = etree.QName(e).localname
    kids = lambda: ''.join(omml(c) for c in e)
    sub = lambda n: ''.join(omml(c) for c in (e.find(f'm:{n}', NS) if e.find(f'm:{n}', NS) is not None else []))
    if t in ('oMath', 'oMathPara', 'e', 'num', 'den', 'sup', 'sub', 'lim', 'deg', 'fName', 'oMathParaPr'):
        return kids()
    if t == 'r':
        plain = e.find('m:rPr/m:sty', NS) is not None and e.find('m:rPr/m:sty', NS).get(mq('val')) == 'p'
        return tex_text(''.join(x.text or '' for x in e.findall('m:t', NS)), plain)
    if t == 'f':
        return r'\frac{%s}{%s}' % (sub('num'), sub('den'))
    if t == 'sSup':
        return '{%s}^{%s}' % (sub('e'), sub('sup'))
    if t == 'sSub':
        return '{%s}_{%s}' % (sub('e'), sub('sub'))
    if t == 'sSubSup':
        return '{%s}_{%s}^{%s}' % (sub('e'), sub('sub'), sub('sup'))
    if t == 'sPre':
        return '{}_{%s}^{%s}{%s}' % (sub('sub'), sub('sup'), sub('e'))
    if t == 'rad':
        return r'\sqrt{%s}' % sub('e')
    if t == 'd':
        pr = e.find('m:dPr', NS)
        beg, end = '(', ')'
        if pr is not None:
            b = pr.find('m:begChr', NS)
            en = pr.find('m:endChr', NS)
            if b is not None:
                beg = b.get(mq('val')) or ''
            if en is not None:
                end = en.get(mq('val')) or ''
        mp = {'': '.', '{': r'\{', '}': r'\}', '[': '[', ']': ']', '|': '|', '〔': '[', '〕': ']'}
        es = [''.join(omml(c) for c in x) for x in e.findall('m:e', NS)]
        return r'\left%s %s \right%s' % (mp.get(beg, beg), ' | '.join(es), mp.get(end, end))
    if t == 'eqArr':
        return r'\begin{aligned}%s\end{aligned}' % r'\\'.join(''.join(omml(c) for c in x) for x in e.findall('m:e', NS))
    if t == 'nary':
        ch = e.find('m:naryPr/m:chr', NS)
        op = {'∑': r'\sum', '∫': r'\int', '∏': r'\prod'}.get(ch.get(mq('val')) if ch is not None else '∫', r'\int')
        return '%s_{%s}^{%s}{%s}' % (op, sub('sub'), sub('sup'), sub('e'))
    if t == 'func':
        return r'\mathrm{%s}\,%s' % (sub('fName'), sub('e'))
    if t in ('ctrlPr', 'rPr', 'fPr', 'sSupPr', 'sSubPr', 'sPrePr', 'dPr', 'eqArrPr', 'naryPr', 'radPr', 'funcPr', 'sSubSupPr'):
        return ''
    return kids()


# ---- 画像 --------------------------------------------------------------------
USED_MEDIA = []


def media_of(blip):
    rid = blip.get('{%s}embed' % NS['r'])
    tgt = RELS.get(rid)
    if not tgt:
        return None
    fn = os.path.basename(tgt)
    if fn not in USED_MEDIA:
        USED_MEDIA.append(fn)
    return fn


def _dp(pts, eps):
    """Douglas-Peucker（点の間引き）。"""
    if len(pts) < 3:
        return pts
    (x1, y1), (x2, y2) = pts[0], pts[-1]
    dx, dy = x2 - x1, y2 - y1
    n = math.hypot(dx, dy)
    md, mi = -1, 0
    for i in range(1, len(pts) - 1):
        x, y = pts[i]
        d = abs(dy * (x - x1) - dx * (y - y1)) / n if n else math.hypot(x - x1, y - y1)
        if d > md:
            md, mi = d, i
    if md <= eps:
        return [pts[0], pts[-1]]
    return _dp(pts[:mi + 1], eps)[:-1] + _dp(pts[mi:], eps)


def ink_points(part_rid):
    """InkML → {d: SVGパス(pt), w, h, color, width}。座標は 1/1000cm なので pt に直し、点を間引く。"""
    tgt = RELS.get(part_rid)
    if not tgt:
        return None
    x = open(f'{SRC}/word/{tgt}', encoding='utf8').read()
    col = re.search(r'name="color" value="#([0-9A-Fa-f]{6})"', x)
    wd = re.search(r'name="width" value="([0-9.]+)"', x)
    K = 28.3465 / 1000.0
    strokes = []
    for tr in re.findall(r'<inkml:trace(?:\s[^>]*)?>(.*?)</inkml:trace>', x, re.S):
        pts = []
        val = [0.0, 0.0]
        vel = [0.0, 0.0]
        pref = ['', '']
        for pt in tr.split(','):
            toks = re.findall(r"""(['"!]?)(-?\d+\.?\d*)""", pt)
            if len(toks) < 2:
                continue
            for ci in range(2):
                p, num = toks[ci]
                n = float(num)
                if p:
                    pref[ci] = p
                mode = pref[ci]
                if mode in ('', '!'):
                    val[ci] = n; vel[ci] = 0.0
                elif mode == "'":
                    vel[ci] = n; val[ci] += n
                else:
                    vel[ci] += n; val[ci] += vel[ci]
            pts.append((val[0] * K, val[1] * K))
        if pts:
            strokes.append(pts)
    if not strokes:
        return None
    mx = min(p[0] for s in strokes for p in s)
    my = min(p[1] for s in strokes for p in s)
    Mx = max(p[0] for s in strokes for p in s)
    My = max(p[1] for s in strokes for p in s)
    segs = []
    for s in strokes:
        s = [(px - mx, py - my) for px, py in s]
        s = _dp(s, 0.25)
        if len(s) == 1:
            s = [s[0], (s[0][0] + 0.05, s[0][1])]
        segs.append('M' + ' L'.join('%.1f %.1f' % p for p in s))
    return {'d': ' '.join(segs), 'bw': round(Mx - mx, 1), 'bh': round(My - my, 1),
            'color': (col.group(1) if col else '444444'), 'width': round((float(wd.group(1)) if wd else 0.05) * 28.3465, 2)}


# ---- 行内要素 -------------------------------------------------------------------
def rpr_of(r, pmark_sz):
    rp = r.find('w:rPr', NS)
    d = {}
    if rp is not None:
        if rp.find('w:b', NS) is not None and rp.find('w:b', NS).get(q('val')) not in ('0', 'false'):
            d['b'] = 1
        if rp.find('w:i', NS) is not None and rp.find('w:i', NS).get(q('val')) not in ('0', 'false'):
            d['i'] = 1
        u = rp.find('w:u', NS)
        if u is not None:
            d['u'] = {'wave': 'w', 'wavyHeavy': 'w', 'wavyDouble': 'w', 'thick': 't', 'double': 'd', 'single': 's', 'dotted': 's', 'dash': 's'}.get(u.get(q('val')))
        va = rp.find('w:vertAlign', NS)
        if va is not None and va.get(q('val')) in ('subscript', 'superscript'):
            d['v'] = 'sub' if va.get(q('val')) == 'subscript' else 'sup'
        sz = rp.find('w:sz', NS)
        if sz is not None:
            d['sz'] = int(sz.get(q('val'))) / 2
        col = rp.find('w:color', NS)
        if col is not None and col.get(q('val')) not in (None, 'auto', '000000'):
            d['c'] = col.get(q('val')).upper()
        sh = rp.find('w:shd', NS)
        if sh is not None and sh.get(q('val')) not in (None, 'clear', 'nil') :
            d['sh'] = 1
        if rp.find('w:bdr', NS) is not None and rp.find('w:bdr', NS).get(q('val')) not in ('none', 'nil'):
            d['bd'] = 1
        if rp.find('w:strike', NS) is not None:
            d['st'] = 1
        hl = rp.find('w:highlight', NS)
        if hl is not None:
            d['hl'] = hl.get(q('val'))
    if 'sz' not in d and pmark_sz:
        d['sz'] = pmark_sz
    if 'sz' not in d:
        d['sz'] = 10.5
    return d


def shape_color_of_style(st, key):
    if st is None:
        return None
    ref = st.find('a:' + key, NS)
    if ref is None or ref.get('idx') == '0':
        return None
    return color_of(ref)


class Ctx:
    """段落の中で見つかったアンカー図形をためておく。"""
    def __init__(self):
        self.anchors = []


def parse_blocks(container_children, width_pt, top=False):
    """w:p / w:tbl の並び → ブロック配列。top=True のときだけ図のまとまり(cv)を作る。"""
    items = []  # [kind, block, anchors, h_est]
    for ch in container_children:
        tag = etree.QName(ch).localname
        if tag == 'p':
            ctx = Ctx()
            b = parse_para(ch, ctx, width_pt)
            items.append(['p', b, b['_anc'], est_para_h(b, width_pt)])
        elif tag == 'tbl':
            tb = parse_table(ch, width_pt)
            items.append(['tbl', tb, [], est_tbl_h(tb)])
    if top:
        return regionize(items, width_pt)
    out = []
    for it in items:
        finalize(it[1], stage=any(deep_nonimg(it[1])))
        if not is_blank(it[1]):
            out.append(it[1])
    return out


def deep_nonimg(b):
    """ブロックの中に「画像以外の図形」があるか（あれば図として固定幅ステージに載せる）。"""
    if isinstance(b, list):
        for x in b:
            yield from deep_nonimg(x)
    elif isinstance(b, dict):
        for a in b.get('_anc', []):
            if a['k'] != 'img':
                yield True
            for x in deep_nonimg(a.get('bl', [])):
                yield x
        for k in ('rows',):
            for row in b.get(k, []):
                for c in row['cells']:
                    yield from deep_nonimg(c['bl'])


def finalize(b, stage):
    """図形を、ステージ上の絶対配置(sh)か、流し込みの画像(fl)に振り分ける。"""
    if isinstance(b, list):
        for x in b:
            finalize(x, stage)
        return
    if b['t'] == 'p':
        anc = b.pop('_anc', [])
        for a in anc:
            if 'bl' in a:
                finalize(a['bl'], True)
        if stage:
            if anc:
                b['sh'] = anc
        else:
            fl = [a for a in anc if a['k'] == 'img']
            if fl:
                b['fl'] = fl
    elif b['t'] == 'tbl':
        for row in b['rows']:
            for c in row['cells']:
                finalize(c['bl'], stage)


def is_blank(b):
    return b['t'] == 'p' and not b['r'] and not b.get('sh') and not b.get('fl') and not b.get('_anc')


def cw(ch, sz):
    return sz if unicodedata.east_asian_width(ch) in 'WF' else sz * 0.55


def est_para_h(p, w):
    sz_max = max([r.get('sz', 10.5) for r in p['r'] if 't' in r or 'm' in r] or [p.get('msz', 10.5)])
    avail = max(20, w - p.get('li', 0))
    tot = 0
    for r in p['r']:
        if 't' in r:
            sz = r.get('sz', 10.5) * (0.6 if r.get('v') else 1)
            tot += sum(cw(c, sz) for c in r['t'])
        elif 'm' in r:
            tot += 3 * r.get('sz', 10.5)
    lines = max(1, math.ceil(tot / avail)) if p['r'] else 1
    lh = max(18.0, sz_max * 1.5) if sz_max >= 10 else 18.0
    return lines * lh + p.get('sa', 0) + p.get('sb', 0)


def est_tbl_h(t):
    h = 0
    for row in t['rows']:
        mh = row.get('h', 0)
        for c in row['cells']:
            cwid = sum(t['cols'][c['gi']: c['gi'] + c['cs']]) - 10.8
            hh = 7 + sum(est_blk_h(b, cwid) for b in c['bl'])
            mh = max(mh, hh / max(1, c.get('rs', 1)))
        h += mh
    return h


def est_blk_h(b, w):
    if b['t'] == 'p':
        return est_para_h(b, w)
    if b['t'] == 'tbl':
        return est_tbl_h(b)
    if b['t'] == 'cv':
        return b['h']
    if b['t'] == 'sp':
        return b['h']
    return 0


# ---- 段落 -----------------------------------------------------------------------
def parse_para(p, ctx, width_pt):
    ppr = p.find('w:pPr', NS)
    msz = None
    d = {'t': 'p', 'r': []}
    if ppr is not None:
        sz = ppr.find('w:rPr/w:sz', NS)
        if sz is not None:
            msz = int(sz.get(q('val'))) / 2
        jc = ppr.find('w:jc', NS)
        if jc is not None and jc.get(q('val')) in ('center', 'right', 'both'):
            d['al'] = {'center': 'c', 'right': 'r', 'both': 'j'}[jc.get(q('val'))]
        ind = ppr.find('w:ind', NS)
        if ind is not None:
            left = ind.get(q('left')) or ind.get(q('start'))
            if left:
                d['li'] = round(int(left) / 20, 1)
            fl = ind.get(q('firstLine'))
            hg = ind.get(q('hanging'))
            if fl:
                d['fi'] = round(int(fl) / 20, 1)
            if hg:
                d['fi'] = -round(int(hg) / 20, 1)
        sp = ppr.find('w:spacing', NS)
        if sp is not None:
            if sp.get(q('after')):
                d['sa'] = round(int(sp.get(q('after'))) / 20, 1)
            if sp.get(q('before')):
                d['sb'] = round(int(sp.get(q('before'))) / 20, 1)
        if ppr.find('w:pBdr', NS) is not None:
            bd = ppr.find('w:pBdr', NS)
            if bd.find('w:bottom', NS) is not None and len(bd) == 1:
                d['bb'] = 1
        if ppr.find('w:rPr/w:bdr', NS) is not None:
            d['bd'] = 1
        if ppr.find('w:rPr/w:u', NS) is not None and ppr.find('w:rPr/w:u', NS).get(q('val')) == 'double':
            d['ud'] = 1
    d['msz'] = msz or 10.5
    pf = list_prefix(p)
    if pf:
        d['r'].append({'t': pf + ' ', 'sz': msz or 10.5})
    walk_inline(p, d['r'], ctx, msz, width_pt)
    merge_runs(d['r'])
    if not d['r'] and ctx.anchors == [] and False:
        pass
    # 見出しの種類
    txt = ''.join(r.get('t', '') for r in d['r']).strip()
    if txt.startswith('重要事項'):
        d['h'] = 'sec'
    elif re.match(r'^[(（]?定期テスト', txt) and ('聞かれること' in txt or '出やすいこと' in txt):
        d['h'] = 'sub'
    elif re.match(r'^(第[０-９0-9]+部|[１-９1-9]、)', txt) and len(txt) < 40:
        d['h'] = 'part'
    d['_anc'] = dedupe([a for a in ctx.anchors if abs(a['y']) <= 1500])
    return d


def plain_of(bl):
    out = []
    for b in bl or []:
        if b['t'] == 'p':
            out.append(''.join(r.get('t', r.get('m', '')) for r in b['r']))
        elif b['t'] == 'tbl':
            for row in b['rows']:
                for c in row['cells']:
                    out.append(plain_of(c['bl']))
    return '|'.join(out)


def dedupe(anc):
    """同じ位置・同じ中身で重なっている図形（Word 上で見えない二重配置）を 1 つにする。"""
    seen = set()
    out = []
    for a in anc:
        key = (a['k'], a.get('g'), round(a['x']), round(a['y']), round(a['w']), round(a['h']), plain_of(a.get('bl')), a.get('src'))
        if a['k'] == 'ink':
            key += (a['ink']['d'][:60],)
        if key in seen:
            continue
        seen.add(key)
        out.append(a)
    return out


def walk_inline(el, runs, ctx, pmsz, width_pt):
    for ch in el:
        tag = etree.QName(ch).localname
        if not isinstance(ch.tag, str):
            continue
        if tag == 'r':
            run_children(ch, runs, ctx, pmsz, width_pt)
        elif tag in ('hyperlink', 'ins', 'smartTag', 'sdt', 'sdtContent', 'fldSimple'):
            walk_inline(ch, runs, ctx, pmsz, width_pt)
        elif tag == 'oMath':
            runs.append({'m': omml(ch), 'sz': pmsz or 10.5})
        elif tag == 'oMathPara':
            runs.append({'m': omml(ch), 'sz': pmsz or 10.5, 'disp': 1})
        elif tag == 'AlternateContent':
            walk_inline(ch.find('mc:Choice', NS) if ch.find('mc:Choice', NS) is not None else ch, runs, ctx, pmsz, width_pt) if False else None
            c = ch.find('mc:Choice', NS)
            if c is not None:
                for dr in c.iter(q('drawing')):
                    handle_drawing(dr, runs, ctx, width_pt)


def run_children(r, runs, ctx, pmsz, width_pt):
    base = rpr_of(r, pmsz)
    for ch in r:
        tag = etree.QName(ch).localname
        if tag == 't':
            s = ch.text or ''
            if s:
                runs.append(dict(base, t=norm(s)))
        elif tag == 'tab':
            runs.append(dict(base, t='　'))
        elif tag == 'br':
            runs.append(dict(base, t='\n'))
        elif tag == 'noBreakHyphen':
            runs.append(dict(base, t='-'))
        elif tag == 'ruby':
            rb = ''.join(t.text or '' for t in ch.find('w:rubyBase', NS).iter(q('t')))
            rt = ''.join(t.text or '' for t in ch.find('w:rt', NS).iter(q('t')))
            runs.append(dict(base, t=norm(rb), rb=norm(rt)))
        elif tag == 'drawing':
            handle_drawing(ch, runs, ctx, width_pt)
        elif tag == 'AlternateContent':
            c = ch.find('mc:Choice', NS)
            if c is not None:
                for dr in c.iter(q('drawing')):
                    handle_drawing(dr, runs, ctx, width_pt)
        elif tag == 'sym':
            pass


def handle_drawing(dr, runs, ctx, width_pt):
    anc = dr.find('wp:anchor', NS)
    inl = dr.find('wp:inline', NS)
    node = anc if anc is not None else inl
    if node is None:
        return
    ext = node.find('wp:extent', NS)
    w = int(ext.get('cx')) / EMU
    h = int(ext.get('cy')) / EMU
    item = convert_graphic(node, w, h, width_pt)
    if item is None:
        return
    if anc is not None:
        ph = anc.find('wp:positionH', NS)
        pv = anc.find('wp:positionV', NS)
        x = 0.0
        al = ph.find('wp:align', NS)
        if al is not None:
            x = {'left': 0, 'center': (width_pt - w) / 2, 'right': width_pt - w}.get(al.text, 0)
        else:
            x = int(ph.find('wp:posOffset', NS).text) / EMU
        yo = pv.find('wp:posOffset', NS)
        y = int(yo.text) / EMU if yo is not None else 0.0
        item.update(x=round(x, 1), y=round(y, 1), w=round(w, 1), h=round(h, 1))
        if ph.get('relativeFrom') == 'margin' and al is None:
            item['rx'] = 1
        if anc.get('behindDoc') == '1':
            item['z'] = -1
        item['wrap'] = 1 if anc.find('wp:wrapSquare', NS) is not None else 0
        ctx.anchors.append(item)
    else:
        item.update(w=round(w, 1), h=round(h, 1))
        runs.append({'img': item, 'sz': 10.5})


def convert_graphic(node, w, h, width_pt):
    gd = node.find('a:graphic/a:graphicData', NS)
    if gd is None:
        return None
    uri = gd.get('uri', '')
    if uri.endswith('/picture'):
        blip = gd.find('.//a:blip', NS)
        src = media_of(blip) if blip is not None else None
        if not src:
            return None
        xf = gd.find('.//a:xfrm', NS)
        d = {'k': 'img', 'src': src}
        sr = gd.find('.//a:srcRect', NS)
        if sr is not None and any(sr.get(k) for k in 'ltrb'):
            d['crop'] = [int(sr.get(k) or 0) / 1000 for k in 'ltrb']
        if xf is not None and xf.get('rot'):
            d['rot'] = int(xf.get('rot')) / 60000
        return d
    if uri.endswith('wordprocessingInk'):
        cp = gd.find('.//w14:contentPart', NS)
        if cp is None:
            return None
        ink = ink_points(cp.get('{%s}id' % NS['r']))
        if not ink:
            return None
        return {'k': 'ink', 'ink': ink}
    wsp = gd.find('wps:wsp', NS)
    if wsp is None:
        return None
    return convert_wsp(wsp, w, h, width_pt)


def convert_wsp(wsp, w, h, width_pt):
    sp = wsp.find('wps:spPr', NS)
    st = wsp.find('wps:style', NS)
    xf = sp.find('a:xfrm', NS)
    geom = sp.find('a:prstGeom', NS)
    prst = geom.get('prst') if geom is not None else None
    d = {'k': 'shape', 'g': prst or 'cust'}
    if sp.find('a:custGeom', NS) is not None:
        d['g'] = 'cust'
        d['path'] = parse_cust(sp.find('a:custGeom', NS))
    if geom is not None:
        adj = {gd.get('name'): int(gd.get('fmla').split()[1]) for gd in geom.findall('a:avLst/a:gd', NS) if gd.get('fmla', '').startswith('val')}
        if adj:
            d['adj'] = adj
    if xf is not None:
        if xf.get('rot'):
            d['rot'] = int(xf.get('rot')) / 60000
        if xf.get('flipH') == '1':
            d['fx'] = 1
        if xf.get('flipV') == '1':
            d['fy'] = 1
    # 塗り
    fill = None
    nofill = False
    for c in sp:
        n = etree.QName(c).localname
        if n == 'noFill':
            nofill = True
        elif n == 'solidFill':
            fill = color_of(c)
    if fill is None and not nofill:
        fill = shape_color_of_style(st, 'fillRef')
    if fill:
        d['fill'] = fill
    # 線
    ln = sp.find('a:ln', NS)
    line = None
    noline = False
    lw = None
    if ln is not None:
        if ln.find('a:noFill', NS) is not None:
            noline = True
        if ln.find('a:solidFill', NS) is not None:
            line = color_of(ln.find('a:solidFill', NS))
        if ln.get('w'):
            lw = int(ln.get('w')) / EMU
        he = ln.find('a:headEnd', NS)
        te = ln.find('a:tailEnd', NS)
        if he is not None and he.get('type') not in (None, 'none'):
            d['he'] = he.get('type')
        if te is not None and te.get('type') not in (None, 'none'):
            d['te'] = te.get('type')
    if line is None and not noline:
        line = shape_color_of_style(st, 'lnRef')
        if line and st is not None and st.find('a:lnRef', NS).get('idx') == '0':
            line = None
    if line:
        d['ln'] = line
        d['lw'] = round(lw if lw else 1.0, 2)
    # 文字
    tb = wsp.find('wps:txbx/w:txbxContent', NS)
    if tb is not None:
        inner_w = w - 14.4
        bl = parse_blocks(list(tb), max(20, inner_w))
        if bl:
            d['bl'] = bl
        bp = wsp.find('wps:bodyPr', NS)
        if bp is not None:
            if bp.get('anchor') in ('ctr', 'b'):
                d['va'] = bp.get('anchor')
            ins = [bp.get(k) for k in ('lIns', 'tIns', 'rIns', 'bIns')]
            if any(ins):
                d['ins'] = [round(int(v if v is not None else d0) / EMU, 1) for v, d0 in zip(ins, (91440, 45720, 91440, 45720))]
        fr = st.find('a:fontRef', NS) if st is not None else None
        if fr is not None and len(fr):
            fc = color_of(fr)
            if fc and fc != '000000':
                d['tc'] = fc
    return d


def parse_cust(cg):
    out = []
    for path in cg.findall('a:pathLst/a:path', NS):
        pw, ph = int(path.get('w') or 0), int(path.get('h') or 0)
        s = []
        for c in path:
            n = etree.QName(c).localname
            pts = [(int(p.get('x')), int(p.get('y'))) for p in c.findall('a:pt', NS)]
            if n == 'moveTo':
                s.append('M%d %d' % pts[0])
            elif n == 'lnTo':
                s.append('L%d %d' % pts[0])
            elif n == 'cubicBezTo':
                s.append('C' + ' '.join('%d %d' % p for p in pts))
            elif n == 'close':
                s.append('Z')
        out.append({'w': pw, 'h': ph, 'd': ' '.join(s), 'fill': path.get('fill') != 'none', 'stroke': path.get('stroke') != '0'})
    return out


def merge_runs(runs):
    """同じ書式の隣り合う run を結合し、赤シートで隠す語(h)を決める。"""
    out = []
    for r in runs:
        if out and 't' in r and 't' in out[-1] and not r.get('rb') and not out[-1].get('rb'):
            a = out[-1]
            ka = {k: v for k, v in a.items() if k != 't'}
            kb = {k: v for k, v in r.items() if k != 't'}
            if ka == kb:
                a['t'] += r['t']
                continue
        out.append(dict(r))
    runs[:] = out
    for r in runs:
        if 't' in r:
            u = r.get('u')
            if r.get('b') and u in ('w', 't') and r['t'].strip():
                r['h'] = 1
    for i, r in enumerate(runs):
        if 't' not in r or r.get('h') or r.get('u') not in ('w', 't'):
            continue
        near = (i > 0 and runs[i - 1].get('h')) or (i + 1 < len(runs) and runs[i + 1].get('h'))
        if near and (r.get('v') or len(r['t'].strip()) <= 2):
            r['h'] = 1
    # 隠さない波線・太線は下線なしにする（飾りの取り残し）
    for r in runs:
        if 't' in r and r.get('u') in ('w', 't') and not r.get('h') and not r.get('b'):
            del r['u']
    # 隠す run 同士に挟まれた空白は隠す側に含める
    for i in range(1, len(runs) - 1):
        r = runs[i]
        if 't' in r and not r['t'].strip() and runs[i - 1].get('h') and runs[i + 1].get('h') and r.get('u') in ('w', 't'):
            r['h'] = 1
    for r in runs:
        if r.get('u') in ('w', 't') and not r.get('h'):
            pass


# ---- 表 -------------------------------------------------------------------------
def parse_table(tbl, width_pt):
    grid = [int(g.get(q('w'))) / 20 for g in tbl.findall('w:tblGrid/w:gridCol', NS)]
    tot = sum(grid) or width_pt
    d = {'t': 'tbl', 'cols': [round(g, 1) for g in grid], 'rows': []}
    bd = tbl.find('w:tblPr/w:tblBorders', NS)
    sty = tbl.find('w:tblPr/w:tblStyle', NS)
    if bd is not None:
        vals = [e.get(q('val')) for e in bd]
        if all(v in ('nil', 'none') for v in vals):
            d['bd'] = 'none'
        else:
            d['bd'] = 'all'
    else:
        d['bd'] = 'all' if sty is not None and sty.get(q('val')) == 'ae' else 'none'
    vcont = {}
    for tr in tbl.findall('w:tr', NS):
        row = {'cells': []}
        trh = tr.find('w:trPr/w:trHeight', NS)
        if trh is not None and trh.get(q('val')):
            row['h'] = round(int(trh.get(q('val'))) / 20, 1)
        gi = 0
        for tc in tr.findall('w:tc', NS):
            pr = tc.find('w:tcPr', NS)
            cs = 1
            vm = None
            c = {}
            if pr is not None:
                g = pr.find('w:gridSpan', NS)
                if g is not None:
                    cs = int(g.get(q('val')))
                v = pr.find('w:vMerge', NS)
                if v is not None:
                    vm = v.get(q('val')) or 'cont'
                sh = pr.find('w:shd', NS)
                if sh is not None and sh.get(q('fill')) not in (None, 'auto', 'FFFFFF'):
                    c['bg'] = sh.get(q('fill'))
                elif sh is not None and sh.get(q('val')) and sh.get(q('val')).startswith('pct'):
                    c['bg'] = 'E9E9E9'
                va = pr.find('w:vAlign', NS)
                if va is not None:
                    c['va'] = va.get(q('val'))
                tb = pr.find('w:tcBorders', NS)
                if tb is not None:
                    c['bd'] = {etree.QName(e).localname: (0 if e.get(q('val')) in ('nil', 'none') else 1) for e in tb}
            c['gi'] = gi
            c['cs'] = cs
            cwid = sum(grid[gi:gi + cs]) - 10.8
            if vm == 'cont':
                if gi in vcont:
                    vcont[gi]['rs'] = vcont[gi].get('rs', 1) + 1
                gi += cs
                continue
            kids = [e for e in tc if etree.QName(e).localname in ('p', 'tbl')]
            c['bl'] = parse_blocks(kids, max(20, cwid))
            if vm == 'restart':
                c['rs'] = 1
                vcont[gi] = c
            row['cells'].append(c)
            gi += cs
        d['rows'].append(row)
    return d


# ---- 図のまとまり（ステージ） ---------------------------------------------------
def regionize(items, width_pt):
    """画像以外の図形をもつ項目と、その図形が重なる前後の項目を 1 つのステージ(cv)にまとめる。"""
    n = len(items)
    ys, y = [], 0.0
    for it in items:
        ys.append(y)
        y += it[3]
    seeds = [any(deep_nonimg(it[1])) for it in items]
    iv = []
    for i, it in enumerate(items):
        lo, hi = ys[i], ys[i] + it[3]
        for a in it[2]:
            lo = min(lo, ys[i] + a['y'])
            hi = max(hi, ys[i] + a['y'] + a['h'])
        iv.append((lo, hi))
    regions = []
    i = 0
    while i < n:
        if not seeds[i]:
            i += 1
            continue
        lo, hi = iv[i]
        s_ = e_ = i
        j = i - 1
        while j >= 0 and items[j][0] == 'p' and ys[j] + items[j][3] > lo + 0.5 and items[j][3] < 60:
            lo = min(lo, iv[j][0])
            s_ = j
            j -= 1
        j = i + 1
        while j < n and (seeds[j] or (ys[j] < hi - 0.5 and items[j][0] == 'p' and items[j][3] < 60)):
            hi = max(hi, iv[j][1])
            lo = min(lo, iv[j][0])
            e_ = j
            j += 1
        regions.append((s_, e_))
        i = e_ + 1
    merged = []
    for r in regions:
        if merged and r[0] <= merged[-1][1]:
            merged[-1] = (merged[-1][0], max(merged[-1][1], r[1]))
        else:
            merged.append(r)
    out = []
    i = 0
    mi = 0
    while i < n:
        if mi < len(merged) and i == merged[mi][0]:
            s_, e_ = merged[mi]
            flow = []
            for it in items[s_:e_ + 1]:
                b = it[1]
                finalize(b, True)
                if is_blank(b):
                    flow.append({'t': 'sp', 'h': round(it[3], 1)})
                else:
                    flow.append(b)
            out.append({'t': 'cv', 'fw': round(width_pt, 1), 'flow': flow})
            i = e_ + 1
            mi += 1
            continue
        b = items[i][1]
        finalize(b, False)
        if not is_blank(b):
            out.append(b)
        i += 1
    return out


# ---- 単元の切り出し -------------------------------------------------------------
UNIT_STARTS = [
    ('m1-1', 13), ('m1-2a', 25), ('m1-2b', 38), ('m1-3', 68), ('m2-1a', 85), ('m2-1b', 100), ('m2-2', 124), ('m2-3', 154),
    ('m2-4', 160), ('m3-1', 199), ('m3-2', 285), ('m3-3', 306), ('c1-1', 378), ('c1-2', 500), ('c1-3', 570), ('c2-1', 651),
    ('c2-2', 663), ('c2-3', 712), ('c2-4', 868), ('c2-5', 885), ('c2-6', 952), ('c2-7', 1026), ('c2-8', 1061), ('c3-1', 1097),
    ('c3-2', 1120), ('c3-3', 1174), ('c3-4', 1253), ('c3-5', 1265), ('c3-6', 1312),
]


def main():
    kids = [e for e in body if etree.QName(e).localname in ('p', 'tbl')]
    # 「sectPr」を除いた body の子の添字（dump.py と同じ）
    allk = list(body)
    units = {}
    for ui, (uid, start) in enumerate(UNIT_STARTS):
        end = UNIT_STARTS[ui + 1][1] if ui + 1 < len(UNIT_STARTS) else len(allk) - 1
        seg = [e for e in allk[start:end] if etree.QName(e).localname in ('p', 'tbl')]
        COUNTERS.clear()
        blocks = parse_blocks(seg, 523.3, top=True)
        units[uid] = {'blocks': blocks}
    json.dump({'units': units, 'media': USED_MEDIA}, open(OUT, 'w'), ensure_ascii=False, separators=(',', ':'))
    print('units', len(units), 'media', len(USED_MEDIA), 'bytes', os.path.getsize(OUT))


if __name__ == '__main__':
    main()
