"""The kiosk files startup.sh writes, and its wait for the network."""

import os
import re
import subprocess
from pathlib import Path

import pytest

STARTUP = Path(__file__).resolve().parents[1] / "startup.sh"


def function(name):
    return re.search(rf"^{name}\(\) \{{\n.*?^\}}", STARTUP.read_text(), re.S | re.M).group(0)


def bash(tmp_path, script):
    return subprocess.run(["bash", "-c", "set -euo pipefail; log() { :; }; " + script],
                          env=dict(os.environ, HOME=str(tmp_path)), capture_output=True, text=True,
                          timeout=20)


def autostart(tmp_path):
    out = bash(tmp_path, f'''
      LABWC_CONFIG_DIR="$HOME/labwc"; PANEL_OUTPUT=DSI-2; VENV_PY=/venv/python REPO_DIR=/repo
      SENSOR_CONFIG=/cfg.py LOG_FILE=/log
      {function("backlight_path")}
      {function("wlr_transform")}
      {function("write_labwc_config")}
      write_labwc_config "http://ha.local:8123"''')
    assert out.returncode == 0, out.stderr
    path = tmp_path / "labwc" / "autostart"
    assert subprocess.run(["bash", "-n", str(path)]).returncode == 0
    return path.read_text()


def test_helpers_are_started_again_when_they_stop(tmp_path):
    text = autostart(tmp_path)
    for helper in ("screen-sleep.py", "wifi_watch.py"):
        assert re.search(rf"while true; do\n[^\0]*?{re.escape(helper)}[^\0]*?\n *sleep 5\n *done &", text), helper


def test_the_screen_sleeps_after_two_minutes(tmp_path):
    assert "--timeout 120" in autostart(tmp_path)


def test_the_network_list_replaces_the_dashboard_while_its_marker_exists(tmp_path):
    text = autostart(tmp_path)
    assert '[ -f /tmp/panel-wifi-setup ] && KIOSK_URL="http://127.0.0.1:8080"' in text


@pytest.mark.parametrize("devices, waits", [
    ("wifi:connected", 0),
    ("ethernet:connected", 0),
    ("wifi:disconnected\nloopback:connected (externally)", 30),
])
def test_waiting_for_the_network(tmp_path, devices, waits):
    out = bash(tmp_path, f'''
      nmcli() {{ printf '%s\\n' "{devices}"; }}
      sleep() {{ echo waited; }}
      {function("wait_for_network")}
      wait_for_network''')
    assert out.returncode == 0, out.stderr
    assert out.stdout.count("waited") == waits
