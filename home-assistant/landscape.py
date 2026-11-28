#!/usr/bin/env python3
"""
HA Panel (v5) — turn the panel-01 dashboard from portrait into landscape.

The dashboard stays the same dashboard (url "panel-01", same cards, same
kiosk-mode settings); only its layout changes for the 1280 x 800 landscape
screen:
  - the sections view shows at most 3 columns, packed densely;
  - every section spans 1 column (they each spanned the full width, stacked);
  - cards wider than a 1-column section (12 grid columns) become full width.

It works on the dashboard as it is on the day it is applied, so edits made
until then are kept. Usage:
    python3 landscape.py current.json > landscape.json
Applied on rebuild day with Daniel's yes (through the HA connector, or the
dashboard's raw configuration editor). Nothing here writes to Home Assistant.
"""

import copy
import json
import sys

MAX_COLUMNS = 3
SECTION_GRID_COLUMNS = 12  # grid columns of a 1-column section


def _narrow(card):
    opts = card.get("grid_options")
    if isinstance(opts, dict) and isinstance(opts.get("columns"), int) \
            and opts["columns"] > SECTION_GRID_COLUMNS:
        opts["columns"] = "full"
    for child in card.get("cards", []) or []:
        _narrow(child)


def to_landscape(config):
    cfg = copy.deepcopy(config)
    for view in cfg.get("views", []):
        if view.get("type") != "sections":
            continue
        view["max_columns"] = MAX_COLUMNS
        view["dense_section_placement"] = True
        for section in view.get("sections", []):
            section["column_span"] = 1
            for card in section.get("cards", []):
                _narrow(card)
    return cfg


def main(argv):
    with open(argv[1]) as f:
        data = json.load(f)
    cfg = data.get("config", data)  # accepts the connector's reply or a bare config
    json.dump(to_landscape(cfg), sys.stdout, indent=2, ensure_ascii=False)
    print()
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
