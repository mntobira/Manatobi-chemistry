#!/usr/bin/env python3
"""問題用の図（答えのヒントを載せない版）を作る。

    python3 scripts/build-question-figures.py [図の名前 ...]

public/chemistry/figures/<名前>-bw.png（解説まで書き込んだ図）を下敷きにして、
答えになる文字・式を白で消し、中立な表記を書き足して <名前>-q.png に書き出す。
下敷きの画像は書き換えない。

座標は「横幅 ref の下敷き画像」を表示したときの値で書く。
view='A' は ref=1300 を 0.76 倍、view='B' は ref=1000 を 0.982 倍で見たときの画素位置で、
2枚並べた確認用シートの上段が p=0、下段が p=1。
view='G' は下敷きを横幅 1000 にしたときの画素位置そのもの。
"""
import math
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

FIG = Path(__file__).resolve().parent.parent / 'public' / 'chemistry' / 'figures'
FONT_DIR = Path('/usr/share/fonts/opentype/noto')
INK = 17

_VIEWS = {'A': (1300, 0.76, (21.0, 603.0)), 'B': (1000, 0.982, (27.5, 612.0)), 'G': (1000, 1.0, (0.0, 0.0))}
_SUB = dict(zip('₀₁₂₃₄₅₆₇₈₉ₐₓ₊₋', '0123456789ax+−'))
_SUP = dict(zip('⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻', '0123456789+−'))
_cache = {}


def font(px, bold):
    key = (max(6, round(px)), bold)
    if key not in _cache:
        name = 'NotoSansCJK-Bold.ttc' if bold else 'NotoSansCJK-Regular.ttc'
        _cache[key] = ImageFont.truetype(str(FONT_DIR / name), key[0], index=0)
    return _cache[key]


class Canvas:
    def __init__(self, name, view='B', p=0, src=None):
        self.name = name
        if view == 'N':
            self.img = Image.new('L', (1800, 1012), 255)
            self.k, self.top = 1.8, 0.0
            return
        im = Image.open(FIG / (src or f'{name}-bw.png')).convert('L')
        self.img = im.point(lambda v: 255 if v >= 244 else v)
        ref, shown, tops = _VIEWS[view]
        self.k = self.img.width / ref / shown  # 表示画素 → 原寸画素
        self.top = tops[p]

    def axes(self, x0, y0, x1, y1, xlabel=None, ylabel=None, size=23):
        """左下が原点 (x0, y1) の座標軸。"""
        self.line([(x0, y1), (x0, y0)], w=3, arrow=True).line([(x0, y1), (x1, y1)], w=3, arrow=True)
        if xlabel:
            self.text((x0 + x1) / 2, y1 + 52, xlabel, size, bold=True)
        if ylabel:
            self.vtext(x0 - 62, (y0 + y1) / 2, ylabel, size, bold=True)
        return self

    def curve(self, fn, a, b, w=4, dash=None, n=160):
        """y = fn(x) を x=a..b で描く。"""
        return self.line([(a + (b - a) * i / n, fn(a + (b - a) * i / n)) for i in range(n + 1)], w=w, dash=dash)

    def xy(self, x, y):
        return (x * self.k, (y - self.top) * self.k)

    # ── 消す ──
    def erase(self, x0, y0, x1, y1, fill=255):
        ImageDraw.Draw(self.img).rectangle([*self.xy(x0, y0), *self.xy(x1, y1)], fill=fill)
        return self

    def wipe(self, x0, y0, x1, y1):
        """枠の内側で完結している線や文字だけを消す（枠を横切る曲線・軸は残る）。"""
        (a, b), (c, d) = self.xy(x0, y0), self.xy(x1, y1)
        a, b, c, d = round(a), round(b), round(c), round(d)
        tile = self.img.crop((a, b, c, d))
        W, H = tile.size
        px = tile.load()
        seen = set()
        keep, drop = set(), []
        for start in ((x, y) for y in range(H) for x in range(W)):
            if start in seen or px[start] >= 200:
                continue
            seen.add(start)
            stack, part, edge = [start], [], False
            while stack:
                x, y = stack.pop()
                part.append((x, y))
                edge = edge or x in (0, W - 1) or y in (0, H - 1)
                for q in ((x + i, y + j) for i in (-1, 0, 1) for j in (-1, 0, 1)):
                    if 0 <= q[0] < W and 0 <= q[1] < H and q not in seen and px[q] < 200:
                        seen.add(q)
                        stack.append(q)
            if edge:
                keep.update(part)
            else:
                drop.extend(part)
        for x, y in drop:  # にじみも一緒に消す
            for q in ((x + i, y + j) for i in range(-3, 4) for j in range(-3, 4)):
                if 0 <= q[0] < W and 0 <= q[1] < H and q not in keep:
                    px[q] = 255
        self.img.paste(tile, (a, b))
        return self

    def restore(self, x0, y0, x1, y1, from_x):
        """何も描かれていない列 from_x を横に引き伸ばして消す（目盛り線と帯が残る）。"""
        (a, b), (c, d) = self.xy(x0, y0), self.xy(x1, y1)
        a, b, c, d = round(a), round(b), round(c), round(d)
        col = int(self.xy(from_x, y0)[0])
        self.img.paste(self.img.crop((col, b, col + 1, d)).resize((c - a, d - b), Image.NEAREST), (a, b))
        return self

    # ── なめらかな描画（4倍で描いて縮める） ──
    def _paint(self, pts, pad, draw, fill):
        xs = [p[0] for p in pts]
        ys = [p[1] for p in pts]
        x0, y0 = int(min(xs) - pad), int(min(ys) - pad)
        x1, y1 = int(max(xs) + pad) + 1, int(max(ys) + pad) + 1
        s = 4
        mask = Image.new('L', ((x1 - x0) * s, (y1 - y0) * s), 0)
        draw(ImageDraw.Draw(mask), [((x - x0) * s, (y - y0) * s) for x, y in pts], s)
        mask = mask.resize((x1 - x0, y1 - y0), Image.LANCZOS)
        self.img.paste(fill, (x0, y0), mask)

    def line(self, pts, w=3, dash=None, fill=INK, arrow=False, arrow_start=False):
        P = [self.xy(*p) for p in pts]
        width = w * self.k

        def draw(d, Q, s):
            if dash is None:
                d.line(Q, fill=255, width=round(width * s), joint='curve')
            else:
                on, off = dash[0] * self.k * s, dash[1] * self.k * s
                phase = 0.0
                for (ax, ay), (bx, by) in zip(Q, Q[1:]):
                    length = math.hypot(bx - ax, by - ay)
                    t = 0.0
                    while t < length:
                        in_on = phase % (on + off) < on
                        step = (on - phase % (on + off)) if in_on else (on + off - phase % (on + off))
                        step = max(0.5, min(step, length - t))
                        if in_on:
                            u, v = t / length, (t + step) / length
                            d.line([(ax + (bx - ax) * u, ay + (by - ay) * u),
                                    (ax + (bx - ax) * v, ay + (by - ay) * v)], fill=255, width=round(width * s))
                        t += step
                        phase += step
            ends = []
            if arrow:
                ends.append((Q[-2], Q[-1]))
            if arrow_start:
                ends.append((Q[1], Q[0]))
            for (ax, ay), (bx, by) in ends:
                ang = math.atan2(by - ay, bx - ax)
                size = max(9.0, w * 3.6) * self.k * s
                d.polygon([(bx + math.cos(ang) * size * 0.3, by + math.sin(ang) * size * 0.3),
                           (bx - math.cos(ang - 0.42) * size, by - math.sin(ang - 0.42) * size),
                           (bx - math.cos(ang + 0.42) * size, by - math.sin(ang + 0.42) * size)], fill=255)

        self._paint(P, max(width, 14 * self.k) * 1.5, draw, fill)
        return self

    def box(self, x0, y0, x1, y1, w=2.5, r=0, fill=None, dash=None):
        if fill is not None:
            self.erase(x0, y0, x1, y1, fill)
        if dash or not r:
            return self.line([(x0, y0), (x1, y0), (x1, y1), (x0, y1), (x0, y0)], w=w, dash=dash)
        P = [self.xy(x0, y0), self.xy(x1, y1)]

        def draw(d, Q, s):
            d.rounded_rectangle([Q[0], Q[1]], radius=r * self.k * s, outline=255, width=round(w * self.k * s))

        self._paint(P, w * self.k * 2, draw, INK)
        return self

    def circle(self, x, y, rad, w=2.5, fill=None):
        cx, cy = self.xy(x, y)
        R = rad * self.k

        def draw(d, Q, s):
            (qx, qy) = Q[0]
            if fill is not None:
                d.ellipse([qx - R * s, qy - R * s, qx + R * s, qy + R * s], fill=255)
            else:
                d.ellipse([qx - R * s, qy - R * s, qx + R * s, qy + R * s], outline=255, width=round(w * self.k * s))

        self._paint([(cx, cy)], R + w * self.k * 2, draw, INK if fill is None else fill)
        return self

    # ── 文字（下付き・上付きは小さくずらして描く） ──
    def _runs(self, s, size, bold):
        runs = []
        for ch in s:
            if ch in _SUB:
                runs.append((_SUB[ch], size * 0.66, size * 0.18, bold))
            elif ch in _SUP:
                runs.append((_SUP[ch], size * 0.66, -size * 0.36, bold))
            elif runs and runs[-1][1] == size:
                runs[-1] = (runs[-1][0] + ch, size, 0, bold)
            else:
                runs.append((ch, size, 0, bold))
        return [(t, font(px, b), dy) for t, px, dy, b in runs]

    def width(self, s, size, bold=False):
        return sum(f.getlength(t) for t, f, _ in self._runs(s, size * self.k, bold)) / self.k

    def text(self, x, y, s, size=22, anchor='m', bold=False, fill=INK, clear=False, maxw=None):
        """(x, y) は文字の縦中央。anchor は l=左端 / m=中央 / r=右端。maxw を超えるときは縮める。"""
        if maxw is not None:
            while size > 8 and self.width(s, size, bold) > maxw:
                size -= 0.5
        w = self.width(s, size, bold)
        x0 = x - {'l': 0, 'm': w / 2, 'r': w}[anchor]
        if clear:
            self.erase(x0 - 3, y - size * 0.68, x0 + w + 3, y + size * 0.72)
        px, py = self.xy(x0, y)
        base = py + size * self.k * 0.36
        d = ImageDraw.Draw(self.img)
        for t, f, dy in self._runs(s, size * self.k, bold):
            d.text((px, base + dy), t, font=f, fill=fill, anchor='ls')
            px += f.getlength(t)
        return self

    def vtext(self, x, y, s, size=22, bold=False):
        """反時計回りに90°回した文字（縦軸の名前）。(x, y) は中央。"""
        px = size * self.k
        w = int(self.width(s, size, bold) * self.k) + 8
        h = int(px * 1.6)
        tile = Image.new('L', (w, h), 0)
        d = ImageDraw.Draw(tile)
        cx = 4
        for t, f, dy in self._runs(s, px, bold):
            d.text((cx, h / 2 + px * 0.36 + dy), t, font=f, fill=255, anchor='ls')
            cx += f.getlength(t)
        tile = tile.rotate(90, expand=True)
        ox, oy = self.xy(x, y)
        self.img.paste(INK, (int(ox - tile.width / 2), int(oy - tile.height / 2)), tile)
        return self

    def crop_bottom(self, y):
        self.img = self.img.crop((0, 0, self.img.width, round(self.xy(0, y)[1])))
        return self

    def save(self):
        out = FIG / f'{self.name}-q.png'
        self.img.save(out, optimize=True)
        return out


