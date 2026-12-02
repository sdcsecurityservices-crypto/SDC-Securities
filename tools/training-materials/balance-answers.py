#!/usr/bin/env python3
"""Spread correct answers evenly over A-D in a course JSON, so guessing a letter does not pass.

Moves the correct option to a target position (cycling A, B, C, D, shifted per course), keeping
the other options in their order. Questions whose options must stay in order are left alone:
numeric/ordered option sets, or "all/none of the above" style options.
Usage: python3 tools/training-materials/balance-answers.py content/training/<code>.json [...]
"""
import json, re, sys

ORDERED = re.compile(r"\b(all|none|both) of the above\b|^\s*[\d.,]+\s*(years?|months?|hours?|days?|%|minutes?)?\s*$", re.I)

def balance(path):
    d = json.load(open(path))
    qs = [c for l in d["lessons"] for c in l.get("check", [])]
    shift = sum(map(ord, d["code"])) % 4
    k = 0
    for c in qs:
        opts = c["options"]
        if len(opts) != 4 or any(ORDERED.search(o) for o in opts):
            continue
        right = opts[c["answer"]]
        target = (k + shift) % 4
        k += 1
        others = [o for i, o in enumerate(opts) if i != c["answer"]]
        others.insert(target, right)
        c["options"], c["answer"] = others, target
        assert c["options"][c["answer"]] == right
    json.dump(d, open(path, "w"), ensure_ascii=False, indent=2)
    open(path, "a").write("\n")
    dist = [c["answer"] for c in qs]
    print(path, "A/B/C/D =", [dist.count(i) for i in range(4)])

for p in sys.argv[1:]:
    balance(p)
