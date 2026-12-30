"""The daemon's MQTT side, with a recording client in place of the broker."""
import importlib
import sys
import types

import pytest


class Client:
    def __init__(self):
        self.sent = []
        self.connected = True
        self.subscribed = []

    def publish(self, topic, payload, qos=0, retain=False):
        assert retain
        if self.connected:          # paho drops a QoS 0 message sent while offline
            self.sent.append((topic, payload))

    def subscribe(self, topic):
        self.subscribed.append(topic)


@pytest.fixture
def daemon(monkeypatch):
    config = types.ModuleType("config")
    config.PANEL_ID = "panel-09"
    config.MQTT_USERNAME = config.MQTT_PASSWORD = "x"
    config.MQTT_BROKER = "127.0.0.1"
    monkeypatch.setitem(sys.modules, "config", config)
    for name in ("board", "busio", "adafruit_veml7700"):   # these only import on a Pi
        monkeypatch.setitem(sys.modules, name, types.ModuleType(name))
    for name in ("main", "sensors.veml6030"):
        monkeypatch.delitem(sys.modules, name, raising=False)
    main = importlib.import_module("main")
    monkeypatch.setattr(main, "mqtt_client", Client())
    yield main
    sys.modules.pop("main", None)


def connect(daemon):
    client = daemon.mqtt_client
    client.connected = True
    client.sent.clear()
    daemon.on_connect(client, None, None, 0)
    return dict(client.sent), [t for t, _ in client.sent]


def test_a_change_during_a_broker_outage_arrives_after_the_reconnect(daemon):
    daemon.publish("radar/presence", "on")
    daemon.publish("touch/button2", "pressed")
    daemon.mqtt_client.connected = False
    daemon.publish("radar/presence", "off")
    daemon.publish("touch/button2", "released")
    sent, _ = connect(daemon)
    assert sent["home/panel-09/radar/presence"] == "off"
    assert sent["home/panel-09/touch/button2"] == "released"


def test_the_panel_is_online_only_after_its_states_are_sent(daemon):
    daemon.publish("radar/presence", "off")
    _, order = connect(daemon)
    assert order[-1] == "home/panel-09/status"
    assert order.index("home/panel-09/radar/presence") < len(order) - 1


def test_each_source_has_its_own_availability(daemon):
    daemon.set_available("environment", False)
    sent, _ = connect(daemon)
    assert sent["home/panel-09/status/environment"] == "offline"
    daemon.set_available("environment", True)
    assert daemon.mqtt_client.sent[-1] == ("home/panel-09/status/environment", "online")


def test_features_without_hardware_are_offline_until_found(daemon):
    sent, _ = connect(daemon)
    for source in ("environment", "light", "touch", "radar"):
        assert sent[f"home/panel-09/status/{source}"] == "offline"


def test_the_backlight_belongs_to_the_screen_program(daemon):
    connect(daemon)
    assert not any("backlight" in topic for topic in daemon.mqtt_client.subscribed)


@pytest.fixture
def commands(daemon, monkeypatch, tmp_path):
    ran = []
    monkeypatch.setattr(daemon, "execute", ran.append)
    monkeypatch.setattr(daemon, "UPDATE_MARKER", str(tmp_path / "updating"))
    return ran


def press(daemon, payload, retain=False):
    daemon.on_message(daemon.mqtt_client, None, types.SimpleNamespace(
        topic="home/panel-09/system/set", payload=payload.encode(), retain=retain))


def test_the_buttons_restart_and_shut_down(daemon, commands):
    connect(daemon)
    assert "home/panel-09/system/set" in daemon.mqtt_client.subscribed
    press(daemon, "restart")
    press(daemon, "shutdown")
    assert commands == [["systemctl", "reboot"], ["systemctl", "poweroff"]]


def test_an_old_or_unknown_command_does_nothing(daemon, commands):
    press(daemon, "restart", retain=True)   # kept by the broker: it would restart for ever
    press(daemon, "format")
    assert commands == []


def test_no_restart_in_the_middle_of_an_update(daemon, commands):
    marker = open(daemon.UPDATE_MARKER, "w")
    marker.close()
    press(daemon, "restart")
    assert commands == []
    old = daemon.time.time() - 3 * 3600     # an update that hangs does not lock the panel
    daemon.os.utime(daemon.UPDATE_MARKER, (old, old))
    press(daemon, "restart")
    assert commands == [["systemctl", "reboot"]]