FIGURES = {}


def figure(name, view='B', p=0, src=None):
    def wrap(fn):
        FIGURES[name] = lambda: fn(Canvas(name, view, p, src))
        return fn
    return wrap


# ───────────────────────── 図ごとの指定 ─────────────────────────

@figure('heating-curve', 'A', 0)
def _(c):
    c.erase(230, 42, 760, 90).text(495, 64, '2種類の液体の加熱曲線', 30, bold=True)
    c.erase(568, 180, 875, 211).text(578, 196, '曲線ア', 25, 'l', True)
    c.erase(560, 292, 880, 318).text(570, 306, '曲線イ', 25, 'l', True)
    c.erase(848, 138, 955, 219)
    c.line([(845, 223), (937, 146)], w=4.5).line([(845, 223), (940, 172)], w=4.5, dash=(16, 9))
    c.save()


@figure('spectrophotometry-ms', 'A', 1)
def _(c):
    c.erase(20, 620, 970, 660).text(485, 640, '吸光度の検量線（左）と塩素の同位体の存在比（右）', 23, bold=True)
    c.erase(284, 746, 545, 806)
    c.line([(101, 1054), (433, 741)], w=5.5)
    c.erase(15, 800, 46, 975).vtext(31, 890, '吸光度 A', 23, True)
    c.erase(505, 700, 975, 1140)
    c.line([(545, 1056), (545, 712)], w=4).line([(543, 1056), (932, 1056)], w=4)
    for x, pct, name in ((645, 75, '³⁵Cl'), (820, 25, '³⁷Cl')):
        top = 1056 - pct * 4.0
        c.box(x - 34, top, x + 34, 1056, w=3, fill=200 if pct < 50 else 90)
        c.text(x, top - 18, f'{pct} %', 23, bold=True)
        c.text(x, 1077, name, 23, bold=True)
    c.text(738, 1111, '塩素の同位体と存在比', 22, bold=True)
    c.save()


@figure('chromatography-ion-exchange', 'A', 0)
def _(c):
    c.erase(5, 40, 985, 84).text(493, 62, '薄層クロマトグラフィー（左）と陽イオン交換樹脂カラム（右）', 26, bold=True)
    c.erase(209, 228, 420, 256).text(214, 242, '成分P', 21, 'l', True)
    c.erase(209, 355, 420, 382).text(214, 368, '成分Q', 21, 'l', True)
    c.line([(378.5, 353), (378.5, 383)], w=1.4)
    c.erase(503, 236, 660, 352)
    for y0, y1 in ((227, 257), (354, 383)):
        c.line([(418.5, y0), (418.5, y1)], w=1.4)
    for y0, y1 in ((226, 258), (353, 384)):
        c.line([(333.5, y0), (333.5, y1)], w=2.8)
    c.erase(804, 284, 980, 312)
    c.erase(10, 516, 500, 562)
    c.erase(530, 524, 935, 562)
    c.erase(734, 482, 792, 512).text(740, 497, '流出液', 21, 'l', True)
    c.save()


@figure('ice-hbond-network', 'A', 1)
def _(c):
    for x0, x1, label in ((422, 604, '氷の結晶（平面で表示）'), (680, 940, '液体の水の一部')):
        c.erase(x0, 676, x1, 699).text((x0 + x1) / 2, 687, label, 17, bold=True)
    c.erase(494, 818, 532, 840)
    c.erase(430, 942, 596, 992)
    c.erase(682, 954, 940, 996)
    panels = c.img.crop((int(c.xy(366, 0)[0]), int(c.xy(0, 658)[1]), int(c.xy(956, 0)[0]), int(c.xy(0, 1003)[1])))
    c.img = Image.new('L', (panels.width, panels.height + 90), 255)
    c.img.paste(panels, (0, 90))
    ImageDraw.Draw(c.img).text((c.img.width / 2, 45), '氷と液体の水の構造（模式図）', font=font(44, True), fill=INK, anchor='mm')
    c.save()


@figure('crystal-lattices', 'A', 0)
def _(c):
    c.erase(50, 476, 448, 508)
    c.erase(550, 476, 945, 508)
    c.save()


@figure('petroleum-fractionation', 'A', 1)
def _(c):
    c.erase(8, 622, 900, 660).text(495, 640, '原油の常圧分留塔', 26, bold=True)
    for y0, y1, y, label in ((720, 754, 736, '① 石油ガス'), (794, 828, 810, '② 留分A'), (876, 908, 891, '③ 留分B'),
                             (950, 982, 966, '④ 留分C'), (1026, 1086, 1048, '⑤ 重油・残渣油')):
        c.erase(504, y0, 988, y1).text(532, y, label, 22, 'l', True)
    c.save()


