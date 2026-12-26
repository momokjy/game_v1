"""
게임에 넣는 글꼴을 만든다: 원본 글꼴에서 게임에 실제로 쓰이는 글자만 남기고(woff2), 이름을 바꾼다.

  python tools/build_fonts.py --sans-regular Pretendard-Regular.otf --sans-bold Pretendard-Bold.otf \
      --display "NotoSerifKR[wght].ttf" --display-wght 700 --out fonts

- 글자: src/ 의 모든 .mjs 와 index.html 에 나오는 글자, 그리고 인쇄 가능한 영문·숫자·기호(0x20~0x7E).
  어떤 글자를 넣었는지는 <out>/charset.txt 에 남긴다. 게임 글을 고쳐 새 글자가 생기면 다시 돌린다
  (tests/fonts.test.mjs 가 빠진 글자를 알려 준다).
- 이름: 원본은 SIL 오픈 폰트 라이선스 1.1 이고, Pretendard 는 'Pretendard'·'Source' 를 예약된 이름으로 둔다.
  글자를 덜어 낸 판은 고친 판이므로 원래 이름을 쓰지 않고 'Estellia Sans'·'Estellia Display' 로 바꾼다.
  저작권 표시(이름표 0번)와 라이선스 안내(13·14번)는 그대로 둔다.
- 필요한 것: fontTools, brotli (pip install fonttools brotli). 게임을 돌리는 데는 필요 없다.
"""

import argparse
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def collect_text():
    chars = set(chr(c) for c in range(0x20, 0x7F))
    paths = []
    for base, _dirs, files in os.walk(os.path.join(ROOT, 'src')):
        for name in files:
            if name.endswith('.mjs'):
                paths.append(os.path.join(base, name))
    paths.append(os.path.join(ROOT, 'index.html'))
    for p in sorted(paths):
        with open(p, encoding='utf-8') as f:
            for ch in f.read():
                if ord(ch) >= 0x20 and ch not in '\u2028\u2029\ufeff':
                    chars.add(ch)
    return ''.join(sorted(chars))


def rename(font, family, style, weight_class):
    full = f'{family} {style}' if style != 'Regular' else family
    ps = (family + '-' + style).replace(' ', '')
    table = font['name']
    keep = {0, 13, 14}
    for rec in list(table.names):
        if rec.nameID not in keep:
            table.removeNames(nameID=rec.nameID)
    for name_id, value in ((1, family), (2, 'Regular' if style == 'Regular' else 'Bold' if style == 'Bold' else 'Regular'),
                           (3, f'{ps};estellia-subset'), (4, full), (5, 'Version 1.000; subset for Estellia'),
                           (6, ps), (16, family), (17, style)):
        table.setName(value, name_id, 3, 1, 0x409)
    if 'OS/2' in font:
        font['OS/2'].usWeightClass = weight_class
    if 'CFF ' in font:
        cff = font['CFF '].cff
        cff.fontNames = [ps]
        top = cff.topDictIndex[0]
        for key, value in (('FullName', full), ('FamilyName', family)):
            if hasattr(top, key):
                setattr(top, key, value)


def build_face(src, out_path, text, family, style, weight_class, wght=None):
    from fontTools.ttLib import TTFont
    from fontTools import subset
    font = TTFont(src)
    if 'fvar' in font:
        from fontTools.varLib import instancer
        axes = {a.axisTag: a.defaultValue for a in font['fvar'].axes}
        if wght is not None:
            axes['wght'] = wght
        font = instancer.instantiateVariableFont(font, axes)
    options = subset.Options()
    options.flavor = 'woff2'
    options.hinting = False
    options.desubroutinize = True
    options.name_IDs = ['*']
    options.name_languages = ['*']
    options.notdef_outline = True
    options.layout_features = ['kern', 'liga', 'ccmp', 'locl', 'mark', 'mkmk', 'ljmo', 'vjmo', 'tjmo']
    sub = subset.Subsetter(options=options)
    sub.populate(text=text)
    sub.subset(font)
    rename(font, family, style, weight_class)
    font.flavor = 'woff2'
    font.save(out_path)
    return os.path.getsize(out_path)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--sans-regular', required=True)
    ap.add_argument('--sans-bold', required=True)
    ap.add_argument('--display', required=True)
    ap.add_argument('--display-wght', type=float, default=None)
    ap.add_argument('--out', default=os.path.join(ROOT, 'fonts'))
    args = ap.parse_args()
    os.makedirs(args.out, exist_ok=True)
    text = collect_text()
    with open(os.path.join(args.out, 'charset.txt'), 'w', encoding='utf-8', newline='\n') as f:
        f.write(text + '\n')
    jobs = [
        (args.sans_regular, 'EstelliaSans-Regular.woff2', 'Estellia Sans', 'Regular', 400, None),
        (args.sans_bold, 'EstelliaSans-Bold.woff2', 'Estellia Sans', 'Bold', 700, None),
        (args.display, 'EstelliaDisplay.woff2', 'Estellia Display', 'Regular', 700, args.display_wght),
    ]
    for src, name, family, style, weight, wght in jobs:
        size = build_face(src, os.path.join(args.out, name), text, family, style, weight, wght)
        print(f'{name}: {size} bytes')
    print(f'charset: {len(text)} characters')


if __name__ == '__main__':
    sys.exit(main())
