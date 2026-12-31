import importlib.util
import os
import sys
import types

HERE = os.path.dirname(os.path.abspath(__file__))


def load():
    # screen-sleep.py imports evdev at the top; the logic tested here needs none of it.
    evdev = types.ModuleType("evdev")
    evdev.InputDevice = object
    evdev.ecodes = types.SimpleNamespace(EV_ABS=3, ABS_MT_POSITION_X=53)
    evdev.list_devices = lambda: []
    sys.modules.setdefault("evdev", evdev)
    spec = importlib.util.spec_from_file_location("screen_sleep",
                                                  os.path.join(HERE, "..", "screen-sleep.py"))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def test_is_near():
    ss = load()
    assert ss.is_near(True, 120, 150) is True
    assert ss.is_near(True, 150, 150) is True
    assert ss.is_near(True, 225, 150) is False   # someone in the room, not at the panel
    assert ss.is_near(False, 120, 150) is False
    assert ss.is_near(True, None, 150) is False  # distance not known yet
    assert ss.is_near(True, 0, 150) is False


def test_link_without_config_never_wakes():
    ss = load()
    link = ss.MqttLink(None)
    assert link.someone_near() is False


class Touch:
    """The touchscreen: a pipe to select on, events the test queues, and the grab."""

    def __init__(self):
        self.fd, self._w = os.pipe()
        self.grabbed = False
        self.events = 0
        self.passed_on = 0      # touches the dashboard would have received

    def tap(self):
        os.write(self._w, b"x")
        self.events += 1
        if not self.grabbed:
            self.passed_on += 1

    def read_one(self):
        if not self.events:
            return None
        self.events -= 1
        os.read(self.fd, 1)
        return "event"

    def grab(self):
        self.grabbed = True

    def ungrab(self):
        self.grabbed = False


class Rig:
    def __init__(self, tmp_path, timeout=10):
        self.ss = load()
        self.path = tmp_path / "brightness"
        self.path.write_text("0")
        self.touch = Touch()
        self.target = 120
        self.reported = []
        self.t = 0.0
        self.screen = self.ss.Screen(self.touch, str(self.path), lambda: self.target, off=0,
                                     timeout=timeout, report=self.reported.append,
                                     clock=lambda: self.t)

    @property
    def level(self):
        return int(self.path.read_text())

    def tick(self, seconds=1, near=False, command=None, key=False):
        self.t += seconds
        self.screen.tick(near=near, command=command, key=key)


def test_the_screen_starts_awake_and_says_so(tmp_path):
    rig = Rig(tmp_path)
    assert rig.level == 120
    assert rig.reported == [True]


def test_sleep_and_wake_report_the_real_state(tmp_path):
    rig = Rig(tmp_path)
    rig.tick(11)
    assert (rig.level, rig.touch.grabbed, rig.reported[-1]) == (0, True, False)
    rig.touch.tap()
    rig.screen.touched()
    assert (rig.level, rig.touch.grabbed, rig.reported[-1]) == (120, False, True)
    assert rig.touch.passed_on == 0     # the wake touch never reaches the dashboard


def test_switched_off_in_home_assistant_stays_off(tmp_path):
    rig = Rig(tmp_path)
    rig.tick(command="off")
    assert (rig.level, rig.touch.grabbed, rig.reported[-1]) == (0, True, False)
    rig.target = 255                    # daylight: used to light the screen again
    rig.tick()
    assert rig.level == 0


def test_switched_off_with_someone_there_stays_off_until_they_leave_and_return(tmp_path):
    rig = Rig(tmp_path)
    rig.tick(near=True)
    rig.tick(near=True, command="off")
    rig.tick(near=True)
    assert rig.level == 0
    rig.tick(rig.ss.LEFT_AFTER_SECS)
    assert rig.level == 0
    rig.tick(near=True)
    assert rig.level == 120


def test_sleeps_with_someone_there_and_wakes_when_they_come_back(tmp_path):
    rig = Rig(tmp_path, timeout=120)
    for _ in range(119):
        rig.tick(near=True)
    assert rig.level == 120
    rig.tick(near=True)
    rig.tick(near=True)
    assert (rig.level, rig.touch.grabbed) == (0, True)
    for near in (True, False, False, True, True):       # the radar loses them for two seconds
        rig.tick(near=near)
        assert rig.level == 0
    for _ in range(rig.ss.LEFT_AFTER_SECS + 1):
        rig.tick()
    rig.tick(near=True)
    assert rig.level == 120
    rig.touch.tap()
    assert rig.touch.passed_on == 1     # the first touch after walking up works


def test_someone_walking_up_to_a_sleeping_screen_wakes_it_at_once(tmp_path):
    rig = Rig(tmp_path)
    rig.tick(11)
    rig.tick(near=True)
    assert rig.level == 120