@figure('daniell-cell', 'B', 1, src='daniell-cell-bw-sample.png')
def _(c):
    c.erase(55, 628, 925, 664).text(491, 646, 'ダニエル電池の装置図', 28, bold=True)
    c.erase(456, 694, 524, 732).text(491, 713, 'M', 28, bold=True)
    c.erase(298, 953, 474, 988)
    c.erase(512, 953, 702, 988)
    c.save()


@figure('corrosion-galvanic', 'B', 1)
def _(c):
    c.erase(40, 634, 935, 668).text(491, 651, 'めっき鋼板の傷口の比較', 27, bold=True)
    c.erase(45, 958, 446, 992)
    for x in (70, 78, 432, 440.5):
        c.line([(x, 955), (x, 995)], w=2)
    c.text(255, 976, '鉄板 Fe', 23, bold=True)
    c.erase(558, 960, 900, 995).text(729, 977, '鉄板 Fe', 23, bold=True)
    c.erase(680, 915, 797, 964)
    c.line([(676, 928.5), (800, 928.5)], w=2.2).line([(676, 938), (800, 938)], w=2.2)
    c.erase(20, 1034, 455, 1118)
    c.erase(540, 1034, 925, 1118)
    c.save()


@figure('excess-limiting-graph', 'N')
def _(c):
    c.text(500, 34, '一定体積の塩酸に固体を加えたときの気体発生量', 28, bold=True)
    c.axes(120, 80, 940, 470, '加えた固体の質量 w [g]', '発生した気体の体積 V [mL]')
    c.line([(120, 470), (470, 205), (900, 205)], w=5)
    c.line([(120, 470), (645, 135), (900, 135)], w=4.5, dash=(14, 9))
    for x, y, fill, name in ((470, 205, 255, 'w₁'), (645, 135, INK, 'w₂')):
        c.line([(x, y), (x, 470)], w=1.8, dash=(9, 7))
        c.circle(x, y, 10, fill=fill).circle(x, y, 10, w=3)
        c.text(x, 494, name, 24, bold=True)
    c.text(820, 110, '条件B', 23, bold=True).text(820, 182, '条件A', 23, bold=True)
    c.save()


@figure('conductivity-titration', 'N')
def _(c):
    c.text(500, 34, '酸の水溶液 10 mL に同濃度の塩基の水溶液を加えたときの電気伝導率', 25, bold=True)
    c.axes(110, 80, 940, 470, '塩基の水溶液の滴下量 V [mL]', '電気伝導率 σ')
    c.line([(495, 100), (495, 470)], w=1.8, dash=(9, 7))
    c.line([(112, 118), (495, 466), (900, 150)], w=4.5)
    c.line([(112, 140), (495, 318), (900, 182)], w=4, dash=(14, 9))
    c.line([(112, 436), (495, 302), (900, 297)], w=4, dash=(4, 6))
    c.circle(495, 466, 8, fill=INK)
    c.text(700, 372, '曲線①', 23, bold=True)
    c.text(628, 252, '曲線②', 23, bold=True)
    c.text(850, 326, '曲線③', 23, bold=True)
    c.text(495, 494, '10', 23, bold=True)
    c.save()


@figure('beer-lambert-calibration', 'B', 0)
def _(c):
    c.erase(40, 60, 940, 100).text(491, 80, '吸光光度法のセルと標準検量線（光路長 1.0 cm）', 26, bold=True)
    c.erase(732, 178, 915, 206)
    c.line([(886.8, 172), (840.1, 206)], w=3.8)
    c.erase(95, 428, 345, 498)
    c.save()


@figure('beer-lambert-principle', 'B', 0, src='beer-lambert-calibration-bw.png')
def _(c):
    c.erase(40, 60, 940, 100).text(491, 80, '吸光光度法のセルと検量線の例', 26, bold=True)
    c.erase(420, 120, 960, 540).erase(95, 428, 345, 498)
    c.axes(515, 160, 920, 440, '濃度 c', '吸光度 A', size=22)
    c.line([(515, 440), (880, 185)], w=3.8)
    c.save()


@figure('baoh2-h2so4-conductivity', 'B', 1)
def _(c):
    c.erase(84, 688, 232, 711).erase(218, 822, 318, 845).erase(745, 696, 958, 719)
    c.line([(208, 832.2), (229, 851.8)], w=3.1)
    c.erase(550, 849, 660, 871).line([(598.9, 848), (571.5, 873)], w=3)
    c.erase(0, 955, 1000, 1180).crop_bottom(958)
    c.save()


@figure('li-ion-battery', 'B', 0)
def _(c):
    c.erase(60, 40, 940, 74).text(491, 57, 'リチウムイオン二次電池の構造（模式図）', 26, bold=True)
    c.erase(100, 105, 900, 227).erase(770, 222, 805, 240)
    c.line([(196, 270), (196, 142), (787, 142), (787, 270)], w=3)
    c.box(416, 125, 566, 160, w=2.5, r=14, fill=255).text(491, 142.5, '外部回路', 17, bold=True)
    for x0, x1, pole, name in ((146, 315, '負極（−）', '黒鉛 LiₓC₆'), (667, 837, '正極（＋）', 'Li₁₋ₓCoO₂')):
        c.erase(x0 - 2, 268, x1 + 2, 441).box(x0, 270, x1, 439, w=3, r=10)
        c.text((x0 + x1) / 2, 325, pole, 20, bold=True).text((x0 + x1) / 2, 375, name, 20, bold=True)
    c.erase(320, 260, 664, 442)
    c.line([(491, 258), (491, 442)], w=2.5, dash=(10, 8))
    c.text(405, 352, 'Li⁺', 20, bold=True).text(577, 352, 'Li⁺', 20, bold=True)
    c.erase(0, 487, 1000, 580).crop_bottom(492)
    c.save()


@figure('lead-acid-battery', 'B', 1)
def _(c):
    c.erase(40, 630, 940, 672).text(491, 651, '鉛蓄電池の構造（(−) Pb | H₂SO₄aq | PbO₂ (+)）', 28, bold=True)
    c.erase(445, 690, 545, 727)
    c.erase(0, 988, 1000, 1180).text(491, 1012, '希硫酸 H₂SO₄ 水溶液', 27, bold=True).crop_bottom(1042)
    c.save()


@figure('glassware-rinse', 'B', 0)
def _(c):
    c.erase(0, 40, 1000, 94).text(491, 66, '滴定に用いるガラス器具', 26, bold=True)
    c.erase(0, 380, 1000, 580).crop_bottom(386)
    c.save()


@figure('gas-stp-conversion', 'N')
def _(c):
    c.text(500, 50, '実験Ⅰの模式図（混合気体の完全燃焼）', 30, bold=True)
    c.box(60, 120, 350, 310, w=3, r=14)
    c.text(205, 165, '混合気体', 26, bold=True).text(205, 215, 'CH₄ ＋ C₃H₈', 30).text(205, 265, '6.72 L（標準状態）', 25)
    c.line([(375, 215), (625, 215)], w=4, arrow=True)
    c.text(500, 182, '十分な O₂', 25, bold=True).text(500, 250, '完全燃焼', 25, bold=True)
    c.box(650, 120, 940, 310, w=3, r=14)
    c.text(795, 175, 'CO₂　22.0 g', 30).text(795, 255, 'H₂O　？ g', 30)
    c.crop_bottom(345)
    c.save()


@figure('phase-diagram', 'G')
def _(c):
    c.erase(0, 520, 1000, 563).crop_bottom(522)
    c.save()


@figure('real-gas-z', 'G')
def _(c):
    c.erase(688, 160, 800, 184).erase(741, 208, 836, 231).erase(688, 293, 790, 314)
    c.erase(425, 97, 700, 119)
    c.erase(178, 439, 420, 459).erase(290, 418, 302, 444)
    c.save()


