"""The setup pages' server, over HTTP, with a stub nmcli that keeps its profiles in files."""

import json
import os
import re
import threading
import urllib.error
import urllib.request
from http.server import HTTPServer
from pathlib import Path

import pytest

import server

UI = Path(server.__file__).parent

# $T/devices: the device states. $T/profiles/NAME: a saved Wi-Fi's SSID. A
# connection comes up when $T/password holds the password it was added with.
NMCLI = r'''#!/bin/bash
echo "nmcli $*" >> "$T/calls"
[ ! -f "$T/broken" ] || exit 8
case "$*" in
  "-t -f TYPE,STATE device"*) cat "$T/devices" ;;
  *"wifi list"*) cat "$T/scan" ;;
  "-t -f UUID,TYPE connection show"*)
    for f in "$T/profiles/"*; do echo "$(basename "$f"):802-11-wireless"; done
    echo "wired:802-3-ethernet" ;;
  *"-g 802-11-wireless.ssid connection show uuid "*) cat "$T/profiles/${!#}" ;;
  "connection add "*)
    while [ $# -gt 0 ]; do
      case "$1" in con-name) n="$2" ;; ssid) s="$2" ;; wifi-sec.psk) p="$2" ;; esac; shift
    done
    printf '%s' "$s" > "$T/profiles/$n"; printf '%s' "$p" > "$T/given" ;;
  *"connection up id "*)
    if [ "$(cat "$T/given")" = "$(cat "$T/password")" ]; then echo "wifi:connected" > "$T/devices"
    else echo "Error: Connection activation failed: Secrets were required, but not provided." >&2; exit 4; fi ;;
  "connection delete "*) rm "$T/profiles/${!#}" ;;
  *) echo "unexpected: $*" >&2; exit 2 ;;
esac
'''


class Panel:
    def __init__(self, tmp, port):
        self.t = tmp
        self.url = f"http://127.0.0.1:{port}"

    def get(self, path):
        with urllib.request.urlopen(self.url + path, timeout=5) as r:
            return r.read().decode()

    def post(self, path, **data):
        req = urllib.request.Request(self.url + path, json.dumps(data).encode())
        with urllib.request.urlopen(req, timeout=5) as r:
            return json.loads(r.read())

    @property
    def profiles(self):
        return {f.name: f.read_text() for f in (self.t / "profiles").iterdir()}


@pytest.fixture
def panel(tmp_path, monkeypatch):
    (tmp_path / "bin").mkdir()
    (tmp_path / "profiles").mkdir()
    nmcli = tmp_path / "bin" / "nmcli"
    nmcli.write_text(NMCLI)
    nmcli.chmod(0o755)
    (tmp_path / "profiles" / "panel-wifi").write_text("Home")
    (tmp_path / "devices").write_text("wifi:disconnected\nloopback:connected (externally)\n")
    (tmp_path / "scan").write_text("Home:80:WPA2\nCaf\\:e <b>:60:\nFlat 3:40:WPA3\n"
                                   "Office:30:WPA2 802.1X\nHome:20:WPA2\n:70:WPA2\n")
    (tmp_path / "password").write_text("new secret")
    monkeypatch.setenv("T", str(tmp_path))
    monkeypatch.setenv("PATH", f"{tmp_path / 'bin'}:{os.environ['PATH']}")
    monkeypatch.setattr(server, "CONFIG_FILE", tmp_path / "config")
    monkeypatch.setattr(server, "CONNECT_SETTLE", 0)
    httpd = HTTPServer(("127.0.0.1", 0), server.ProvisioningHandler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    yield Panel(tmp_path, httpd.server_port)
    httpd.shutdown()
    httpd.server_close()


def test_every_address_the_pages_ask_for_exists(panel):
    for page in UI.glob("*.html"):
        for path in re.findall(r"fetch\('(/[^']+)'", page.read_text()):
            try:
                panel.get(path)
            except urllib.error.HTTPError as e:     # a POST address answers 405 to a GET
                assert e.code == 405, f"{page.name} asks for {path}"


def test_the_scan_lists_each_network_once_strongest_first(panel):
    nets = json.loads(panel.get("/scan"))["networks"]
    assert [(n["ssid"], n["signal"], n["secured"]) for n in nets] == [
        ("Home", 80, True), ("Caf:e <b>", 60, False), ("Flat 3", 40, True), ("Office", 30, True)]


@pytest.mark.parametrize("devices, connected", [
    ("wifi:connected", True),
    ("ethernet:connected\nwifi:disconnected", True),
    ("wifi:disconnected\nloopback:connected (externally)", False),
    ("wifi:connecting (getting IP configuration)", False),
])
def test_connected_means_wifi_or_cable(panel, devices, connected):
    (panel.t / "devices").write_text(devices + "\n")
    assert server.is_network_connected() is connected


def test_network_state_is_unknown_when_networkmanager_does_not_answer(panel):
    (panel.t / "broken").write_text("")
    assert server.network_state() is None


def test_a_new_password_replaces_the_old_profile(panel):
    (panel.t / "profiles" / "other").write_text("Cabin")
    assert panel.post("/connect", ssid="Home", password="new secret")["success"] is True
    assert sorted(panel.profiles.values()) == ["Cabin", "Home"]
    assert "panel-wifi" not in panel.profiles       # the one with the old password


def test_a_wrong_password_leaves_everything_as_it_was(panel):
    answer = panel.post("/connect", ssid="Home", password="wrong secret")
    assert answer == {"success": False, "error": "incorrect_password"}
    assert panel.profiles == {"panel-wifi": "Home"}


@pytest.mark.parametrize("ssid, security, expected", [
    ("Home", "WPA2", "wifi-sec.key-mgmt wpa-psk wifi-sec.psk new secret"),
    ("Home", "WPA2 WPA3", "wifi-sec.key-mgmt wpa-psk"),
    ("Flat 3", "WPA3", "wifi-sec.key-mgmt sae"),
])
def test_the_security_follows_the_network(panel, ssid, security, expected):
    panel.post("/connect", ssid=ssid, password="new secret", security=security)
    assert expected in (panel.t / "calls").read_text()


def test_an_open_network_needs_no_password(panel):
    (panel.t / "password").write_text("")
    assert panel.post("/connect", ssid="Caf:e <b>", password="", security="")["success"] is True
    assert "wifi-sec" not in (panel.t / "calls").read_text()


def test_the_first_set_up_goes_on_to_the_settings_once_connected(panel):
    assert "Connect to Wi-Fi" in panel.get("/")
    (panel.t / "devices").write_text("ethernet:connected\n")
    assert "Connect to Wi-Fi" not in panel.get("/")


def test_changing_only_the_wifi_cannot_touch_the_settings(panel, monkeypatch):
    monkeypatch.setattr(server, "WIFI_ONLY", True)
    (panel.t / "devices").write_text("wifi:connected\n")
    assert "Connect to Wi-Fi" in panel.get("/")
    assert json.loads(panel.get("/status"))["wifi_only"] is True
    with pytest.raises(urllib.error.HTTPError) as e:
        panel.post("/configure", panel_id="x")
    assert e.value.code == 403
    assert not (panel.t / "config").exists()


def test_a_network_name_is_never_run_as_html():
    page = (UI / "index.html").read_text()
    assert "${n.ssid}" not in page


def test_the_pages_are_made_for_the_landscape_screen():
    for page in UI.glob("*.html"):
        assert re.search(r"width: 1280px;\s*height: 800px;", page.read_text()), page.name
