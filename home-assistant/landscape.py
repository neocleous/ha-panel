#!/usr/bin/env python3
"""
HA Panel (v5) — turn the panel-01 dashboard from portrait into landscape.

The dashboard stays the same dashboard (url "panel-01", same cards, same
kiosk-mode settings); only its layout changes for the 1280 x 800 landscape
screen:
  - the sections view shows at most 3 columns, packed densely;
  - every section spans 1 column (they each spanned the full width, stacked);
  - cards wider than a 1-column section (12 grid columns) become full width;
  - a footer that stays at the bottom of the screen names the four touch keys,
    each label above its key. A press shows a tick on the label for two seconds;
    tapping a label does what its key does. The first label shows the mute.

It works on the dashboard as it is on the day it is applied, so edits made
until then are kept. Usage:
    python3 landscape.py current.json > landscape.json
The footer stands on its own (key_labels()), so another layout can use it too.
The key actions themselves are in touch-keys.yaml.
Applied on rebuild day with Daniel's yes (through the HA connector, or the
dashboard's raw configuration editor). Nothing here writes to Home Assistant.
"""

import copy
import json
import sys

MAX_COLUMNS = 3
SECTION_GRID_COLUMNS = 12  # grid columns of a 1-column section


# The keys' centres are 24 mm apart, 178 px on this screen, centred under it:
# four labels in 712 px stand above them.
KEY_FOOTER_WIDTH = 712
MUTE_SWITCH = "switch.panel_01_voice_mute"      # the voice device's own switch
KEY_PRESSED = "binary_sensor.panel_01_button_{}_pressed"  # on for two seconds after a press


def _tap(action, entity):
    return {"action": "perform-action", "perform_action": action, "target": {"entity_id": entity}}


# Left to right, as seen from the front: (button number, label, icon, what a tap does).
KEYS = [
    (2, "Bright", "mdi:brightness-7", _tap("scene.turn_on", "scene.living_room_bright")),
    (1, "Concentrate", "mdi:head-lightbulb", _tap("scene.turn_on", "scene.living_room_concentrate")),
    (0, "Lights", "mdi:lightbulb-auto", _tap("script.turn_on", "script.living_room_lights_on_adaptive")),
]


def _label(entity, name, icon, tap, color, shown_when):
    return {"type": "tile", "entity": entity, "name": name, "icon": icon, "color": color,
            "hide_state": True, "vertical": False, "tap_action": tap, "icon_tap_action": tap,
            "visibility": [shown_when]}


def key_labels():
    """The view's footer: one label above each touch key."""
    def is_on(entity):
        return {"condition": "state", "entity": entity, "state": "on"}

    def not_on(entity):
        return {"condition": "state", "entity": entity, "state_not": "on"}

    mute = _tap("switch.toggle", MUTE_SWITCH)
    cards = [
        _label(MUTE_SWITCH, "Mute mic", "mdi:microphone", mute, "primary", not_on(MUTE_SWITCH)),
        _label(MUTE_SWITCH, "Mic muted", "mdi:microphone-off", mute, "red", is_on(MUTE_SWITCH)),
    ]
    for button, name, icon, tap in KEYS:
        pressed = KEY_PRESSED.format(button)
        cards += [
            _label(pressed, name, icon, tap, "primary", not_on(pressed)),
            _label(pressed, name, "mdi:check-bold", tap, "green", is_on(pressed)),
        ]
    return {"card": {"type": "horizontal-stack", "cards": cards}, "max_width": KEY_FOOTER_WIDTH}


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
        view["footer"] = key_labels()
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