@figure('cooling-curve', 'G')
def _(c):
    c.erase(612, 396.5, 1000, 430)
    c.line([(778, 392.2), (792, 394.2)], w=3.9).line([(801.7, 395.6), (815, 397.5)], w=3.9)
    c.text(668, 416, '水溶液', 24, 'l')
    c.erase(260, 408, 385, 438)
    c.save()


@figure('maxwell-boltzmann', 'G')
def _(c):
    c.erase(630, 100, 952, 151)
    c.text(640, 115, '低温 T₁', 17, 'l').text(640, 140, '高温 T₂（T₂ ＞ T₁）', 17, 'l')
    c.erase(240, 171, 345, 193).text(293, 182, 'Eₐ′', 18, bold=True)
    c.erase(555, 369, 765, 388)
    c.save()


@figure('haber-equilibrium', 'G')
def _(c):
    for y, name in ((111, 'T₁'), (388, 'T₃')):
        c.erase(810, y - 16, 965, y + 16).text(818, y, name, 28, 'l', True)
    c.save()


@figure('ion-exchange-electrolysis', 'G')
def _(c):
    c.erase(185, 126, 240, 149).text(212, 138, '気体', 17, bold=True)
    c.erase(760, 126, 812, 149).text(786, 138, '気体', 17, bold=True)
    c.erase(262, 222, 425, 251).erase(545, 222, 780, 251).erase(560, 318, 762, 346)
    c.erase(325, 447, 672, 476).text(500, 462, '陽イオン交換膜', 18, bold=True)
    c.erase(0, 486, 1000, 563).crop_bottom(488)
    c.save()


@figure('enthalpy-entropy', 'G')
def _(c):
    c.erase(117, 170, 505, 268).erase(514, 170, 912, 268)
    c.erase(117, 362, 504, 452).erase(514, 362, 912, 452)
    c.save()


@figure('weak-acid-titration-ka', 'G')
def _(c):
    c.restore(185, 110, 372, 160, 450)                 # Ka と式
    c.restore(129.4, 223.6, 522.5, 227.2, 600)         # 中和点の pH を指す横線
    c.erase(545, 257, 700, 278)                        # pH 8.70
    c.restore(338, 364, 452, 383, 600)                 # pH＝pKa＝4.70
    c.restore(150, 262, 300, 312, 450)                 # 緩衝作用
    c.restore(133, 401, 300, 427, 450)                 # 滴下前の pH
    c.erase(550, 431, 730, 456)
    c.erase(738, 235, 960, 252).erase(738, 381, 960, 399)
    c.erase(522.8, 217.5, 537.8, 232.8, 225)           # 中和点の印（pH が読める）
    c.line([(531.1, 216), (529.8, 234.5)], w=3.8)
    c.save()


@figure('reverse-osmosis-vapor', 'G')
def _(c):
    c.erase(0, 16, 1000, 62).text(500, 40, '半透膜で仕切った容器（左）と蒸気圧曲線（右）', 25, bold=True)
    c.erase(95, 320, 236, 353).erase(80, 476, 452, 515)
    c.erase(560, 500, 1000, 545).text(733, 519, '温度 [℃]', 22, bold=True)
    c.save()


@figure('weak-acid-dilution-equil', 'G')
def _(c):
    c.erase(0, 0, 1000, 42).text(500, 27, '①酸の希釈と pH　／　②アンモニア生成量の時間変化', 17, bold=True)
    c.erase(88, 105, 352, 124).text(92, 115, 'pH 7', 13, 'l')
    # 左は強酸の直線だけにする（弱酸の直線と目盛りがあると答えが読める）
    c.erase(55, 180, 76, 398)
    c.erase(82, 200, 455, 434)
    c.line([(99.4, 383.3), (433.2, 257.6)], w=3.6).circle(99.4, 383.3, 4.8, fill=INK)
    c.text(108, 420, '希釈前', 13, 'l').text(440, 252, '強酸', 14, 'l', True)
    c.erase(225, 516, 345, 536)
    c.erase(80, 536, 490, 558)
    # 右は温度 T₁ の曲線だけを描き直す（高温の曲線があると答えが読める）
    c.erase(556.2, 100, 990, 444.8)
    c.curve(lambda x: 447 - 277 * (1 - math.exp(-(x - 554) / 105)), 554, 955, w=3.4)
    c.line([(556, 170), (958, 170)], w=1.2, dash=(12, 7))
    c.text(955, 152, '温度 T₁', 16, 'r', True)
    c.erase(560, 536, 975, 556)
    c.save()


@figure('first-order-arrhenius', 'G')
def _(c):
    c.erase(0, 40, 1000, 78).text(500, 59, '①反応物の濃度の時間変化　／　②アレニウスプロット', 24, bold=True)
    c.erase(95, 484, 480, 516).text(262, 500, '時間 t', 20, bold=True)
    c.erase(538, 484, 932, 516).text(733, 500, '絶対温度の逆数 1 / T [K⁻¹]', 20, bold=True)
    c.erase(752, 203, 996, 228).erase(772, 383, 976, 411)
    c.line([(809, 376), (858.5, 427.5)], w=3.2)
    c.text(868, 262, '直線ア', 18, 'l', True).text(852, 400, '直線イ', 18, 'l', True)
    c.save()


def _series(c):
    c.erase(150, 12, 850, 47).text(500, 30, '電解槽の直列接続', 24, bold=True)
    c.erase(190, 278, 392, 333).erase(605, 278, 810, 333)
    c.erase(0, 458, 1000, 563)
    c.erase(568, 100.5, 601, 360)                      # 黒塗りの陽極は白抜きにそろえる
    c.line([(566, 103.5), (584, 103.5), (584, 108)], w=2.8)
    c.box(570.8, 107.8, 598.2, 357.5, w=2.6)


@figure('series-electrolysis', 'G')
def _(c):
    _series(c)
    c.crop_bottom(460).save()


@figure('series-electrolysis-pt', 'G', src='series-electrolysis-bw.png')
def _(c):
    # 槽Ⅱも白金電極にした版
    _series(c)
    c.erase(532, 399, 634, 420).text(584, 409, '白金 Pt（陽極）', 14, bold=True)
    c.erase(778, 399, 882, 420).text(832, 409, '白金 Pt（陰極）', 14, bold=True)
    c.crop_bottom(460).save()


@figure('hcp-cross-section', 'G')
def _(c):
    c.erase(523, 252, 614, 324).erase(605, 257, 649, 303).erase(848, 258, 892, 302)
    c.line([(626.5, 256), (626.5, 304)], w=3.4).line([(869.3, 256), (869.3, 304)], w=3.4)
    c.erase(60, 450, 468, 512).erase(560, 459, 912, 489)
    c.save()


@figure('rate-yield-shift', 'N')
def _(c):
    c.text(500, 42, '生成物の物質量の時間変化', 28, bold=True)
    c.axes(130, 95, 900, 475, '反応時間 t', None, 23).vtext(85, 285, '生成物の物質量 [mol]', 23, True)

    def rise(height, tau):
        return lambda x: 475 - height * (1 - math.exp(-(x - 130) / tau))
    c.curve(rise(310, 180), 130, 880, w=4)
    c.curve(rise(310, 80), 130, 880, w=4, dash=(16, 9), n=600)
    c.curve(rise(185, 62), 130, 880, w=4, dash=(4, 7), n=900)
    c.text(520, 222, '曲線①', 22, 'l', True).text(420, 148, '曲線②', 22, 'm', True)
    c.text(760, 318, '曲線③', 22, 'l', True)
    c.save()


@figure('compressibility-factor', 'G')
def _(c):
    c.erase(436, 96.5, 505, 120).line([(466.3, 100), (482.3, 121.5)], w=1.4)
    c.erase(720, 96.5, 840, 120).line([(775.5, 100), (792.6, 121.5)], w=1.4)
    c.erase(575, 446.5, 668, 464)
    c.erase(0, 526, 1000, 548)
    c.save()


@figure('buffer-species-fraction', 'G')
def _(c):
    c.erase(531.5, 252, 892, 332)
    c.line([(531.7, 294.7), (892, 294.7)], w=1.2, dash=(7.2, 7.75))
    c.save()


