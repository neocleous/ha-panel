import importlib.util
import os

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location(
    "landscape", os.path.join(HERE, "..", "..", "home-assistant", "landscape.py"))
ls = importlib.util.module_from_spec(spec)
spec.loader.exec_module(ls)

# The shape of the panel-01 dashboard (2026-11-28), with made-up entities.
PORTRAIT = {
    "kiosk_mode": {"kiosk": True},
    "views": [{
        "type": "sections", "path": "home", "title": "Living Room",
        "sections": [
            {"type": "grid", "column_span": 4, "cards": [
                {"type": "heading", "heading": "Media"},
                {"type": "media-control", "entity": "media_player.x",
                 "grid_options": {"columns": 18, "rows": 4}},
                {"type": "tile", "entity": "script.y", "grid_options": {"columns": 6, "rows": 4}},
                {"type": "tile", "entity": "media_player.z",
                 "grid_options": {"columns": "full", "rows": "auto"}},
            ]},
            {"type": "grid", "column_span": 4, "cards": [
                {"type": "weather-forecast", "entity": "weather.w",
                 "grid_options": {"columns": 24, "rows": 4}},
            ]},
        ],
    }],
}


def test_landscape_layout():
    out = ls.to_landscape(PORTRAIT)
    view = out["views"][0]
    assert view["max_columns"] == 3 and view["dense_section_placement"] is True
    assert all(s["column_span"] == 1 for s in view["sections"])
    media = view["sections"][0]["cards"]
    assert media[1]["grid_options"]["columns"] == "full"   # 18 > 12
    assert media[2]["grid_options"]["columns"] == 6         # fits, kept
    assert view["sections"][1]["cards"][0]["grid_options"]["columns"] == "full"
    assert out["kiosk_mode"] == {"kiosk": True}             # everything else kept
    assert PORTRAIT["views"][0]["sections"][0]["column_span"] == 4  # input untouched
