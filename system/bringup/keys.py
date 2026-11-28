#!/usr/bin/env python3
"""
HA Panel (v5) — touch key check: which chip key each position is, and the
button number (HA action) it publishes with this panel's TOUCH_KEY_MAP.

    sudo /opt/ha-panel/venv/bin/python /opt/ha-panel/repo/system/bringup/keys.py

Asks you to touch the keys left to right, as seen from the front. Read-only
(polls the AT42QT1070's key status register, as the sensor daemon does).
Pass: the left-to-right positions publish buttons 3, 2, 1, 0 — the order of
the first panel, so the existing HA automation does the same thing per key.
"""

import importlib.util
import sys
import time

import smbus2

ADDR, REG_KEY_STATUS = 0x1B, 0x03
CONFIG = "/opt/ha-panel/sensor-config.py"
WANT = [3, 2, 1, 0]  # buttons, left to right, as on the first panel


def key_map():
    try:
        spec = importlib.util.spec_from_file_location("cfg", CONFIG)
        cfg = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(cfg)
        return tuple(getattr(cfg, "TOUCH_KEY_MAP", (0, 1, 2, 3)))
    except Exception:
        return (0, 1, 2, 3)


def wait_for_key(bus, timeout=20):
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        status = bus.read_byte_data(ADDR, REG_KEY_STATUS) & 0x0F
        if status:
            key = (status & -status).bit_length() - 1
            while bus.read_byte_data(ADDR, REG_KEY_STATUS) & 0x0F:
                time.sleep(0.05)
            return key
        time.sleep(0.05)
    return None


def main():
    km = key_map()
    print(f"TOUCH_KEY_MAP = {km}")
    bus = smbus2.SMBus(1)
    got = []
    for pos in ("leftmost", "second from left", "second from right", "rightmost"):
        print(f"Touch the {pos} key…", flush=True)
        key = wait_for_key(bus)
        if key is None:
            print("  nothing within 20 s")
            return 2
        print(f"  KEY{key} -> button {km[key]}")
        got.append(km[key])
    ok = got == WANT
    print(("PASS" if ok else "FAIL") + f": buttons left to right {got}, want {WANT}")
    if not ok:
        keys_lr = [km.index(b) for b in got]
        fix = [0, 0, 0, 0]
        for k, want in zip(keys_lr, WANT):
            fix[k] = want
        print(f"Set TOUCH_KEY_MAP = {tuple(fix)} in {CONFIG} and restart sensor-daemon.")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