@figure('calorimetry-enthalpy', 'N')
def _(c):
    c.text(500, 42, '液温の時間変化', 28, bold=True)
    c.axes(200, 95, 880, 470, '時間 t [分]', None, 23).vtext(120, 282, '液温 T [℃]', 23, True)

    def temp(x):
        if x < 360:
            return 400
        if x < 470:
            return 400 - 212 * (1 - (1 - (x - 360) / 110) ** 2.4)
        return 188 + (x - 470) * 0.2
    c.curve(temp, 200, 850, w=4, n=500)
    c.line([(360, 100), (360, 470)], w=2, dash=(9, 7))
    c.text(188, 400, 'T₁', 24, 'r', True).text(360, 493, 't₀', 24, bold=True)
    c.save()


@figure('vapor-piston-boyle', 'N')
def _(c):
    c.text(500, 40, '気液平衡のピストン膨張　P–V グラフ（温度一定）', 26, bold=True)
    c.axes(150, 95, 920, 455)
    c.text(168, 92, '圧力 P [Pa]', 22, 'l', True).text(535, 520, 'シリンダー内容積 V [L]', 23, bold=True)
    c.line([(150, 185), (240, 185)], w=1.6, dash=(10, 8)).line([(240, 185), (500, 185)], w=4.5)
    c.curve(lambda x: 455 - 270 * 350 / (x - 150), 500, 895, w=4.5)
    c.line([(500, 185), (500, 455)], w=1.6, dash=(10, 8))
    c.text(136, 185, 'Pvap', 23, 'r', True).text(500, 480, 'V*', 23, bold=True).text(132, 476, '0', 21)
    c.save()


@figure('solubility-hydrate-step', 'N')
def _(c):
    c.text(500, 44, '硫酸銅(II)飽和水溶液の冷却と結晶の析出', 28, bold=True)

    def beaker(x0, x1):
        c.line([(x0, 170), (x0, 420), (x1, 420), (x1, 170)], w=3.5)
        c.line([(x0 + 2, 230), (x1 - 2, 230)], w=2.2)
        c.text((x0 + x1) / 2, 300, '飽和水溶液', 24, bold=True)

    beaker(110, 360)
    beaker(640, 890)
    for x, y in ((680, 405), (715, 398), (750, 406), (785, 396), (820, 405), (852, 399), (735, 378), (800, 376)):
        c.line([(x - 17, y), (x, y - 12), (x + 17, y), (x, y + 12), (x - 17, y)], w=2.4)
    c.text(235, 130, '高温', 24, bold=True).text(765, 130, '低温', 24, bold=True)
    c.line([(405, 295), (595, 295)], w=4, arrow=True).text(500, 262, '冷却', 24, bold=True)
    c.line([(765, 424), (765, 462)], w=1.8)
    c.text(765, 486, '析出した CuSO₄·5H₂O の結晶 x [g]', 23, bold=True)
    c.save()


@figure('industrial-inorganic-flow', 'N')
def _(c):
    c.text(500, 40, '4つの無機工業製法の流れ', 28, bold=True)
    # 中間体・触媒・副生物は問われるので、原料と製品だけを示す
    panels = (
        (20, 80, '① アンモニアソーダ法', 'NaCl・CaCO₃', 'Na₂CO₃'),
        (510, 80, '② 接触法', 'S（または FeS₂）', 'H₂SO₄'),
        (20, 320, '③ オストワルト法', 'NH₃', 'HNO₃'),
        (510, 320, '④ ホール・エルー法', 'Al₂O₃', 'Al'),
    )
    for x, y, title, source, product in panels:
        c.box(x, y, x + 470, y + 215, r=18)
        c.text(x + 235, y + 42, title, 26, bold=True)
        c.text(x + 235, y + 92, f'原料：{source}', 23)
        c.line([(x + 235, y + 116), (x + 235, y + 152)], w=3, arrow=True)
        c.text(x + 235, y + 180, f'製品：{product}', 23, bold=True)
    c.save()


@figure('inorganic-color-map', 'N')
def _(c):
    c.text(500, 40, '金属イオンの水溶液に塩基を加える実験', 28, bold=True)

    def tube(cx, top, solid=False):
        pts = [(cx - 34, top), (cx - 34, top + 140)]
        pts += [(cx - 34 * math.cos(math.pi * i / 20), top + 140 + 34 * math.sin(math.pi * i / 20)) for i in range(21)]
        pts += [(cx + 34, top + 140), (cx + 34, top)]
        c.line(pts, w=3.2)
        c.line([(cx - 34, top + 55), (cx + 34, top + 55)], w=2)
        if solid:
            for x, y in ((-18, 150), (0, 162), (18, 150), (-8, 140), (10, 137), (-20, 132), (21, 132)):
                c.circle(cx + x, top + y, 6, fill=INK)

    tube(110, 180)
    tube(430, 180, solid=True)
    c.line([(170, 275), (370, 275)], w=3.5, arrow=True)
    c.text(270, 225, '少量の NaOHaq', 20, bold=True).text(270, 250, 'または NH₃水', 20, bold=True)
    c.text(110, 405, '金属イオンの', 21).text(110, 432, '水溶液', 21)
    c.text(430, 405, '沈殿の有無と', 21).text(430, 432, '色を観察', 21)
    tube(860, 90)
    tube(860, 330)
    c.line([(490, 260), (795, 160)], w=3.5, arrow=True).text(620, 180, '過剰の NaOHaq', 21, bold=True)
    c.line([(490, 290), (795, 400)], w=3.5, arrow=True).text(615, 380, '過剰の NH₃水', 21, bold=True)
    c.text(860, 305, '沈殿は？', 21).text(860, 540, '沈殿は？', 21)
    c.save()


@figure('ostwald-haber-flow', 'N')
def _(c):
    c.text(500, 36, 'オストワルト法（上）と接触法（下）の工程', 27, bold=True)

    def step(x0, x1, y, label, below=None):
        c.line([(x0, y), (x1, y)], w=2.8, arrow=True)
        c.text((x0 + x1) / 2, y - 22, label, 19, maxw=x1 - x0)
        if below:
            c.text((x0 + x1) / 2, y + 22, below, 19, maxw=x1 - x0 + 10)

    c.box(25, 75, 975, 300, r=18).text(60, 105, '① オストワルト法', 23, 'l', True)
    c.text(90, 175, 'NH₃', 26, bold=True).text(330, 175, 'NO', 26, bold=True).text(550, 175, 'NO₂', 26, bold=True)
    c.text(850, 175, 'HNO₃ ＋ NO', 26, bold=True)
    step(135, 290, 175, '＋O₂')
    step(370, 505, 175, '＋O₂')
    step(595, 755, 175, '＋H₂O')
    c.line([(905, 200), (905, 255), (330, 255), (330, 205)], w=2.6, dash=(10, 7), arrow=True)
    c.text(617, 278, 'NO は回収して再利用', 19)

    c.box(25, 320, 975, 545, r=18).text(60, 352, '② 接触法', 23, 'l', True)
    c.text(125, 440, 'S または FeS₂', 24, bold=True).text(355, 440, 'SO₂', 26, bold=True)
    c.text(550, 440, 'SO₃', 26, bold=True).text(905, 440, 'H₂SO₄', 26, bold=True)
    step(225, 315, 440, '＋O₂')
    step(395, 505, 440, '＋O₂')
    step(595, 860, 440, '濃硫酸に吸収', '→ 希硫酸で薄める')
    c.save()


@figure('precipitate-excess-curve', 'G')
def _(c):
    c.erase(704, 140, 972, 173).text(711, 157, '曲線①', 23, 'l', True)
    c.erase(511, 281, 852, 315).text(518, 298, '曲線②', 23, 'l', True)
    c.save()


@figure('cu-electrorefining', 'G')
def _(c):
    c.erase(283, 238, 718, 304)
    c.erase(315, 390, 640, 413).text(320, 405, '← 陽極泥', 18, 'l')
    c.erase(0, 462, 1000, 563)
    c.crop_bottom(470).save()


