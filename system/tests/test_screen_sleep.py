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
