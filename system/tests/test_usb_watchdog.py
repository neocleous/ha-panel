"""The voice watchdog against stand-in tools: it must say so when it gives up, and take it back."""
import os
import subprocess
import time

HERE = os.path.dirname(os.path.abspath(__file__))
SCRIPT = os.path.join(HERE, "..", "voice", "usb-watchdog.sh")


def wait_for(path, text, secs=15):
    end = time.monotonic() + secs
    while time.monotonic() < end:
        if path.exists() and path.read_text().strip().startswith(text) and (text or not path.read_text().strip()):
            return True
        time.sleep(0.1)
    return False


def test_gives_up_and_recovers(tmp_path):
    tools = tmp_path / "bin"
    tools.mkdir()
    for name, body in (("systemctl", 'case "$1" in show) echo 0;; esac'), ("uhubctl", ":")):
        f = tools / name
        f.write_text(f"#!/bin/sh\n{body}\n")
        f.chmod(0o755)
    usb = tmp_path / "usb"
    usb.mkdir()
    problem, count = tmp_path / "voice-problem", tmp_path / "cycles"
    env = dict(os.environ, PATH=f"{tools}:{os.environ['PATH']}", USB_SYSFS=str(usb), PROBLEM_FILE=str(problem),
               COUNT_FILE=str(count), CHECK_EVERY="0.1", MISSING_SECS="0", COOLDOWN_SECS="0", MAX_PER_HOUR="1",
               OFF_SECS="0", POLL_SECS="0", SETTLE_SECS="0")
    p = subprocess.Popen(["bash", SCRIPT], env=env, stdout=subprocess.DEVNULL, stderr=subprocess.STDOUT)
    try:
        assert wait_for(problem, "ReSpeaker missing")
        assert count.read_text().strip() == "1"
        dev = usb / "1-1"
        dev.mkdir()
        (dev / "idProduct").write_text("0019\n")
        (dev / "idVendor").write_text("2886\n")
        assert wait_for(problem, "")
    finally:
        p.kill()
        p.wait()
