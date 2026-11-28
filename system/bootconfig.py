#!/usr/bin/env python3
"""
HA Panel — the panel's lines in config.txt and cmdline.txt (v5 panel).

config.txt: the panel's settings live in one managed block at the end of the
file, opened by "[all]" so they never land inside a model section such as
[cm5]. Any of the managed settings found outside the block (from an older
install or from Panel Setup's first boot) are removed first, so each appears
exactly once. Running it again changes nothing.

cmdline.txt: the v5 panel is landscape, so a console rotation (fbcon=rotate:N)
left by a portrait install is removed.

Settings and their reasons: hardware/notes/pi-config.md on the docs branch.

Usage: bootconfig.py [--config PATH] [--cmdline PATH]
Prints "changed" if either file was rewritten (a reboot is needed), else
"unchanged". Exit status 0 either way; 1 on an error.
"""

import argparse
import re
import sys

BEGIN = "# >>> ha-panel (managed by system/install.sh; edits inside this block are overwritten)"
END = "# <<< ha-panel"

MANAGED = [
    # Waveshare 8" DSI LCD (C), the panel's display, on the default DSI connector
    "dtoverlay=vc4-kms-dsi-waveshare-panel,8_0_inch",
    # TAS5756M on the main board, wired as the DigiAMP+: I2S with the Pi as
    # clock producer, I2C1 0x4C, amplifier mute on GPIO22 (released only while
    # a sound device is open)
    "dtoverlay=rpi-digiampplus,auto_mute_amp",
    # LD2410C radar on GPIO14/15 -> /dev/ttyAMA0 (the console stays on the
    # debug header's UART on the Pi 5)
    "dtparam=uart0=on",
    # Full USB current (1.6 A) for the ReSpeaker: the Pi is fed 5 V without
    # USB PD; also set automatically by PSU_MAX_CURRENT=5000 in the EEPROM
    "usb_max_current_enable=1",
    # Bluetooth is not used
    "dtoverlay=disable-bt",
]

# A line belongs to the panel if it sets one of these keys (whatever value).
_KEYS = [
    re.compile(r"^\s*dtoverlay=vc4-kms-dsi-waveshare-panel\b"),
    re.compile(r"^\s*dtoverlay=rpi-digiampplus\b"),
    re.compile(r"^\s*dtparam=uart0\b"),
    re.compile(r"^\s*usb_max_current_enable\s*="),
    re.compile(r"^\s*dtoverlay=disable-bt\b"),
]


def managed_block():
    return "\n".join([BEGIN, "[all]"] + MANAGED + [END]) + "\n"


def rewrite_config(text):
    """Return config.txt with the panel's block at the end and no strays."""
    lines = text.splitlines()
    out = []
    inside = False
    for line in lines:
        if line.strip() == BEGIN:
            inside = True
            continue
        if inside:
            if line.strip() == END:
                inside = False
            continue
        if any(k.match(line) for k in _KEYS):
            continue
        out.append(line)
    while out and out[-1].strip() == "":
        out.pop()
    body = "\n".join(out)
    return (body + "\n\n" if body else "") + managed_block()


def rewrite_cmdline(text):
    """Remove any fbcon=rotate:N; cmdline.txt stays one line."""
    line = text.strip("\n")
    line = re.sub(r"\s*\bfbcon=rotate:\d\b", "", line)
    return line + "\n"


def _apply(path, fn):
    with open(path) as f:
        old = f.read()
    new = fn(old)
    if new != old:
        with open(path, "w") as f:
            f.write(new)
        return True
    return False


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--config", default="/boot/firmware/config.txt")
    ap.add_argument("--cmdline", default="/boot/firmware/cmdline.txt")
    args = ap.parse_args(argv)
    try:
        changed = _apply(args.config, rewrite_config)
        changed = _apply(args.cmdline, rewrite_cmdline) or changed
    except OSError as e:
        print(f"error: {e}", file=sys.stderr)
        return 1
    print("changed" if changed else "unchanged")
    return 0


if __name__ == "__main__":
    sys.exit(main())
