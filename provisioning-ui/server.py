#!/usr/bin/env python3
"""
HA Panel provisioning server
Serves the provisioning UI on port 8080.
Handles Wi-Fi connection and panel configuration.

Endpoints:
  GET  /              → index.html  (Wi-Fi network list), or configure.html
                        when a panel without settings is already connected
  GET  /password.html → password.html
  GET  /configure.html→ configure.html
  GET  /scan          → JSON list of Wi-Fi networks
  GET  /status        → JSON: {connected, ip, config_exists, wifi_only}
  GET  /panel-info    → JSON: {hostname, gateway, ip}
  POST /resolve       → Resolve hostname to IP  {host}
  POST /connect       → Connect to Wi-Fi  {ssid, password, security}
  POST /configure     → Write config files + reboot

With --wifi-only (started by wifi_watch.py when a panel that is set up has no
network) it serves the Wi-Fi pages alone; /configure is refused, so the
panel's other settings cannot be changed or lost.
"""

import json
import socket
import logging
import os
import re
import subprocess
import sys
import time
import uuid
import urllib.parse
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path

# ── Paths ──────────────────────────────────────────────────────────────────────

PANEL_BASE         = Path("/opt/ha-panel")
CONFIG_FILE        = PANEL_BASE / "config"           # shell format, sourced by startup.sh
SENSOR_CONFIG_CANON= PANEL_BASE / "sensor-config.py" # canonical — lives OUTSIDE repo
REPO_DIR           = PANEL_BASE / "repo"
SENSOR_CONFIG_LINK = REPO_DIR / "sensor-daemon" / "config.py"  # symlink into repo
UI_DIR             = Path(__file__).parent
PORT               = 8080
WIFI_ONLY          = False      # --wifi-only
CONNECT_SETTLE     = 2          # seconds a new connection gets before it is checked

# ── Logging ────────────────────────────────────────────────────────────────────
# Minimal logging — never log passwords
logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
log = logging.getLogger("provisioning")

# ── Helper ─────────────────────────────────────────────────────────────────────

def run(cmd, timeout=15, check=False):
    """Run a shell command, return (returncode, stdout, stderr)."""
    try:
        # C.UTF-8: nmcli translates its states, and network names are UTF-8.
        r = subprocess.run(cmd, capture_output=True, encoding="utf-8", errors="replace",
                           timeout=timeout, env={**os.environ, "LC_ALL": "C.UTF-8"})
        return r.returncode, r.stdout, r.stderr
    except subprocess.TimeoutExpired:
        return 1, "", "timeout"
    except Exception as e:
        return 1, "", str(e)


def sh_quote(value):
    """
    Single-quote a value for the sourced shell config file, escaping embedded
    single quotes. Passwords/usernames with spaces, $, ! etc. survive bash
    sourcing intact. (Unquoted values with spaces break `source` entirely.)
    """
    return "'" + str(value).replace("'", "'\\''") + "'"


def py_quote(value):
    """Escape a value for embedding in a double-quoted Python string literal."""
    return str(value).replace("\\", "\\\\").replace('"', '\\"')


def chown_to_panel_user(path):
    """
    Match the file's ownership to the panel base directory's owner so the
    kiosk session (running as the panel user) can read it. Root-owned 600
    config files break startup.sh sourcing. No-op if not running as root.
    """
    try:
        st = PANEL_BASE.stat()
        os.chown(path, st.st_uid, st.st_gid)
    except (OSError, PermissionError) as e:
        log.warning(f"chown {path} failed (non-fatal): {e}")


def detect_backlight_path():
    """Return the sysfs brightness path for the first detected backlight."""
    bl = Path("/sys/class/backlight")
    if bl.exists():
        for entry in sorted(bl.iterdir()):
            brightness = entry / "brightness"
            if brightness.exists():
                log.info(f"Detected backlight: {brightness}")
                return str(brightness)
    # Known path for Waveshare 8" DSI on Pi 5
    return "/sys/class/backlight/11-0045/brightness"


