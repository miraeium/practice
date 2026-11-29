"""리포트 분량·금지어·구조 점검 (content/reports/_spec.md 기준)."""
import re, sys, pathlib

BLOCKS = ["① 헤드라인", "② 돈 성격", "③ 5축 분석", "④ 금융 초능력", "⑤ 지갑 새는 구멍",
          "⑥ 포트폴리오 '성격'", "⑦ 30일 액션", "⑧ 금융 궁합", "⑨ 통계 한 스푼"]
BANNED = ["MBTI", "수익 보장", "무조건", "반드시 오", "낭비", "게으", "운명", "대박", "파산", "한심", "문제야"]

def body_text(md: str, keep: str) -> str:
    md = re.sub(r"^---.*?---\n", "", md, flags=re.S)                    # front matter
    drop = "W" if keep == "G" else "G"
    md = re.sub(rf"<!-- variant:{drop} -->.*?<!-- /variant -->", "", md, flags=re.S)
    md = re.sub(r"<!--.*?-->", "", md)
    lines = [l for l in md.splitlines() if not l.startswith("#") and not l.startswith("> 출처")]
    t = "\n".join(lines)
    t = re.sub(r"^\|[-| ]+\|$", "", t, flags=re.M)                       # table rules
    t = re.sub(r"[*|>`]|- \[ \]|^- |^\d+\. ", "", t, flags=re.M)
    t = re.sub(r"\n+", " ", t).strip()
    return re.sub(r" {2,}", " ", t)

ok = True
files = sys.argv[1:] or sorted(str(p) for p in pathlib.Path("content/reports").glob("[A-Z]*.md"))
for f in files:
    md = pathlib.Path(f).read_text(encoding="utf-8")
    missing = [b for b in BLOCKS if f"## {b}" not in md]
    banned = [w for w in BANNED if w in re.sub(r"^---.*?---\n", "", md, flags=re.S)]
    variants = {v: len(re.findall(rf"<!-- variant:{v} -->", md)) for v in "GW"}
    actions = {v: len(re.findall(r"- \[ \]", re.sub(rf"<!-- variant:{'W' if v=='G' else 'G'} -->.*?<!-- /variant -->", "", md, flags=re.S))) for v in "GW"}
    counts = {v: len(body_text(md, v)) for v in "GW"}
    flag = (not missing and not banned and variants == {"G": 3, "W": 3}
            and all(a == 3 for a in actions.values()) and all(900 <= c <= 1200 for c in counts.values()))
    ok &= flag
    print(f"{'OK ' if flag else 'NG '} {pathlib.Path(f).stem}: G={counts['G']}자 W={counts['W']}자 "
          f"actions={actions} variants={variants} missing={missing} banned={banned}")
sys.exit(0 if ok else 1)