@figure('chromate-permanganate', 'N')
def _(c):
    c.text(500, 40, 'クロムとマンガンを含むイオンの反応', 28, bold=True)
    c.box(25, 90, 485, 520, r=18).text(255, 130, 'クロムを含むイオン', 25, bold=True)
    c.box(55, 270, 195, 350, r=10).text(125, 310, 'CrO₄²⁻', 27, bold=True)
    c.box(315, 270, 455, 350, r=10).text(385, 310, 'Cr₂O₇²⁻', 27, bold=True)
    c.line([(205, 297), (305, 297)], w=3, arrow=True).line([(305, 323), (205, 323)], w=3, arrow=True)
    c.text(255, 255, '？', 26, bold=True).text(255, 365, '？', 26, bold=True)
    c.box(515, 90, 975, 520, r=18).text(745, 130, '過マンガン酸イオンの反応', 25, bold=True)
    c.box(665, 180, 825, 250, r=10).text(745, 215, 'MnO₄⁻', 27, bold=True)
    for x, cond in ((600, '酸性'), (745, '中性'), (890, '強塩基性')):
        c.line([(745, 252), (x, 350)], w=3, arrow=True)
        c.text(x, 385, cond, 24, bold=True).text(x, 445, '生成物？', 22)
    c.save()


@figure('gas-collection-drying', 'G')
def _(c):
    c.erase(196, 303, 256, 325).erase(319.5, 301.5, 380.5, 327)
    c.erase(150, 345, 420, 376).erase(420, 320, 548, 398)
    c.erase(274, 213, 298, 226)
    c.text(478, 345, '③ 捕集', 18, bold=True)
    c.text(226, 314, '液体X', 16, bold=True).text(350, 314, '液体Y', 16, bold=True)
    x0, y0 = c.xy(30, 160)
    x1, y1 = c.xy(535, 395)
    c.img = c.img.crop((round(x0), round(y0), round(x1), round(y1)))
    c.save()


@figure('gas-precipitate-color', 'N')
def _(c):
    c.text(500, 40, '気体の捕集装置', 28, bold=True)

    def tube(pts):
        c.line(pts, w=13)
        c.line(pts, w=6, fill=255)

    c.line([(75, 300), (75, 445), (300, 445), (300, 300)], w=3.5)
    c.line([(77, 325), (298, 325)], w=2)
    c.line([(155, 395), (155, 150), (245, 150), (245, 395)], w=3.5)
    c.line([(157, 235), (243, 235)], w=2)
    tube([(30, 230), (105, 230), (105, 420), (200, 420), (200, 375)])
    c.line([(455, 395), (455, 150), (575, 150), (575, 395)], w=3.5)
    tube([(385, 445), (515, 445), (515, 200)])
    c.line([(780, 210), (780, 445), (900, 445), (900, 210)], w=3.5)
    tube([(695, 160), (840, 160), (840, 410)])
    for x, y in ((40, 205), (400, 420), (710, 135)):
        c.text(x, y, '気体 →', 20, 'l')
    c.text(190, 505, 'ア', 28, bold=True).text(515, 505, 'イ', 28, bold=True).text(840, 505, 'ウ', 28, bold=True)
    c.save()


@figure('salicylic-reaction-map', 'G')
def _(c):
    c.erase(0, 18, 1000, 55).text(500, 37, 'サリチル酸を原料とする2つの反応', 26, bold=True)
    c.erase(26, 238, 336, 466).text(181, 270, 'サリチル酸', 26, bold=True)
    c.erase(492, 56, 990, 484).erase(0, 486, 1000, 563)
    c.box(500, 68, 975, 260, r=14).text(737, 164, '化合物 ア', 30, bold=True)
    c.box(500, 280, 975, 472, r=14).text(737, 376, '化合物 イ', 30, bold=True)
    c.crop_bottom(490).save()


@figure('organic-extraction', 'G')
def _(c):
    # 水層に何が移るかは問われるので、かっこ書きを消す
    for x0, y0, x1, y1 in ((464, 116.5, 595, 137), (233, 267.5, 362, 288), (700, 272.5, 828, 293),
                           (495, 414, 625, 435), (838, 422, 950, 443), (682, 525, 793, 546), (892, 527, 978, 547)):
        c.erase(x0, y0, x1, y1)
    c.save()


@figure('organic-structure-puzzle', 'N')
def _(c):
    c.text(500, 40, '有機化合物の構造を決める流れ', 28, bold=True)
    steps = ('試料', '組成式', '分子式', '構造式')
    methods = ('元素分析', '分子量の測定', '性質・反応')
    for i, name in enumerate(steps):
        x = 40 + i * 260
        c.box(x, 130, x + 140, 210, r=12).text(x + 70, 170, name, 26, bold=True)
    for i, name in enumerate(methods):
        x = 180 + i * 260
        c.line([(x + 6, 170), (x + 114, 170)], w=3, arrow=True)
        c.text(x + 60, 140, name, 19, bold=True, maxw=120)
    c.text(500, 275, '構造を調べるのに使う反応の例', 23, bold=True)
    for y, before, how, after in ((350, 'エステル', '加水分解', '生成物を調べる'), (455, 'アルケン', 'オゾン分解', '生成物を調べる')):
        c.box(140, y - 36, 330, y + 36, r=12).text(235, y, before, 24, bold=True)
        c.line([(345, y), (615, y)], w=3, arrow=True).text(480, y - 24, how, 22)
        c.box(630, y - 36, 860, y + 36, r=12).text(745, y, after, 23)
    c.save()


@figure('soap-saponification-micelle', 'N')
def _(c):
    c.text(500, 40, '油脂からセッケンをつくる実験', 28, bold=True)

    def beaker(x0):
        c.line([(x0, 200), (x0, 390), (x0 + 190, 390), (x0 + 190, 200)], w=3.5)
        c.line([(x0 + 2, 250), (x0 + 188, 250)], w=2.2)

    for x0 in (50, 405, 760):
        beaker(x0)
    c.text(145, 310, '油脂と', 23, bold=True).text(145, 345, 'NaOH 水溶液', 23, bold=True)
    c.text(500, 325, '反応後の液', 23, bold=True)
    c.line([(255, 300), (390, 300)], w=4, arrow=True).text(322, 270, '加熱', 23, bold=True)
    c.line([(610, 300), (745, 300)], w=4, arrow=True)
    c.text(677, 245, '飽和食塩水', 20, bold=True).text(677, 272, 'を加える', 20, bold=True)
    for x0, y0, w in ((785, 238, 50), (850, 232, 46), (900, 242, 30), (815, 262, 44)):
        c.box(x0, y0, x0 + w, y0 + 18, w=2.4, fill=255)
    c.line([(875, 225), (875, 170)], w=1.8).text(845, 150, '析出した固体（セッケン）', 22, bold=True)
    c.save()


@figure('diazo-coupling-map', 'N')
def _(c):
    c.text(500, 40, 'アニリンを出発物質とする反応', 28, bold=True)

    def node(x, y, title, sub=None):
        c.box(x - 90, y - 48, x + 90, y + 48, r=14)
        if sub:
            c.text(x, y - 17, title, 27, bold=True).text(x, y + 22, sub, 19)
        else:
            c.text(x, y, title, 27, bold=True)

    node(140, 210, '化合物 A', 'C₆H₅NH₂')
    node(500, 210, '化合物 C')
    node(860, 210, '化合物 D')
    node(140, 450, '化合物 B')
    node(500, 450, '化合物 E')
    c.line([(240, 210), (400, 210)], w=3.5, arrow=True)
    c.text(320, 180, 'NaNO₂・塩酸', 22, bold=True).text(320, 240, '（氷冷）', 21)
    c.line([(600, 210), (760, 210)], w=3.5, arrow=True).text(680, 180, '加熱', 22, bold=True)
    c.line([(140, 268), (140, 392)], w=3.5, arrow=True).text(158, 330, '無水酢酸', 22, 'l', True)
    c.line([(500, 268), (500, 392)], w=3.5, arrow=True).text(518, 330, 'ナトリウムフェノキシド水溶液', 22, 'l', True)
    c.save()