def test_a_touch_key_wakes_the_screen_and_counts_as_a_touch(tmp_path):
    rig = Rig(tmp_path)
    rig.tick(11, near=True)
    assert rig.level == 0
    rig.tick(near=True, key=True)
    assert (rig.level, rig.touch.grabbed) == (120, False)
    rig.tick(9, key=True)
    rig.tick(9)
    assert rig.level == 120
    rig.tick(2)
    assert rig.level == 0


def test_switched_on_in_home_assistant_gives_the_touch_back(tmp_path):
    rig = Rig(tmp_path)
    rig.tick(11)
    rig.tick(command="on")
    assert (rig.level, rig.touch.grabbed, rig.reported[-1]) == (120, False, True)
    rig.tick(9)
    assert rig.level == 120             # a full timeout from the command
    rig.tick(2)
    assert rig.level == 0


def test_a_failed_backlight_write_is_not_reported_as_done(tmp_path):
    rig = Rig(tmp_path)
    rig.path.unlink()
    rig.path.mkdir()                    # cannot be written
    rig.tick(command="off")
    assert rig.reported == [True]


def make_link(monkeypatch):
    """An MqttLink with a client that records instead of connecting."""
    ss = load()

    class Client:
        def __init__(self, **kwargs):
            self.sent, self.subscribed, self.will = [], [], None

        def username_pw_set(self, *a): pass
        def reconnect_delay_set(self, **k): pass
        def connect_async(self, *a, **k): pass
        def loop_start(self): pass

        def will_set(self, topic, payload, qos=0, retain=False):
            self.will = (topic, payload, retain)

        def subscribe(self, subs):
            self.subscribed = [t for t, _ in subs]

        def publish(self, topic, payload, qos=0, retain=False):
            assert retain
            self.sent.append((topic, payload))

    monkeypatch.setattr("paho.mqtt.client.Client", Client)
    cfg = types.SimpleNamespace(PANEL_ID="panel-09", MQTT_BROKER="x", MQTT_USERNAME="x",
                                MQTT_PASSWORD="x")
    link = ss.MqttLink(cfg)

    def receive(topic, payload, retain=False):
        link.client.on_message(link.client, None, types.SimpleNamespace(
            topic=f"home/panel-09/{topic}", payload=payload.encode(), retain=retain))
    return link, receive


def test_the_screen_state_is_sent_on_every_connect(monkeypatch):
    link, _ = make_link(monkeypatch)
    assert link.client.will == ("home/panel-09/status/screen", "offline", True)
    link.report_screen(False)
    link.client.sent.clear()
    link.client.on_connect(link.client, None, None, 0)
    assert link.client.sent == [("home/panel-09/backlight/state", "off"),
                                ("home/panel-09/status/screen", "online")]


def test_a_backlight_command_is_taken_once(monkeypatch):
    link, receive = make_link(monkeypatch)
    link.client.on_connect(link.client, None, None, 0)
    assert "home/panel-09/backlight/set" in link.client.subscribed
    receive("backlight/set", "OFF")
    assert link.take_command() == "off"
    assert link.take_command() is None
    receive("backlight/set", "nonsense")
    receive("backlight/set", "on", retain=True)     # an old command kept by the broker
    assert link.take_command() is None


def test_nobody_is_near_when_the_radar_cannot_be_heard(monkeypatch):
    link, receive = make_link(monkeypatch)

    def someone():
        receive("status", "online")
        receive("radar/presence", "on")
        receive("radar/detection_distance", "80")
        assert link.someone_near() is True

    someone()
    receive("status", "offline")                    # the sensor daemon stopped
    assert link.someone_near() is False
    someone()
    link.client.on_disconnect(link.client, None, 1)  # the broker went away
    assert link.someone_near() is False


def test_a_key_press_is_taken_once(monkeypatch):
    link, receive = make_link(monkeypatch)
    link.client.on_connect(link.client, None, None, 0)
    assert "home/panel-09/touch/button3" in link.client.subscribed
    receive("touch/button3", "pressed", retain=True)    # an old state kept by the broker
    assert link.take_key() is False
    receive("touch/button3", "pressed")
    receive("touch/button3", "released")
    assert link.take_key() is True
    assert link.take_key() is False


def test_day_and_night_wait_for_the_screen_to_sleep(monkeypatch):
    link, receive = make_link(monkeypatch)
    applied = []
    monkeypatch.setitem(link.apply_waiting_theme.__func__.__globals__, "apply_theme", applied.append)
    receive("theme", "light", retain=True)              # at the start: at once
    assert applied == ["light"]
    receive("theme", "dark")
    assert applied == ["light"]
    link.apply_waiting_theme()
    link.apply_waiting_theme()
    assert applied == ["light", "dark"]
