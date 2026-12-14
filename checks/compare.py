"""Compare what a Mac produced for each school with the Linux/Windows reference.

usage: python compare.py results_dir   (exit code 1 if anything differs)
"""
import difflib
import glob
import json
import os
import re
import sys

REF = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "linux_reference.json"), encoding="utf-8"))
U = lambda k: re.sub(r"[0-9a-f-]{36}", "ID", k)  # noqa: E731
BAD = re.compile(r"^(CRASH|HTTP 5|PDF error|publish failed|issue failed)")


def norm(t):
    t = re.sub(r"Version \d+ · \S+", "Version", t)          # verification code (random)
    t = re.sub(r"NDWUNG1 · [^\n]*· ID [0-9a-f]+", "", t)       # print time + document id
    t = re.sub(r"NDWUNG1 \d+(\.\d+)*", "NDWUNG1", t)           # version number
    return t


problems = 0
done = 0
for f in sorted(glob.glob(os.path.join(sys.argv[1], "*.json"))):
    key = os.path.basename(f)[:-5]
    d = json.load(open(f, encoding="utf-8"))
    ref = REF.get(key)
    done += 1
    msgs = []
    errs = sorted(k for k, v in d["pages"].items() if isinstance(v, str) and BAD.match(v))
    if errs:
        msgs.append(f"errors on {len(errs)} pages: " + "; ".join(f"{e} -> {d['pages'][e][:120]}" for e in errs[:5]))
    if not any(k == "CARD single" for k in d["pages"]):
        msgs.append("no report card produced")
    if ref is None:
        msgs.append("no reference")
    else:
        for field, val in ref["info"].items():
            if d["info"].get(field) != val:
                msgs.append(f"{field}: Mac={d['info'].get(field)!r} reference={val!r}")
        mine = {U(k): norm(v) for k, v in d["pages"].items() if k.startswith("CARD")}
        theirs = {U(k): norm(v) for k, v in ref["cards"].items()}
        if sorted(mine) != sorted(theirs):
            msgs.append(f"report-card pages differ: {sorted(set(mine) ^ set(theirs))}")
        for k in theirs:
            if k in mine and mine[k] != theirs[k]:
                sm = difflib.SequenceMatcher(None, theirs[k], mine[k], autojunk=False)
                ch = [(theirs[k][a:b], mine[k][c:e]) for t, a, b, c, e in sm.get_opcodes() if t != "equal"][:6]
                msgs.append(f"{k[:45]} text differs: {ch}")
    if msgs:
        problems += 1
        print(f"✗ {key}")
        for m in msgs:
            print("    " + m[:600])
    else:
        print(f"✓ {key}")
print(f"\n{done} schools checked on this Mac, {problems} with differences")
sys.exit(1 if problems or done == 0 else 0)