@figure('fat-saponification-iodine', 'N')
def _(c):
    c.text(500, 50, '油脂 X を調べる2つの操作', 30, bold=True)
    for y, head, reagent, product in (
            (190, '操作①', ('KOH 水溶液を加えて加熱', 'けん化'), ('グリセリン', '脂肪酸のカリウム塩')),
            (410, '操作②', ('ヨウ素 I₂ を加える', '付加反応'), ('ヨウ素が付加した油脂',))):
        c.text(75, y, head, 24, bold=True)
        c.box(150, y - 55, 340, y + 55, r=14).text(245, y, '油脂 X', 27, bold=True)
        c.line([(340, y), (640, y)], w=3.5, arrow=True)
        c.text(488, y - 26, reagent[0], 21, bold=True).text(488, y + 27, reagent[1], 20)
        c.box(645, y - 55, 935, y + 55, r=14)
        if len(product) == 2:
            c.text(790, y - 20, product[0], 24, bold=True).text(790, y + 22, product[1], 24, bold=True)
        else:
            c.text(790, y, product[0], 24, bold=True)
    c.save()


@figure('vinylon-synthesis', 'N')
def _(c):
    c.text(500, 110, 'ビニロンの合成', 30, bold=True)
    for x, name in ((135, ('ポリ酢酸ビニル',)), (500, ('ポリビニル', 'アルコール（PVA）')), (865, ('ビニロン',))):
        c.box(x - 110, 235, x + 110, 345, r=14)
        if len(name) == 2:
            c.text(x, 270, name[0], 24, bold=True).text(x, 310, name[1], 22, bold=True)
        else:
            c.text(x, 290, name[0], 25, bold=True, maxw=200)
    for x0, x1, above, below in ((245, 390, 'NaOH 水溶液', 'けん化'), (610, 755, 'HCHO 水溶液', 'アセタール化')):
        c.line([(x0, 290), (x1 - 3, 290)], w=3.5, arrow=True)
        c.text((x0 + x1) / 2, 262, above, 19, bold=True).text((x0 + x1) / 2, 320, below, 19)
    c.save()


@figure('amino-electrophoresis', 'G')
def _(c):
    c.erase(130, 453, 870, 481)
    c.text(495, 467, 'スポット A・B・C がそれぞれどのアミノ酸かを判断せよ', 16.5, bold=True)
    c.save()


@figure('enzyme-activity', 'G')
def _(c):
    c.erase(187, 90, 345, 108)                                   # 飽和の説明
    c.erase(292, 381, 498, 399).erase(502, 381, 516, 399)         # 阻害の説明（中央の仕切り線は残す）
    c.erase(680, 90, 835, 110)                                   # 最適温度
    c.erase(562, 147, 695, 185)                                  # 熱変性の説明
    c.erase(858, 375, 990, 393)                                  # 触媒の説明
    c.crop_bottom(515).save()


@figure('glycine-titration', 'G')
def _(c):
    c.wipe(440, 176, 645, 214).wipe(198, 398, 392, 436)           # 緩衝領域の表示
    c.erase(415, 290, 675, 336)                                  # 等電点の表示
    c.erase(111, 419, 164, 437).erase(686, 75, 742, 95)          # 主な化学種
    c.erase(108, 269, 394, 282)                                  # pH 6.0 の補助線
    c.erase(393, 267, 411, 284)                                  # 等電点の丸印を消して曲線をつなぐ
    c.erase(401.4, 311, 407, 437)                                # 1.0 mol の補助線
    c.erase(395, 283, 409, 311)                                  # 補助線が重なる所は曲線を描き直す
    c.line([(402.4, 264), (401.6, 276), (401.1, 288), (400.8, 298), (400.4, 306), (399.6, 315)], w=3.3)
    c.save()


@figure('michaelis-inhibition', 'G')
def _(c):
    c.wipe(535, 86, 800, 121).erase(624, 169.8, 978, 200).wipe(570, 255, 978, 289)
    c.text(860, 107, '曲線ア', 22, bold=True)
    c.text(860, 180, '曲線イ', 22, bold=True)
    c.text(850, 270, '曲線ウ', 22, bold=True)
    c.erase(100, 18, 900, 60).text(500, 39, '酵素反応の基質濃度と反応速度', 27, bold=True)
    c.save()


@figure('enzyme-temp-ph', 'G')
def _(c):
    c.erase(90, 76, 405, 121)
    c.text(95, 89, '実線：酵素（生体触媒）', 13.5, 'l', True).text(95, 108, '破線：無機触媒（MnO₂ など）', 13.5, 'l')
    c.erase(345, 262, 426, 290).erase(170, 360, 340, 392)       # 変性・失活、最適温度
    c.erase(555, 100, 690, 118)                                  # 最適pH（ペプシン）
    c.erase(747, 100, 900, 118).text(766, 108, '（破線）', 13, 'l')  # 最適pH（アミラーゼ）
    c.wipe(852, 174, 955, 200)                                   # 最適pH（トリプシン）
    c.erase(871.0, 180, 888, 193)                                # 曲線に接していた文字の残り
    c.crop_bottom(412).save()


@figure('dna-double-helix', 'G')
def _(c):
    c.erase(393, 62, 1000, 530)
    c.text(660, 100, 'DNA を構成する塩基は4種類', 21, bold=True)
    for x, y, name in ((540, 180, 'アデニン A'), (780, 180, 'グアニン G'), (540, 270, 'シトシン C'), (780, 270, 'チミン T')):
        c.box(x - 90, y - 30, x + 90, y + 30, r=8).text(x, y, name, 21, bold=True)
    c.text(660, 355, '2本の鎖は、内側を向いた塩基どうしの', 18)
    c.text(660, 385, '水素結合で結ばれている', 18)
    c.save()


@figure('nacl-cscl-unitcells', 'G')
def _(c):
    c.erase(842, 116, 1000, 146).text(845, 131, 'Cs⁺', 15, 'l')
    c.crop_bottom(392).save()


@figure('heating-curve-water', 'N')
def _(c):
    c.text(500, 40, '氷を一定の強さで加熱したときの温度変化', 28, bold=True)
    c.axes(180, 90, 900, 480)
    c.text(540, 520, '加熱時間', 23, bold=True).text(180, 70, '温度〔℃〕', 21, bold=True)
    for y, t in ((370, '0'), (200, '100')):
        c.line([(180, y), (230 if y == 370 else 430, y)], w=1.6, dash=(8, 7))
        c.text(166, y, t, 22, 'r', True)
    c.line([(180, 412), (230, 370), (292, 370), (432, 200), (822, 200), (870, 140)], w=5)
    c.save()


@figure('cation-separation', 'G')
def _(c):
    c.erase(96, 56, 894, 109)
    c.text(495, 83, '系統分離の例（Ag⁺, Cu²⁺, Fe³⁺, Zn²⁺, Ca²⁺ を含む水溶液）', 27, maxw=770)
    c.erase(548, 474, 963, 524)
    c.text(757, 496, '煮沸・HNO₃添加 + 過剰 NH₃水（③）', 24, maxw=400)
    c.save()


@figure('back-titration-steps', 'N')
def _(c):
    def flask(cx):
        c.line([(cx - 24, 205), (cx - 24, 260), (cx - 82, 400), (cx + 82, 400), (cx + 24, 260), (cx + 24, 205)], w=3.5)

    def liquid(cx):
        c.line([(cx - 55, 335), (cx + 55, 335)], w=2)

    c.text(500, 45, '制酸剤の含有量を調べる操作', 30, bold=True)
    for cx in (135, 500, 865):
        flask(cx)
    for x, y, r in ((118, 390, 5), (135, 386, 7), (153, 391, 5), (104, 393, 4), (169, 393, 4)):
        c.circle(x, y, r, fill=INK)
    liquid(500)
    liquid(865)
    # ビュレット
    c.line([(850, 75), (850, 170), (862, 182), (862, 198)], w=3).line([(880, 75), (880, 170), (868, 182), (868, 198)], w=3)
    c.line([(850, 100), (880, 100)], w=2).line([(838, 174), (892, 174)], w=4)
    c.text(838, 120, 'NaOH 標準液', 22, 'r', True)
    for x0, x1, above, below in ((230, 405, '希塩酸を加える', '温めて溶かす'), (595, 770, '冷やしてから', '滴定する')):
        c.line([(x0, 320), (x1, 320)], w=3.5, arrow=True)
        c.text((x0 + x1) / 2, 293, above, 21, bold=True).text((x0 + x1) / 2, 350, below, 21)
    for cx, label in ((135, '錠剤をすりつぶした粉末'), (500, '反応後の溶液'), (865, '終点を調べる')):
        c.text(cx, 445, label, 22, bold=True)
    c.save()


