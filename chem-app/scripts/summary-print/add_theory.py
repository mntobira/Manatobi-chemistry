"""理論化学の単元（content/t*.txt）だけを生成する。書式は add_organic_polymer.py と同じ。

add_organic_polymer.py は content/*.txt を全部書き出すので、手直し済みの有機・高分子の JSON を
上書きしたくないときはこちらを使う。
"""
import json

from add_organic_polymer import CONTENT, UNITS, build


def main() -> None:
    files = sorted(CONTENT.glob('t*.txt'))
    for f in files:
        unit_id, blocks = build(f.read_text(encoding='utf-8'))
        assert unit_id == f.stem, f'{f.name}: @id が違う'
        (UNITS / f'{unit_id}.json').write_text(json.dumps({'blocks': blocks}, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    print(f'理論化学 {len(files)} 単元を書き出しました')


if __name__ == '__main__':
    main()
