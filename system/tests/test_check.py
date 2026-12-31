"""check.sh and amp-level.sh with stub commands: only the lines under test are looked at."""

import os
import subprocess
from pathlib import Path

import pytest

SYSTEM = Path(__file__).resolve().parents[1]
CARDS = " 0 [vc4hdmi0       ]: vc4-hdmi - vc4-hdmi-0\n 2 [DigiAMP        ]: RPi-DigiAMP - RPi DigiAMP+\n"

STUBS = {
    "amixer": 'echo "amixer $*" >> "$T/calls"; echo "  Mono: Playback 199 [96%] [$(cat "$T/level")]"',
    "journalctl": 'cat "$T/journal"',
    "pgrep": '[[ "$*" != *screen-sleep* ]] || [ -f "$T/screen-sleep" ]',
    "ss": 'case "$*" in *dport*) cat "$T/links" ;; esac',
    "ip": 'echo "default via 192.0.2.1 dev wlan0"',
    "ping": '[ -f "$T/network" ]',
    "sleep": "exit 0",
}


class Panel:
    def __init__(self, tmp):
        self.t = tmp
        (tmp / "bin").mkdir()
        for name, body in STUBS.items():
            f = tmp / "bin" / name
            f.write_text(f"#!/bin/bash\n{body}\n")
            f.chmod(0o755)
        self.write(cards=CARDS, level="-4.00dB", links="ESTAB sensor\nESTAB screen\n", network="",
                   journal="LD2410C: reporting, firmware 2.4\n",
                   config="MQTT_HOST='192.0.2.9'\nMQTT_PORT='1883'\n")
        self.write(**{"screen-sleep": ""})

    def write(self, **files):
        for name, text in files.items():
            (self.t / name).write_text(text)

    def run(self, script, *args):
        env = dict(os.environ, T=str(self.t), PATH=f"{self.t / 'bin'}:{os.environ['PATH']}",
                   HA_PANEL_BASE=str(self.t), HA_PANEL_CARDS=str(self.t / "cards"))
        return subprocess.run(["bash", str(SYSTEM / script), *args], env=env,
                              capture_output=True, text=True, timeout=30)

    def line(self, about):
        lines = [x for x in self.run("bringup/check.sh").stdout.splitlines() if about in x]
        assert len(lines) == 1, lines
        return lines[0].split()[0]


@pytest.fixture
def panel(tmp_path):
    return Panel(tmp_path)


def test_a_healthy_panel_passes(panel):
    for about in ("amplifier at -4.0 dB", "radar reporting", "screen-sleep.py", "network",
                  "connected to the MQTT broker"):
        assert panel.line(about) == "PASS", about


def test_a_wrong_amplifier_level_fails(panel):
    panel.write(level="0.00dB")
    assert panel.line("amplifier at -4.0 dB") == "FAIL"
    panel.write(cards="")
    assert panel.line("amplifier at -4.0 dB") == "FAIL"


def test_a_radar_that_only_has_its_port_open_fails(panel):
    panel.write(journal="LD2410C: port /dev/ttyAMA0 open, firmware not read ()\n"
                        "LD2410C: no report for 5.0s — reopening\n")
    assert panel.line("radar reporting") == "FAIL"


def test_a_radar_that_went_silent_fails(panel):
    panel.write(journal="LD2410C: reporting, firmware 2.4\nLD2410C: no report for 5.0s — reopening\n")
    assert panel.line("radar reporting") == "FAIL"


def test_a_missing_screen_program_fails(panel):
    (panel.t / "screen-sleep").unlink()
    assert panel.line("screen-sleep.py") == "FAIL"


def test_one_of_the_two_mqtt_links_missing_fails(panel):
    panel.write(links="ESTAB sensor\n")
    assert panel.line("connected to the MQTT broker") == "FAIL"


def test_home_assistant_being_off_is_not_the_panels_fault(panel):
    # The nightly update rolls a release back when a check that passed now fails.
    panel.write(links="", config="MQTT_HOST='127.0.0.1'\nMQTT_PORT='9'\n")
    assert panel.line("MQTT broker") == "INFO"
    assert panel.line("network") == "PASS"


def test_no_network_fails(panel):
    (panel.t / "network").unlink()
    assert panel.line("network") == "FAIL"


def test_the_amplifier_level_is_set(panel):
    out = panel.run("audio/amp-level.sh")
    assert out.returncode == 0, out.stderr
    assert "amixer -c 2 -q sset Digital -- -4.0dB" in (panel.t / "calls").read_text()


def test_a_late_sound_card_is_waited_for(panel):
    panel.write(cards="")
    (panel.t / "bin" / "sleep").write_text(f"#!/bin/bash\ncat > '{panel.t}/cards' <<'E'\n{CARDS}E\n")
    assert panel.run("audio/amp-level.sh").returncode == 0
    assert "sset" in (panel.t / "calls").read_text()


def test_a_missing_amplifier_is_a_failure(panel):
    # It used to exit 0: the level was then never set, and nothing said so.
    panel.write(cards="")
    out = panel.run("audio/amp-level.sh")
    assert out.returncode != 0
    assert "no DigiAMP card" in out.stdout + out.stderr