# ── 計算で描くグラフ ──

def _ph(charge):
    """電荷のつり合い charge(h) = 正電荷 − 負電荷 が 0 になる pH（二分法）。"""
    lo, hi = -1.0, 15.0
    for _ in range(60):
        mid = (lo + hi) / 2
        if charge(10 ** -mid) > 0:
            lo = mid
        else:
            hi = mid
    return (lo + hi) / 2


def _volumes(vmax, eqs):
    near = [e + s * 10 ** (-k / 4) for e in eqs for k in range(0, 17) for s in (-1, 1)]
    return sorted(set([vmax * i / 300 for i in range(301)] + list(eqs) + [v for v in near if 0 <= v <= vmax]))


def _ph_frame(c, title, vmax, width=620):
    """pH の座標（0〜14）と指示薬の変色域。(体積→x, pH→y) を返す。"""
    X0, Y1 = 95, 478
    px = lambda v: X0 + v * width / vmax
    py = lambda ph: Y1 - ph * 28.6
    for lo, hi in ((8.0, 9.8), (3.1, 4.4)):
        c.erase(X0, py(hi), px(vmax), py(lo), fill=222)
    c.text(500, 30, title, 24, bold=True, maxw=940)
    c.axes(X0, 58, px(vmax) + 20, Y1)
    for ph in range(0, 15, 2):
        c.line([(X0 - 7, py(ph)), (X0, py(ph))], w=2)
        c.text(X0 - 14, py(ph), str(ph), 20, anchor='r')
    c.text(40, 270, 'pH', 24, bold=True)
    c.text(750, py(9.3), 'フェノールフタレイン', 20, anchor='l')
    c.text(750, py(8.4), 'の変色域 8.0〜9.8', 20, anchor='l')
    c.text(750, py(4.2), 'メチルオレンジの', 20, anchor='l')
    c.text(750, py(3.3), '変色域 3.1〜4.4', 20, anchor='l')
    return px, py


@figure('titration-curve', 'N')
def _(c):
    px, py = _ph_frame(c, '0.10 mol/L の酸 10 mL に 0.10 mol/L NaOH 水溶液を滴下した滴定曲線', 20)
    for v in (0, 5, 10, 15, 20):
        c.line([(px(v), 478), (px(v), 485)], w=2)
        c.text(px(v), 502, str(v), 20)
    c.text(405, 534, 'NaOH 水溶液の滴下量 [mL]', 23, bold=True)

    def curve(ka):
        pts = []
        for v in _volumes(20, [10]):
            acid, na = 1.0 / (10 + v), 0.1 * v / (10 + v)
            anion = (lambda h: acid) if ka is None else (lambda h: acid * ka / (ka + h))
            pts.append((px(v), py(_ph(lambda h: h + na - 1e-14 / h - anion(h)))))
        return pts

    c.line(curve(None), w=3.5, dash=(12, 8))
    c.line(curve(1.8e-5), w=4.5)
    c.text(px(4.6), py(6.1), '曲線X（CH₃COOH）', 23, bold=True)
    c.text(px(5.4), py(0.65), '曲線Y（HCl）', 23, bold=True)
    c.save()


def _carbonate_curve(c, title, vmax, naoh, eqs):
    """Na₂CO₃ 0.10 mol/L と NaOH naoh mol/L の混合液 10 mL を 0.10 mol/L 塩酸で滴定する。"""
    px, py = _ph_frame(c, title, vmax)
    for v, name, point in zip(eqs, ('V₁', 'V₂'), ('（第1中和点）', '（第2中和点）')):
        c.line([(px(v), 70), (px(v), 478)], w=1.6, dash=(9, 7))
        c.text(px(v), 500, name, 22, bold=True).text(px(v), 524, point, 19)
    c.text(405, 550, '塩酸 HCl の滴下量 [mL]', 21, bold=True)
    k1, k2 = 4.3e-7, 5.6e-11
    pts = []
    for v in _volumes(vmax, eqs):
        total, na, cl = 1.0 / (10 + v), (2.0 + 10 * naoh) / (10 + v), 0.1 * v / (10 + v)

        def charge(h):
            d = h * h + k1 * h + k1 * k2
            return h + na - 1e-14 / h - cl - total * (k1 * h + 2 * k1 * k2) / d

        pts.append((px(v), py(_ph(charge))))
    c.line(pts, w=4.5)
    c.save()


@figure('two-step-titration', 'N')
def _(c):
    _carbonate_curve(c, 'Na₂CO₃ 水溶液に塩酸 HCl を滴下した二段階滴定曲線', 30, 0.0, [10, 20])


@figure('warder-double-titration', 'N')
def _(c):
    _carbonate_curve(c, 'NaOH と Na₂CO₃ の混合水溶液に塩酸 HCl を滴下した滴定曲線', 40, 0.1, [20, 30])


def _spline(points, step=1.0):
    """測定値を通るなめらかな曲線（Catmull-Rom）。"""
    P = [points[0]] + points + [points[-1]]
    out = []
    for p0, p1, p2, p3 in zip(P, P[1:], P[2:], P[3:]):
        for i in range(int((p2[0] - p1[0]) / step)):
            t = i * step / (p2[0] - p1[0])
            y = 0.5 * (2 * p1[1] + (p2[1] - p0[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t ** 2
                       + (3 * p1[1] - p0[1] - 3 * p2[1] + p3[1]) * t ** 3)
            out.append((p1[0] + i * step, y))
    return out + [points[-1]]


@figure('solubility-curve', 'N')
def _(c):
    px = lambda t: 115 + t * 9.0
    py = lambda g: 478 - g * 2.25
    for g in range(20, 181, 20):
        c.line([(px(0), py(g)), (px(80), py(g))], w=1, fill=190)
    for t in range(10, 81, 10):
        c.line([(px(t), py(0)), (px(t), py(180))], w=1, fill=190)
    c.text(500, 30, '固体の溶解度曲線（水 100 g に溶ける無水物の最大質量）', 24, bold=True)
    c.axes(px(0), 58, px(80) + 25, py(0))
    for g in range(0, 181, 20):
        c.text(px(0) - 12, py(g), str(g), 20, anchor='r')
    for t in range(0, 81, 10):
        c.text(px(t), 502, str(t), 20)
    c.text(px(40), 536, '温度 [℃]', 23, bold=True)
    c.vtext(48, 270, '溶解度 [g／水 100 g]', 23, bold=True)
    data = (
        ('KNO₃', None, [13.3, 22.0, 31.6, 45.6, 63.9, 85.2, 109, 138, 169]),
        ('CuSO₄', (12, 8), [14.0, 17.0, 20.2, 24.1, 28.7, 33.9, 39.9, 47.2, 56.0]),
        ('NaCl', (3, 6), [35.7, 35.7, 35.8, 36.1, 36.3, 36.7, 37.1, 37.5, 38.0]),
    )
    for name, dash, values in data:
        pts = _spline([(10 * i, g) for i, g in enumerate(values)])
        c.line([(px(t), py(g)) for t, g in pts], w=4, dash=dash)
        c.text(px(80) + 14, py(values[-1]), name, 23, anchor='l', bold=True)
    c.save()


def main(argv):
    names = argv or list(FIGURES)
    for name in names:
        FIGURES[name]()
    print(f'{len(names)} figures')


if __name__ == '__main__':
    main(sys.argv[1:])
