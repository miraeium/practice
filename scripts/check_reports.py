"""리포트 분량·금지어·구조 점검 (content/reports/_spec.md 기준)."""
import json, re, sys, pathlib

BLOCKS = ["① 헤드라인", "② 나의 돈 관리 성향", "③ 다섯 가지 성향 분석", "④ 나의 강점", "⑤ 주의할 습관",
          "⑥ 포트폴리오 '성격'", "⑦ 30일 액션", "⑧ 잘 맞는 유형", "⑨ 통계 한 스푼"]
BANNED = ["MBTI", "수익 보장", "무조건", "반드시 오", "낭비", "게으", "운명", "대박", "파산", "한심", "문제야"]

EVID = json.loads(pathlib.Path("content/reports/_evidence.json").read_text(encoding="utf-8"))
Q = json.loads(pathlib.Path("content/questions.json").read_text(encoding="utf-8"))["questions"]
MIN_LEN, MAX_LEN = 900, 1300   # D-14: 1,200 목표, 필요 시 1,300까지 허용

def fill_evidence(md: str, code: str, risk: str) -> str:
    """{{evidence.axis}}를 해당 극의 근거 문장 중 가장 긴 것으로 치환(최악 분량 기준)."""
    poles = dict(zip(["info", "basis", "decide", "manage", "risk"], list(code) + [risk]))
    def longest(axis: str) -> str:
        return max((EVID[q["id"]][poles[axis]] for q in Q if q["axis"] == axis), key=len)
    return re.sub(r"\{\{evidence\.(\w+)\}\}", lambda m: longest(m.group(1)), md)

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
    code = pathlib.Path(f).stem
    counts = {v: len(body_text(fill_evidence(md, code, v), v)) for v in "GW"}
    leftover = re.findall(r"\{\{[^}]+\}\}", fill_evidence(md, code, "G"))
    flag = (not missing and not banned and variants == {"G": 3, "W": 3}
            and all(a == 3 for a in actions.values()) and all(MIN_LEN <= c <= MAX_LEN for c in counts.values()) and not leftover)
    ok &= flag
    print(f"{'OK ' if flag else 'NG '} {pathlib.Path(f).stem}: G={counts['G']}자 W={counts['W']}자 "
          f"actions={actions} variants={variants} missing={missing} banned={banned}")
# 리포트 간 중복 문장 점검(제목·표 머리·출처 줄 제외)
import collections
seen = collections.defaultdict(set)
for f in sorted(str(p) for p in pathlib.Path("content/reports").glob("[A-Z]*.md")):
    md = re.sub(r"^---.*?---\n", "", pathlib.Path(f).read_text(encoding="utf-8"), flags=re.S)
    lines = [l for l in md.splitlines() if not l.startswith(("#", "> 출처", "|"))]
    text = re.sub(r"<!--.*?-->|\{\{[^}]+\}\}|[*>]|- \[ \]", "", "\n".join(lines))
    for sent in re.split(r"(?<=요\.)\s+|\n", text):
        sent = re.sub(r"^[-\d. ]+|^.*?: ", "", sent).strip()
        if len(sent) >= 15:
            seen[sent].add(pathlib.Path(f).stem)
dups = {k: v for k, v in seen.items() if len(v) > 1}
for k, v in dups.items():
    print(f"DUP {sorted(v)}: {k}")
ok &= not dups
print(f"중복 문장: {len(dups)}건")
sys.exit(0 if ok else 1)
