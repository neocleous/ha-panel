#!/usr/bin/env python3
"""Check page.py and write site/page.json. Stops with exit 1 on any problem.

    python3 enclosure/assembly-page/build.py            write site/page.json
    python3 enclosure/assembly-page/build.py --check    only check, and that site/page.json is up to date

--allow-missing-pictures leaves out pictures that are not in site/img yet, instead of stopping.
"""
import json
import os
import re
import sys
from collections import Counter

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.join(HERE, "site")
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, "..", "..", "hardware", "guide", "data"))

import page as P  # noqa: E402

KEYS = {"id", "title", "do", "parts", "prints", "printed", "screws", "try_", "pics", "checks", "warn", "tip", "reads", "links", "table", "facts", "cmd"}
MAX_DO, MAX_LINE = 8, 270
# words that belong to the project's own records, not on a bench
BANNED = [r"\bArchitect\b", r"\b[DF]\d{3}\b", r"\bP\d[ab]\b", r"\b[JR]\d{1,2}\b", r"\btest \d", r"\bT\d{1,2}\b", r"(the|screen's) normal\b", r"\brev\b",
          r"\bstep \d", r"\blead \d", "—", "→", r"\bto be\b", r"\bplease\b", r"\bABS_"]
PRINTED = ["base plate", "left speaker box", "right speaker box", "touch clips", "carrier", "inlet cradle", "BME680 hood", "microphone clamps",
           "radar holder", "cable clip", "screen plate", "shell", "display frame", "cap", "grommet", "door"]


def has_pic(name):
    return os.path.exists(os.path.join(SITE, "img", name + ".png"))


def texts(s):
    yield s["title"]
    yield from s["do"]
    yield from s.get("warn", [])
    yield from s.get("tip", [])
    for c in s.get("checks", []):
        yield from c[1:]
    for p in s.get("pics", []):
        yield p[2]
        yield from p[1].values()
    yield s.get("facts", "")


def run():
    bad, ok, missing = [], [], set()
    steps = [(sec, s) for sec in P.SECTIONS for s in sec["steps"]]
    marks = json.load(open(os.path.join(SITE, "marks.json"), encoding="utf-8"))

    # 1 shape and length
    for _, s in steps:
        extra = set(s) - KEYS
        if extra:
            bad.append(f"{s['id']}: unknown field {extra}")
        if not 1 <= len(s["do"]) <= MAX_DO:
            bad.append(f"{s['id']}: {len(s['do'])} lines to do (1 to {MAX_DO})")
        for t in texts(s):
            if len(t) > MAX_LINE:
                bad.append(f"{s['id']}: line of {len(t)} characters: {t[:60]}")
            for b in BANNED:
                if re.search(b, t):
                    bad.append(f"{s['id']}: '{b}' in: {t[:80]}")
    ok.append("every step has 1 to 8 short lines and no record codes")

    # 2 ids
    ids = [sec["id"] for sec in P.SECTIONS] + [s["id"] for _, s in steps] + [c[0] for _, s in steps for c in s.get("checks", [])] \
        + [r["id"] for _, s in steps for r in s.get("reads", [])]
    dup = [k for k, n in Counter(ids).items() if n > 1]
    if dup:
        bad.append(f"ids used twice: {dup}")
    ok.append("every id is used once")

    # 3 every check says what to do on a No
    for _, s in steps:
        for c in s.get("checks", []):
            if len(c) != 3 or not c[2].strip():
                bad.append(f"{s['id']}: check {c[0]} does not say what to do on a No")
    ok.append("every check says what to do on a No")

    # 4 screws and inserts add up to the parts list
    n = Counter()
    for _, s in steps:
        if not s.get("try_"):
            n.update(s.get("screws", {}))
    if dict(n) != P.FASTENERS:
        bad.append(f"screws and inserts used {dict(n)}, parts list {P.FASTENERS}")
    ok.append("screws and inserts in the steps add up to the parts list")

    # 5 every printed part is printed once, before it is used, and is used
    done, used = set(), set()
    for _, s in steps:
        for p in s.get("prints", []):
            used.add(p)
            if p not in done:
                bad.append(f"{s['id']}: uses the {p} before it is printed")
        for p in s.get("printed", []):
            if p in done:
                bad.append(f"{s['id']}: the {p} is printed twice")
            done.add(p)
    if done != set(PRINTED):
        bad.append(f"printed parts missing or unknown: {done ^ set(PRINTED)}")
    if done - used:
        bad.append(f"printed but never used: {done - used}")
    ok.append("every printed part is printed once, before its first step")

    # 6 pictures and their marks
    for _, s in steps:
        for name, legend, _c in s.get("pics", []):
            if not has_pic(name):
                missing.add(name)
            have = {m["label"] for m in marks.get(name, {}).get("marks", [])}
            if set(legend) - have:
                bad.append(f"{s['id']}: {name} has no mark {set(legend) - have}")
    if missing and "--allow-missing-pictures" not in sys.argv:
        bad.append(f"no picture for {sorted(missing)}")
    ok.append(f"every picture carries the marks its step names; {len(missing)} pictures missing, left out of the page")

    # 7 the plugs go on in the electronics page's order, 20 V first and Pi power last
    plugs = next(s for _, s in steps if s["id"] == "out-main-plugs")
    t = " ".join(plugs["do"]).lower()
    order = ["20 v first", "right speaker", "left speaker", "touch", "radar", "bme680", "light sensor", "pi power cable last"]
    at = [t.find(w) for w in order]
    if -1 in at or at != sorted(at):
        bad.append(f"plug order: {list(zip(order, at))}")
    ok.append("plugs: 20 V first, Pi power last, the order of the electronics page")
    return bad, ok


