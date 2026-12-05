"""공유 카드(OG 이미지)용 Pretendard 부분 글꼴 생성 (D-27)
KS X 1001 한글 2,350자 + 영문·숫자·문장부호 + 콘텐츠에 실제 쓰인 글자만 남겨 용량을 줄인다.
실행: python3 scripts/subset-og-font.py  (fonttools 필요)  · Pretendard는 SIL OFL 1.1 글꼴
"""
import glob, pathlib
from fontTools import subset

root = pathlib.Path(__file__).resolve().parent.parent
chars = set()
for b1 in range(0xB0, 0xC9):
    for b2 in range(0xA1, 0xFF):
        try:
            chars.add(bytes([b1, b2]).decode('euc-kr'))
        except UnicodeDecodeError:
            pass
chars |= {chr(c) for c in range(0x20, 0x7F)}
chars |= set('·—–…“”‘’「」()%·→←↑↓★☆✓')
for f in glob.glob(str(root / 'content/**/*.md'), recursive=True) + [str(root / 'content/questions.json'), str(root / 'lib/copy.ts')]:
    chars |= set(pathlib.Path(f).read_text(encoding='utf-8'))
chars = {c for c in chars if c >= ' '}
src = root / 'node_modules/pretendard/dist/public/static'
for weight, out in [('Bold', 'og-bold.otf'), ('Medium', 'og-medium.otf')]:
    opts = subset.Options()
    opts.layout_features = ['*']
    opts.name_IDs = ['*']
    font = subset.load_font(str(src / f'Pretendard-{weight}.otf'), opts)
    s = subset.Subsetter(opts)
    s.populate(text=''.join(sorted(chars)))
    s.subset(font)
    subset.save_font(font, str(root / 'assets/fonts' / out), opts)
    print(out, (root / 'assets/fonts' / out).stat().st_size)
