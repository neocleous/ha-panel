#!/usr/bin/env python3
"""
HA Panel (v5): keys, radar, light sensor and microphones, tried through the
closed shell and the cloth. Takes about two minutes, asks for one thing at a
time and ends with four lines to keep.

    sudo python3 cloth.py

Works on a bench card (Raspberry Pi OS with i2c-tools and python3-serial) and
on an installed panel, where it stops the sensor daemon and starts it again.
On a bench card it sets the amplifier to -4 dB before it plays: the amplifier
starts at 0 dB, too much for the speakers.
"""

import array
import os
import re
import subprocess
import sys
import time
import wave

TOUCH, LIGHT = "0x1b", "0x48"
TAPS = 5
RADAR = ("/dev/ttyAMA0", 256000)
WAV = "/tmp/cloth.wav"
VENV = "/opt/ha-panel/venv/bin/python"
PANEL = os.path.isdir("/opt/ha-panel/repo")
HEAD, TAIL = b"\xf4\xf3\xf2\xf1", b"\xf8\xf7\xf6\xf5"


def run(*cmd):
    return subprocess.run(cmd, capture_output=True, text=True)


def i2c(addr, reg, word=False):
    r = run("i2cget", "-y", "1", addr, reg, *(["w"] if word else []))
    return int(r.stdout, 16) if r.returncode == 0 else None


# ── Light ────────────────────────────────────────────────────────────────────
def lux():
    """Gain 1, 100 ms: 0.0576 lx per count, the scale the sensor daemon uses."""
    counts = i2c(LIGHT, "0x04", word=True)
    return None if counts is None else round(counts * 0.0576, 1)


def light():
    run("i2cset", "-y", "1", LIGHT, "0x00", "0x0000", "w")
    time.sleep(0.5)
    room = lux()
    input("Cover the top of the unit with a hand, then press Enter ")
    time.sleep(0.3)
    return f"Light: {room} lx in the room, {lux()} lx under a hand"


# ── Keys ─────────────────────────────────────────────────────────────────────
def count_taps(status, clock=time.monotonic, sleep=time.sleep, secs=20, quiet=3):
    """Taps seen per chip key until `quiet` seconds after the last one."""
    seen, was, start = {}, 0, clock()
    last = start
    while clock() - start < secs and not (seen and clock() - last > quiet):
        now = (status() or 0) & 0x0F
        for k in range(4):
            if now & ~was & (1 << k):
                seen[k] = seen.get(k, 0) + 1
        if now:
            last = clock()
        was = now
        sleep(0.015)
    return seen


def keys():
    out = []
    for pos in ("leftmost", "second from left", "third from left", "rightmost"):
        print(f"Tap the {pos} key {TAPS} times, as you would in daily use", flush=True)
        seen = count_taps(lambda: i2c(TOUCH, "0x03"))
        out.append(" + ".join(f"{n} of {TAPS} (key {k})" for k, n in sorted(seen.items())) or f"0 of {TAPS}")
        print(f"  {out[-1]}")
    return "Keys, left to right: " + ", ".join(out)


# ── Radar ────────────────────────────────────────────────────────────────────
def frames(data):
    """(somebody there, distance in cm) for each whole report in the bytes."""
    out = []
    for part in data.split(HEAD)[1:]:
        if len(part) >= 19 and part[15:19] == TAIL and part[3] == 0xAA:
            out.append((part[4] in (1, 2, 3), int.from_bytes(part[11:13], "little")))
    return out


def radar():
    import serial
    with serial.Serial(*RADAR, timeout=1) as port:
        def listen(secs):
            port.reset_input_buffer()
            data, end = b"", time.monotonic() + secs
            while time.monotonic() < end:
                data += port.read(256)
            return frames(data)

        input("Stand 1 m in front of it. Press Enter, then stand still for 10 s ")
        near = listen(10)
        input("Press Enter, then leave the room for half a minute ")
        time.sleep(20)
        away = listen(8)
    if not near or not away:
        return "Radar: no reports"
    dist = sorted(d for there, d in near if there)
    return (f"Radar: at 1 m seen in {100 * len(dist) // len(near)}% of reports"
            + (f", {dist[len(dist) // 2]} cm" if dist else "")
            + f"; empty room seen as occupied in {100 * sum(t for t, _ in away) // len(away)}%")


# ── Microphones ──────────────────────────────────────────────────────────────
def card(listing, name):
    m = re.search(rf"^card (\d+):.*{name}", listing, re.M | re.I)
    return m and f"plughw:{m[1]},0"


def quiet_enough(card_number):
    """Set the amplifier to -4 dB; True only when it says it is there."""
    return "[-4.00dB]" in run("amixer", "-c", card_number, "sset", "Digital", "--", "-4.0dB").stdout


def peak_db(path):
    from math import log10
    with wave.open(path) as w:
        samples = array.array("h", w.readframes(w.getnframes()))
    top = max((abs(s) for s in samples), default=0)
    return round(20 * log10(top / 32768), 1) if top else None


def microphones():
    if PANEL:
        user = run("stat", "-c", "%U", "/opt/ha-panel").stdout.strip()
        uid = run("id", "-u", user).stdout.strip()
        me = ["sudo", "-u", user, "env", f"XDG_RUNTIME_DIR=/run/user/{uid}"]
        record = me + ["timeout", "-s", "INT", "6", "pw-record", "--target", "ha_panel_mic",
                       "--format", "s16", "--channels", "1", "--rate", "16000", WAV]
        play = me + ["pw-play", WAV]
    else:
        mic = card(run("arecord", "-l").stdout, "ReSpeaker")
        amp = card(run("aplay", "-l").stdout, "DigiAMP")
        if not mic:
            return "Microphones: the ReSpeaker is not listed"
        record = ["arecord", "-q", "-D", mic, "-f", "S16_LE", "-r", "16000", "-c", "2", "-d", "6", WAV]
        play = ["aplay", "-q", "-D", amp, WAV] if amp and quiet_enough(amp[7:-2]) else None
    input("Stand 1 m in front of it. Press Enter, then say one sentence in your normal voice ")
    if os.path.exists(WAV):
        os.remove(WAV)
    r = run(*record)
    if not os.path.exists(WAV):
        return f"Microphones: no recording ({r.stderr.strip()[-120:]})"
    peak = peak_db(WAV)
    if peak is None:
        return "Microphones: the recording is silent"
    if play is None:
        return f"Microphones: loudest {peak} dBFS, not played: the amplifier is not at -4 dB"
    print("Playing it back", flush=True)
    run(*play)
    return f"Microphones: loudest {peak} dBFS, recording in {WAV}"


def main():
    if os.geteuid() != 0:
        sys.exit("Run it with sudo.")
    try:
        import serial  # noqa: F401
    except ImportError:
        if os.path.exists(VENV) and os.path.realpath(sys.prefix) != "/opt/ha-panel/venv":
            os.execv(VENV, [VENV, os.path.abspath(__file__)])
        sys.exit("Missing: sudo apt install python3-serial i2c-tools")
    daemon = run("systemctl", "is-active", "--quiet", "sensor-daemon").returncode == 0
    if daemon:
        run("systemctl", "stop", "sensor-daemon")
    results = []
    try:
        for part in (light, keys, radar, microphones):
            try:
                results.append(part())
            except (OSError, ValueError, subprocess.SubprocessError) as e:
                results.append(f"{part.__name__.capitalize()}: {e}")
            print(f"  {results[-1]}\n", flush=True)
    finally:
        if daemon:
            run("systemctl", "start", "sensor-daemon")
    print("\n".join(["Through the cloth", *results]))


if __name__ == "__main__":
    main()