def cap(t):
    return t[0].upper() + t[1:]


def ready(s):
    """the 'Have ready' line, from the printed parts, the other parts and the screws"""
    if s.get("printed"):
        return ""
    items = list(s.get("prints", [])) + list(s.get("parts", [])) + [f"{n} × {k}" if "insert" not in k else f"{n} {k}s" for k, n in s.get("screws", {}).items()]
    return ", ".join(items)


def out():
    secs = []
    for sec in P.SECTIONS:
        steps = []
        for s in sec["steps"]:
            table = s.get("table")
            if table == "fasteners":
                table = dict(head=["", "Pieces"], rows=[[k + ({"M3 × 8": " button head", "M2 × 6": " flat head, for plastic", "M2.5 × 6": " cap head", "M2.5 × 5": " cap head",
                                                                "M3 × 5": " cap head", "M3 insert": ", Ruthex M3 × 5.7", "M2.5 insert": ", Ruthex M2.5"}[k]), str(n)]
                                                           for k, n in P.FASTENERS.items()])
            steps.append(dict(id=s["id"], title=s["title"], facts=s.get("facts", ""), ready=ready(s), do=s["do"],
                              pics=[dict(img=a, legend=b, caption=c) for a, b, c in s.get("pics", []) if has_pic(a)],
                              checks=[dict(id=a, t=b, no=c) for a, b, c in s.get("checks", [])],
                              warn=s.get("warn", []), tip=s.get("tip", []), cmd=s.get("cmd", []), reads=s.get("reads", []),
                              links=[dict(t=a, u=b) for a, b in s.get("links", [])], table=table))
        secs.append(dict(id=sec["id"], name=sec["name"], head="Have ready" if sec["id"] in ("tools", "parts") else "Do", steps=steps))
    return json.dumps(dict(title="HA panel build", use=P.USE, sections=secs), ensure_ascii=False, indent=1) + "\n"


if __name__ == "__main__":
    bad, ok = run()
    if bad:
        print("BUILD FAILED", *("  - " + b for b in bad), sep="\n", file=sys.stderr)
        sys.exit(1)
    text, path = out(), os.path.join(SITE, "page.json")
    if "--check" in sys.argv:
        if not os.path.exists(path) or open(path, encoding="utf-8").read() != text:
            sys.exit("site/page.json is out of date: run build.py")
    else:
        open(path, "w", encoding="utf-8").write(text)
    print(*("ok  " + o for o in ok), sep="\n")
