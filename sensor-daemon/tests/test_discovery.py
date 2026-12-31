import json

import discovery

ALL = {"environment", "light", "touch", "radar", "health"}


def msgs(features=ALL):
    return {t: p for t, p in discovery.discovery_messages("panel-01", "home/panel-01", features,
                                                          sw_version="abc1234")}


def test_first_panel_entities_keep_their_unique_ids_and_topics():
    m = msgs()
    expected = {
        "homeassistant/sensor/panel-01/panel-01_temperature/config": "home/panel-01/sensor/temperature",
        "homeassistant/sensor/panel-01/panel-01_humidity/config": "home/panel-01/sensor/humidity",
        "homeassistant/sensor/panel-01/panel-01_pressure/config": "home/panel-01/sensor/pressure",
        "homeassistant/sensor/panel-01/panel-01_voc/config": "home/panel-01/sensor/voc",
        "homeassistant/sensor/panel-01/panel-01_light/config": "home/panel-01/sensor/light",
        "homeassistant/binary_sensor/panel-01/panel-01_button0/config": "home/panel-01/touch/button0",
        "homeassistant/binary_sensor/panel-01/panel-01_button3/config": "home/panel-01/touch/button3",
        "homeassistant/switch/panel-01/panel-01_backlight/config": "home/panel-01/backlight/state",
    }
    for topic, state in expected.items():
        cfg = json.loads(m[topic])
        assert cfg["state_topic"] == state
        assert cfg["unique_id"] == topic.split("/")[3]
        assert cfg["device"]["identifiers"] == ["panel-01"]
        assert cfg["device"]["name"] == "Panel 01"
    assert json.loads(m["homeassistant/binary_sensor/panel-01/panel-01_button0/config"])[
        "payload_on"] == "pressed"


def test_every_entity_has_availability():
    for topic, payload in msgs().items():
        if payload:
            cfg = json.loads(payload)
            assert all(a["payload_not_available"] == "offline" for a in cfg["availability"])
            assert cfg["availability_mode"] == "all"
            assert "availability_topic" not in cfg   # Home Assistant refuses both


def topics(suffix, component="sensor"):
    cfg = json.loads(msgs()[f"homeassistant/{component}/panel-01/panel-01_{suffix}/config"])
    return [a["topic"] for a in cfg["availability"]]


def test_a_failed_sensor_takes_only_its_own_entities_offline():
    root = "home/panel-01/status"
    assert topics("temperature") == [root, f"{root}/environment"]
    assert topics("light") == [root, f"{root}/light"]
    assert topics("button2", "binary_sensor") == [root, f"{root}/touch"]
    assert topics("presence", "binary_sensor") == [root, f"{root}/radar"]
    assert topics("cpu_temperature") == [root]


def test_the_backlight_follows_the_screen_program_not_the_daemon():
    assert topics("backlight", "switch") == ["home/panel-01/status/screen"]


def test_proximity_is_retired():
    assert msgs()["homeassistant/sensor/panel-01/panel-01_proximity/config"] == ""


def test_new_entities():
    m = msgs()
    presence = json.loads(m["homeassistant/binary_sensor/panel-01/panel-01_presence/config"])
    assert presence["device_class"] == "occupancy"
    assert presence["state_topic"] == "home/panel-01/radar/presence"
    cpu = json.loads(m["homeassistant/sensor/panel-01/panel-01_cpu_temperature/config"])
    assert cpu["entity_category"] == "diagnostic"
    assert cpu["device"]["sw_version"] == "abc1234"
    uv = json.loads(m["homeassistant/binary_sensor/panel-01/panel-01_under_voltage/config"])
    assert uv["device_class"] == "problem"


def test_features_gate_entities():
    m = msgs({"health"})
    assert not any("presence" in t for t in m)
    assert any("cpu_temperature" in t for t in m)


def test_a_short_press_shows_for_two_seconds():
    m = msgs()
    press = json.loads(m["homeassistant/binary_sensor/panel-01/panel-01_button2_pressed/config"])
    assert press["state_topic"] == "home/panel-01/touch/button2"
    assert (press["payload_on"], press["off_delay"]) == ("pressed", 2)
    voice = json.loads(m["homeassistant/binary_sensor/panel-01/panel-01_voice_problem/config"])
    assert voice["state_topic"] == "home/panel-01/health/voice_problem"


def test_restart_and_shut_down_buttons():
    for suffix, command in (("restart", "restart"), ("shut_down", "shutdown")):
        cfg = json.loads(msgs(set())[f"homeassistant/button/panel-01/panel-01_{suffix}/config"])
        assert cfg["command_topic"] == "home/panel-01/system/set"
        assert cfg["payload_press"] == command
        assert cfg["entity_category"] == "config"
        assert "state_topic" not in cfg
    assert topics("restart", "button") == ["home/panel-01/status"]
