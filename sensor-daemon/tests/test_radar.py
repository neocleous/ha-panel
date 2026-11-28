import os
import struct
import threading
import time

import pytest

from sensors.ld2410c import LD2410C, RadarState


class Clock:
    def __init__(self):
        self.t = 0.0

    def __call__(self):
        return self.t


def test_presence_is_immediate_and_numbers_are_throttled():
    clock = Clock()
    st = RadarState(min_interval=1.0, clock=clock)
    out = dict(st.update(1, 120, 60, 0, 0, 120))
    assert out["radar/presence"] == "on"
    assert out["radar/target"] == "moving"
    assert out["radar/detection_distance"] == 120

    clock.t = 0.2  # inside the interval: only state changes go out
    out = dict(st.update(2, 0, 0, 115, 40, 115))
    assert out == {"radar/target": "static"}

    clock.t = 1.5  # interval passed: numbers that moved beyond the deadband
    out = dict(st.update(2, 0, 0, 115, 40, 115))
    assert out["radar/static_distance"] == 115
    assert out["radar/moving_distance"] == 0
    assert "radar/detection_distance" not in out  # 120 -> 115 is inside the 10 cm band


def test_absence_publishes_off_and_zeroes():
    clock = Clock()
    st = RadarState(clock=clock)
    st.update(3, 200, 50, 180, 30, 190)
    clock.t = 2.0
    out = dict(st.update(0, 0, 0, 0, 0, 0))
    assert out["radar/presence"] == "off"
    assert out["radar/target"] == "none"
    assert out["radar/detection_distance"] == 0


def test_calibration_states_are_ignored():
    st = RadarState()
    assert st.update(5, 0, 0, 0, 0, 0) == []
    assert st.presence is None


def basic_frame(status, mdist, menergy, sdist, senergy, ddist):
    """An LD2410 basic report frame as the radar sends it on the UART."""
    payload = (bytes([0x02, 0xAA]) + struct.pack("<BHBHBH", status, mdist, menergy, sdist,
                                                  senergy, ddist) + bytes([0x55, 0x00]))
    return (bytes.fromhex("F4F3F2F1") + struct.pack("<H", len(payload)) + payload
            + bytes.fromhex("F8F7F6F5"))


@pytest.mark.skipif(not hasattr(os, "openpty"), reason="needs a pseudo-terminal")
def test_reports_through_the_library_on_a_pty():
    master, slave = os.openpty()
    published = []
    got = threading.Event()

    def publish(suffix, payload):
        published.append((suffix, payload))
        if suffix == "radar/presence":
            got.set()

    radar = LD2410C(publish, device=os.ttyname(slave), log=lambda m: None, silence_timeout=10)
    radar.start()
    try:
        deadline = time.monotonic() + 8
        while not got.is_set() and time.monotonic() < deadline:
            os.write(master, basic_frame(1, 150, 70, 0, 0, 150))
            time.sleep(0.1)
    finally:
        radar.stop()
    assert ("radar/presence", "on") in published
    assert ("radar/detection_distance", 150) in published
