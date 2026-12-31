#!/usr/bin/env python3
"""Extract the published mark centers, on Fig. 5's shared symmetric-log scale."""

import hashlib
import json
import re
import xml.etree.ElementTree as ET
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PLOT = ROOT / "source/images/about/asv-gain-pairs.svg"
OUTPUT = ROOT / "theme-assets/research/observations.json"
MARKS = {"#reuse-4": 0, "#reuse-5": -1, "#reuse-6": 1}
XLINK = "{http://www.w3.org/1999/xlink}href"

# Both axes show the same symmetric-log domain, with different physical spans.
# Marker transforms are reflected into SVG screen coordinates.
x_min, x_zero = 35.110158, 131.59015
y_span, y_zero = 69.174, 103.30601
observations = []
counts = Counter()
for node in ET.parse(PLOT).iter():
    marker = node.get(XLINK)
    transform = node.get("transform", "")
    if marker not in MARKS or not transform:
        continue
    match = re.fullmatch(r"matrix\(1,0,0,-1,([^,]+),([^,]+)\)", transform)
    if not match or not node.tag.endswith("}use"):
        raise ValueError(f"Unexpected transform for data mark: {transform}")
    x, y = map(float, match.groups())
    left = round(10000 * (x - x_zero) / (x_zero - x_min))
    right = round(10000 * (y_zero - y) / y_span)
    # Retain the publication's own classification near zero after rounding.
    sign = MARKS[marker]
    if (sign == 1 and not (left >= 0 >= right)) or (sign == -1 and not (left <= 0 <= right)):
        raise ValueError(f"Mark direction inconsistent with its location: {left}, {right}, {sign}")
    observations.append([left, right, sign])
    counts[sign] += 1

if counts != {0: 497, -1: 267, 1: 240}:
    raise ValueError(f"Fig. 5 mark counts differ from the publication: {counts}")

data = json.loads(OUTPUT.read_text())
data["asv"]["svgSha256"] = hashlib.sha256(PLOT.read_bytes()).hexdigest()
data["asv"]["pairs"] = observations
header = data["asv"].pop("pairs")
formatted = json.dumps(data, ensure_ascii=False, indent=2)
# One row per published marker makes diffs and small spot-checks straightforward.
closing = '\n  }\n}'
rows = ',\n'.join('      ' + json.dumps(row, separators=(',', ':')) for row in header)
OUTPUT.write_text(formatted.removesuffix(closing) + ',\n    "pairs": [\n' + rows + '\n    ]' + closing + '\n')