def get_default_gateway():
    """Return the default gateway IP, or empty string."""
    _, out, _ = run(["ip", "route", "show", "default"])
    for line in out.splitlines():
        if "default" in line:
            parts = line.split()
            if "via" in parts:
                idx = parts.index("via")
                if idx + 1 < len(parts):
                    return parts[idx + 1]
    return ""


def get_local_ip():
    """Return the first non-loopback IP address."""
    _, out, _ = run(["hostname", "-I"])
    ips = out.strip().split()
    return ips[0] if ips else ""


def network_state():
    """True if Wi-Fi or a cable is connected, None if NetworkManager does not answer.

    Per device: the general state calls a panel with nothing but its loopback
    connected, and "disconnected" contains "connected".
    """
    rc, out, _ = run(["nmcli", "-t", "-f", "TYPE,STATE", "device"], timeout=5)
    if rc != 0:
        return None
    return any(line in ("wifi:connected", "ethernet:connected") for line in out.splitlines())


def is_network_connected():
    return network_state() is True


def split_terse(line):
    """The fields of one `nmcli -t` line, which escapes ':' and '\\' with a '\\'."""
    fields = [""]
    chars = iter(line)
    for c in chars:
        if c == "\\":
            fields[-1] += next(chars, "")
        elif c == ":":
            fields.append("")
        else:
            fields[-1] += c
    return fields


def wifi_profiles(ssid):
    """The UUIDs of the saved connections to this network."""
    _, out, _ = run(["nmcli", "-t", "-f", "UUID,TYPE", "connection", "show"])
    found = []
    for line in out.splitlines():
        fields = split_terse(line)
        if fields[1:] != ["802-11-wireless"]:
            continue
        _, name, _ = run(["nmcli", "-e", "no", "-g", "802-11-wireless.ssid",
                          "connection", "show", "uuid", fields[0]])
        if name.rstrip("\n") == ssid:
            found.append(fields[0])
    return found


def connect_wifi(ssid, password, security):
    """Join a network; returns None, or the error the password page has a text for.

    `nmcli dev wifi connect` reuses a saved profile, and replacing the password
    in one can leave it without its key type. So: a new profile, and only when
    it works do the old ones for the same network go. If it does not work,
    everything is as it was.
    """
    old = wifi_profiles(ssid)
    name = f"panel-wifi-{uuid.uuid4().hex[:8]}"
    add = ["nmcli", "connection", "add", "type", "wifi", "ifname", "*",
           "con-name", name, "ssid", ssid]
    if password:
        only_wpa3 = "WPA3" in security and "WPA2" not in security
        add += ["wifi-sec.key-mgmt", "sae" if only_wpa3 else "wpa-psk", "wifi-sec.psk", password]
    rc, _, err = run(add)
    if rc != 0:
        log.warning(f"nmcli connection add failed ({rc})")
        return "incorrect_password" if "psk" in err else "connection_failed"

    rc, _, err = run(["nmcli", "-w", "45", "connection", "up", "id", name], timeout=50)
    if rc == 0:
        time.sleep(CONNECT_SETTLE)
        if is_network_connected():
            for profile in old:
                run(["nmcli", "connection", "delete", "uuid", profile])
            return None
        err = "timeout"
    run(["nmcli", "connection", "delete", "id", name])
    log.warning(f"Could not connect to {ssid}: {err.strip()}")
    if "ecrets were required" in err:
        return "incorrect_password"
    if "could not be found" in err or "No network with SSID" in err:
        return "network_not_found"
    return "timeout" if "imeout" in err else "connection_failed"


# ── Request handler ────────────────────────────────────────────────────────────

