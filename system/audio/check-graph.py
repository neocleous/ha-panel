#!/usr/bin/env python3
"""
HA Panel (v5) — check the audio graph: one tone in, the same tone out on both
branches.

Plays a 1 kHz tone at -6 dBFS into the default sink (which must be
"panel_out") and records the monitors of the two branches it feeds:
"ha_panel_amp" (the speakers, 48 kHz) and "ha_panel_echo_ref" (the
ReSpeaker's echo reference, 16 kHz). Pass: both carry the tone, and their
levels agree within 0.5 dB (no per-branch gain).

The speakers play the tone at a moderate level for 3 s. Run as the panel user
in its session (PipeWire is a user service):  python3 check-graph.py
Exit status 0 = pass, 1 = fail, 2 = could not run.

Checked on 2026-11-28 against PipeWire 1.0.5 with two null sinks standing in
for the amplifier and the ReSpeaker: both branches got the tone, levels equal.
"""

import math
import os
import struct
import subprocess
import sys
import tempfile
import time
import wave

TONE_HZ = 1000
SECONDS = 3
LEVEL = 0.5  # -6 dBFS
BRANCHES = (("ha_panel_amp", 48000), ("ha_panel_echo_ref", 16000))


def write_tone(path, rate=48000):
    amp = int(LEVEL * 32767)
    with wave.open(path, "w") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(rate)
        frames = bytearray()
        for i in range(rate * SECONDS):
            v = int(amp * math.sin(2 * math.pi * TONE_HZ * i / rate))
            frames += struct.pack("<hh", v, v)
        w.writeframes(bytes(frames))


def tone_level(path):
    """Peak amplitude of the 1 kHz component (Goertzel), left channel, 0..1."""
    with wave.open(path) as w:
        rate, n, ch = w.getframerate(), w.getnframes(), w.getnchannels()
        data = struct.unpack("<%dh" % (n * ch), w.readframes(n))
    left = data[0::ch]
    if not left:
        return 0.0
    # Only the loud part: drop silence before and after the tone.
    peak = max(abs(x) for x in left)
    voiced = [x for x in left if peak and abs(x) > 0.02 * peak] or left
    start = left.index(voiced[0])
    seg = left[start:start + rate * (SECONDS - 1)]
    c = 2 * math.cos(2 * math.pi * TONE_HZ / rate)
    s1 = s2 = 0.0
    for x in seg:
        s0 = x + c * s1 - s2
        s2, s1 = s1, s0
    power = s1 * s1 + s2 * s2 - c * s1 * s2
    return math.sqrt(max(power, 0.0)) * 2 / len(seg) / 32767


def main():
    with tempfile.TemporaryDirectory() as tmp:
        tone = os.path.join(tmp, "tone.wav")
        write_tone(tone)
        recs = []
        try:
            for name, rate in BRANCHES:
                out = os.path.join(tmp, f"{name}.wav")
                p = subprocess.Popen(["pw-record", "--target", name, "-P",
                                      "{ stream.capture.sink = true }", "--rate", str(rate),
                                      "--channels", "2", out],
                                     stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)
                recs.append((name, out, p))
            time.sleep(0.5)
            subprocess.run(["pw-cat", "-p", tone], check=True)
            time.sleep(0.5)
        except (OSError, subprocess.CalledProcessError) as e:
            print(f"could not run: {e}")
            return 2
        finally:
            for _, _, p in recs:
                p.terminate()
                p.wait(timeout=5)
        levels = {}
        for name, out, _ in recs:
            levels[name] = tone_level(out) if os.path.exists(out) else 0.0
            db = 20 * math.log10(levels[name]) if levels[name] > 0 else float("-inf")
            print(f"{name}: 1 kHz at {db:.2f} dBFS")
    a, r = (levels[n] for n, _ in BRANCHES)
    if a <= 0 or r <= 0:
        print("FAIL: a branch carried no tone (is panel_out the default sink? pw-link -l)")
        return 1
    diff = abs(20 * math.log10(a / r))
    if diff > 0.5:
        print(f"FAIL: branches differ by {diff:.2f} dB (a per-branch gain?)")
        return 1
    print(f"PASS: both branches carry the tone, {diff:.2f} dB apart")
    return 0


if __name__ == "__main__":
    sys.exit(main())