class ProvisioningHandler(BaseHTTPRequestHandler):

    # Suppress default access log lines to avoid leaking credentials
    def log_message(self, fmt, *args):
        if "configure" not in (args[0] if args else ""):
            log.info(f"{self.client_address[0]} {fmt % args}")

    # ── Helpers ─────────────────────────────────────────────────────────────

    def send_json(self, data, status=200):
        body = json.dumps(data).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", len(body))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def send_file(self, fpath, content_type="text/html; charset=utf-8"):
        p = Path(fpath)
        if not p.exists():
            self.send_response(404)
            self.end_headers()
            return
        body = p.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", len(body))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def read_json(self):
        length = int(self.headers.get("Content-Length", 0))
        if length == 0:
            return {}
        return json.loads(self.rfile.read(length))

    # ── Routing ─────────────────────────────────────────────────────────────

    def do_GET(self):
        path = urllib.parse.urlparse(self.path).path

        routes = {
            "/":                 self.handle_start,
            "/index.html":       lambda: self.send_file(UI_DIR / "index.html"),
            "/password.html":    lambda: self.send_file(UI_DIR / "password.html"),
            "/configure.html":   lambda: self.send_file(UI_DIR / "configure.html"),
            "/scan":             self.handle_scan,
            "/status":           self.handle_status,
            "/panel-info":       self.handle_panel_info,
        }

        handler = routes.get(path)
        if handler:
            handler()
        elif path in ("/resolve", "/connect", "/configure"):
            self.send_response(405)
            self.end_headers()
        else:
            self.send_response(404)
            self.end_headers()

    def do_POST(self):
        path = urllib.parse.urlparse(self.path).path

        if path == "/resolve":
            self.handle_resolve()
        elif path == "/connect":
            self.handle_connect()
        elif path == "/configure" and WIFI_ONLY:
            self.send_json({"success": False, "error": "Only the Wi-Fi can be changed here"}, 403)
        elif path == "/configure":
            self.handle_configure()
        else:
            self.send_response(404)
            self.end_headers()

    # ── GET handlers ────────────────────────────────────────────────────────

    def handle_start(self):
        """The first set-up skips the Wi-Fi list when it is not (or no longer) needed."""
        first_settings = not WIFI_ONLY and is_network_connected()
        self.send_file(UI_DIR / ("configure.html" if first_settings else "index.html"))

    def handle_scan(self):
        """Scan for Wi-Fi networks via nmcli."""
        rc, out, err = run(
            ["nmcli", "-t", "-f", "SSID,SIGNAL,SECURITY", "dev", "wifi", "list", "--rescan", "yes"],
            timeout=20
        )
        networks = []
        seen = set()
        for line in out.strip().splitlines():
            fields = split_terse(line)
            if len(fields) < 3:
                continue
            ssid, signal, security = fields[0], fields[1], fields[2].strip()

            if not ssid or ssid in seen:
                continue
            seen.add(ssid)
            networks.append({
                "ssid":    ssid,
                "signal":  int(signal) if signal.isdigit() else 0,
                "secured": security not in ("--", ""),
                "security": security,
            })

        networks.sort(key=lambda x: x["signal"], reverse=True)
        self.send_json({"networks": networks[:20]})

    def handle_status(self):
        """Return current network state."""
        self.send_json({
            "connected":     is_network_connected(),
            "ip":            get_local_ip(),
            "config_exists": CONFIG_FILE.exists(),
            "wifi_only":     WIFI_ONLY,
        })

    def handle_panel_info(self):
        """Return hostname + gateway for pre-filling the setup wizard."""
        _, hostname, _ = run(["hostname"])
        hostname = hostname.strip() or "panel-01"
        gateway  = get_default_gateway()
        ip       = get_local_ip()
        self.send_json({
            "hostname": hostname,
            "gateway":  gateway,
            "ip":       ip,
        })

    # ── POST handlers ────────────────────────────────────────────────────────

    def handle_resolve(self):
        """
        Resolve a hostname to an IPv4 address.
        Returns the IP unchanged if the input is already an IP address.
        Used by the setup wizard to convert homeassistant.local → 192.168.x.x
        so MQTT config always contains a raw IP rather than an mDNS hostname.
        """
        try:
            data = self.read_json()
            host = data.get("host", "").strip()

            if not host:
                self.send_json({"success": False, "error": "No host provided"}, 400)
                return

            # getaddrinfo works for both hostnames and IPs; AF_INET = IPv4 only
            results = socket.getaddrinfo(host, None, socket.AF_INET)
            if not results:
                self.send_json({"success": False, "error": f"Could not resolve {host}"})
                return

            ip = results[0][4][0]
            log.info(f"Resolved {host} → {ip}")
            self.send_json({"success": True, "host": host, "ip": ip})

        except socket.gaierror as e:
            log.warning(f"DNS resolution failed for {data.get('host', '?')}: {e}")
            self.send_json({"success": False, "error": f"Could not resolve hostname"})
        except Exception as e:
            log.error(f"handle_resolve error: {e}")
            self.send_json({"success": False, "error": "Internal error"}, 500)

    def handle_connect(self):
        """Connect to a Wi-Fi network via nmcli."""
        try:
            data     = self.read_json()
            ssid     = data.get("ssid", "")
            password = data.get("password", "")

            if not ssid:
                self.send_json({"success": False, "error": "SSID is required"}, 400)
                return

            log.info(f"Connecting to SSID: {ssid}")
            error = connect_wifi(ssid, password, data.get("security", ""))
            self.send_json({"success": True} if error is None
                           else {"success": False, "error": error})

        except Exception as e:
            log.error(f"handle_connect error: {e}")
            self.send_json({"success": False, "error": "Internal error"}, 500)

    def handle_configure(self):
        """
        Write /opt/ha-panel/config and /opt/ha-panel/sensor-config.py,
        symlink sensor-config.py into the repo, then schedule a reboot.
        """
        try:
            data = self.read_json()

            panel_id  = data.get("panel_id",  "panel-01").strip()
            ha_url    = data.get("ha_url",    "").strip().rstrip("/")
            mqtt_host = data.get("mqtt_host", "").strip()
            mqtt_port = data.get("mqtt_port", "1883").strip()
            mqtt_user = data.get("mqtt_user", "").strip()
            mqtt_pass = data.get("mqtt_pass", "")

            # Validate required fields (never log mqtt_pass)
            if not all([ha_url, mqtt_host, mqtt_port, mqtt_user, mqtt_pass]):
                self.send_json({"success": False, "error": "All fields are required"}, 400)
                return

            if not ha_url.startswith("http"):
                self.send_json({"success": False, "error": "HA URL must start with http"}, 400)
                return

            if not re.match(r"^\d+$", mqtt_port) or not (1 <= int(mqtt_port) <= 65535):
                self.send_json({"success": False, "error": "MQTT port must be a number between 1 and 65535"}, 400)
                return

            if not re.match(r"^[a-z0-9-]+$", panel_id):
                self.send_json({"success": False, "error": "Panel ID must be lowercase letters, numbers and hyphens"}, 400)
                return

            log.info(f"Writing config: panel_id={panel_id} ha_url={ha_url} mqtt_host={mqtt_host} port={mqtt_port} user={mqtt_user}")

            backlight_path = detect_backlight_path()

            # ── 1. /opt/ha-panel/config (shell format) ──────────────────────
            # All values single-quoted via sh_quote so spaces/special chars
            # in usernames or passwords survive bash sourcing.
            PANEL_BASE.mkdir(parents=True, exist_ok=True)

            shell_config = (
                "# HA Panel runtime configuration\n"
                "# Generated by provisioning — use setup.sh to reconfigure\n"
                "#\n"
                f"PANEL_ID={sh_quote(panel_id)}\n"
                f"HA_URL={sh_quote(ha_url)}\n"
                f"MQTT_HOST={sh_quote(mqtt_host)}\n"
                f"MQTT_PORT={sh_quote(mqtt_port)}\n"
                f"MQTT_USER={sh_quote(mqtt_user)}\n"
                f"MQTT_PASS={sh_quote(mqtt_pass)}\n"
                f"BACKLIGHT_PATH={sh_quote(backlight_path)}\n"
                "ROTATION=normal\n"
            )
            CONFIG_FILE.write_text(shell_config)
            os.chmod(CONFIG_FILE, 0o600)
            chown_to_panel_user(CONFIG_FILE)

            # ── 2. /opt/ha-panel/sensor-config.py (canonical, outside repo) ─
            py_config = (
                "# Sensor daemon configuration\n"
                "# Generated by provisioning - use setup.sh to reconfigure\n"
                "# Canonical location: /opt/ha-panel/sensor-config.py\n"
                "# Linked into repo at: sensor-daemon/config.py\n"
                "# This file must NEVER be overwritten by git operations.\n"
                "\n"
                f'PANEL_ID = "{py_quote(panel_id)}"\n'
                "\n"
                "# MQTT\n"
                f'MQTT_BROKER   = "{py_quote(mqtt_host)}"\n'
                f'MQTT_PORT     = {mqtt_port}\n'
                f'MQTT_USERNAME = "{py_quote(mqtt_user)}"\n'
                f'MQTT_PASSWORD = "{py_quote(mqtt_pass)}"\n'
                'MQTT_TOPIC_ROOT = f"home/' + '{PANEL_ID}' + '"\n'
                "\n"
                "# I2C bus (bus 1 only - bus 0 does not exist on Pi 5)\n"
                "I2C_BUS = 1\n"
                "\n"
                "# Polling intervals in seconds\n"
                "POLL_INTERVAL_TOUCH = 0.025     # AT42QT1070 - 25ms, so that a quick tap is not missed\n"
                "POLL_INTERVAL_LIGHT = 10        # VEML6030 - 10s\n"
                "POLL_INTERVAL_ENV = 30          # BME680 - 30s\n"
                "POLL_INTERVAL_HEALTH = 60       # the Pi's own health - 60s\n"
                "\n"
                "# Touch keys: the button number published for the chip's KEY0..KEY3.\n"
                "# (3, 2, 1, 0) keeps each key position on the HA action it had with the\n"
                "# first touch board. Check at bring-up by touching each key.\n"
                "TOUCH_KEY_MAP = (3, 2, 1, 0)\n"
                "\n"
                "# LD2410C radar on UART0\n"
                "RADAR_DEVICE = \"/dev/ttyAMA0\"\n"
                "\n"
                "# Screen wakes when the radar sees someone this close (cm)\n"
                "RADAR_WAKE_DISTANCE_CM = 150\n"
                "\n"
                "# Screen brightness follows the room's light between these two readings (lux).\n"
                "# Estimates for the light sensor in the top cap: set them from a day of the\n"
                "# panel's Light sensor in Home Assistant (evening reading, bright-day reading).\n"
                "LUX_DARK = 2.0\n"
                "LUX_BRIGHT = 300.0\n"
                "\n"
                "# Backlight\n"
                f'BACKLIGHT_PATH = "{py_quote(backlight_path)}"\n'
                "BACKLIGHT_MAX = 255\n"
                "BACKLIGHT_ON = 255\n"
                "BACKLIGHT_OFF = 0\n"
                "\n"
                "# Calibration offsets - adjust after burn-in if needed\n"
                "TEMPERATURE_OFFSET = 0.0  # degrees C\n"
                "HUMIDITY_OFFSET    = 0.0  # percent RH\n"
            )
            SENSOR_CONFIG_CANON.write_text(py_config)
            os.chmod(SENSOR_CONFIG_CANON, 0o600)
            chown_to_panel_user(SENSOR_CONFIG_CANON)

            # ── 3. Symlink into repo (protected from git reset --hard) ───────
            if SENSOR_CONFIG_LINK.exists() or SENSOR_CONFIG_LINK.is_symlink():
                SENSOR_CONFIG_LINK.unlink()
            if SENSOR_CONFIG_LINK.parent.exists():
                SENSOR_CONFIG_LINK.symlink_to(SENSOR_CONFIG_CANON)
                log.info(f"Symlinked {SENSOR_CONFIG_LINK} → {SENSOR_CONFIG_CANON}")

            # ── 4. Respond success, then reboot ──────────────────────────────
            self.send_json({"success": True})

            # Reboot after a short delay so the HTTP response reaches the client
            subprocess.Popen(["sh", "-c", "sleep 4 && reboot"])
            log.info("Reboot scheduled in 4 seconds")

        except Exception as e:
            log.error(f"handle_configure error: {e}")
            self.send_json({"success": False, "error": "Internal server error"}, 500)


# ── Entry point ────────────────────────────────────────────────────────────────

if __name__ == "__main__":
    WIFI_ONLY = "--wifi-only" in sys.argv[1:]
    # Bind only to localhost — provisioning UI must not be exposed on the network
    server = HTTPServer(("127.0.0.1", PORT), ProvisioningHandler)
    log.info(f"Provisioning server listening on 127.0.0.1:{PORT}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        log.info("Stopped")
