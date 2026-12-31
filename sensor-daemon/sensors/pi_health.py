"""
Raspberry Pi 5 health readings for Home Assistant (architect decision D413).

Everything here is read from the kernel or the firmware; nothing is written.
Each reading is optional: a missing file or tool gives None, and the daemon
publishes only what it got.

Readings:
  cpu_temperature   SoC temperature, °C            /sys/class/thermal/thermal_zone0/temp
  throttled flags   firmware status bits            vcgencmd get_throttled
  input_voltage     the Pi's 5 V input, V           vcgencmd pmic_read_adc EXT5V_V
  fan_speed         Active Cooler, rpm              /sys/devices/platform/cooling_fan/hwmon/*/fan1_input
  cpu_load          1-minute load average           os.getloadavg()
  memory_used       % of RAM in use                 /proc/meminfo (MemAvailable)
  disk_used         % of the root filesystem used   shutil.disk_usage("/")
  boot_time         when the Pi last booted, UTC    /proc/uptime
  wifi_signal       Wi-Fi signal, dBm               /proc/net/wireless
  software_version  short commit of the panel repo  git rev-parse --short HEAD
  usb_power_cycles  ReSpeaker USB power cycles      /var/lib/ha-panel/usb-power-cycles
                    by the watchdog, since install  (system/voice/usb-watchdog.sh)
  last_update       outcome of the last update      /var/lib/ha-panel/update-result
  update_problem    True unless that says OK        (system/update.sh)

Throttled bits (Raspberry Pi documentation, vcgencmd get_throttled):
  0 under-voltage now, 1 ARM frequency capped now, 2 throttled now,
  3 soft temperature limit now, 16..19 the same since boot.
"""

import glob
import os
import re
import shutil
import subprocess
import time
from datetime import datetime, timezone

THERMAL_ZONE = "/sys/class/thermal/thermal_zone0/temp"
FAN_GLOB = "/sys/devices/platform/cooling_fan/hwmon/hwmon*/fan1_input"
MEMINFO = "/proc/meminfo"
UPTIME = "/proc/uptime"
WIRELESS = "/proc/net/wireless"
USB_CYCLES = "/var/lib/ha-panel/usb-power-cycles"
VOICE_PROBLEM = "/var/lib/ha-panel/voice-problem"
UPDATE_RESULT = "/var/lib/ha-panel/update-result"

THROTTLE_BITS = {
    "under_voltage": 0,
    "freq_capped": 1,
    "throttled": 2,
    "soft_temp_limit": 3,
    "under_voltage_since_boot": 16,
    "freq_capped_since_boot": 17,
    "throttled_since_boot": 18,
    "soft_temp_limit_since_boot": 19,
}


def _read(path):
    try:
        with open(path) as f:
            return f.read()
    except OSError:
        return None


def _run(args, timeout=5):
    try:
        out = subprocess.run(args, capture_output=True, text=True, timeout=timeout, check=False)
    except (OSError, subprocess.SubprocessError):
        return None
    if out.returncode != 0:
        return None
    return out.stdout


def parse_cpu_temperature(text):
    """'52350\\n' -> 52.4 (°C, one decimal)."""
    try:
        return round(int(text.strip()) / 1000.0, 1)
    except (AttributeError, ValueError):
        return None


def parse_throttled(text):
    """'throttled=0x50005\\n' -> {'under_voltage': True, ...} or None."""
    if not text:
        return None
    m = re.search(r"throttled=(0x[0-9a-fA-F]+)", text)
    if not m:
        return None
    value = int(m.group(1), 16)
    return {name: bool(value & (1 << bit)) for name, bit in THROTTLE_BITS.items()}


def parse_ext5v(text):
    """'  EXT5V_V volt(24)=5.15624000V\\n' -> 5.156 (V)."""
    if not text:
        return None
    m = re.search(r"EXT5V_V\s+volt\(\d+\)=([0-9.]+)V", text)
    if not m:
        return None
    return round(float(m.group(1)), 3)


def parse_memory_used(text):
    """/proc/meminfo -> % of RAM in use, from MemTotal and MemAvailable."""
    if not text:
        return None
    fields = {}
    for line in text.splitlines():
        key, _, rest = line.partition(":")
        parts = rest.split()
        if parts:
            try:
                fields[key] = int(parts[0])
            except ValueError:
                pass
    total = fields.get("MemTotal")
    avail = fields.get("MemAvailable")
    if not total or avail is None:
        return None
    return round(100.0 * (total - avail) / total, 1)


def parse_boot_time(text, now=None):
    """/proc/uptime -> ISO 8601 UTC boot time, to the minute (stable between reads)."""
    try:
        seconds = float(text.split()[0])
    except (AttributeError, IndexError, ValueError):
        return None
    now = time.time() if now is None else now
    boot = datetime.fromtimestamp(now - seconds, tz=timezone.utc).replace(second=0, microsecond=0)
    return boot.isoformat()


def parse_count(text):
    """A file holding one non-negative integer; a missing file counts 0."""
    if text is None:
        return 0
    try:
        return max(0, int(text.strip()))
    except ValueError:
        return None


def parse_update(text):
    """'OK (1a2b3c4, panel)\\n' -> (that line, False); anything else is a problem."""
    line = (text or "").strip()
    if not line:
        return None, None
    return line, not line.startswith("OK")


def parse_wifi_signal(text, interface="wlan0"):
    """/proc/net/wireless -> signal level of the interface in dBm."""
    if not text:
        return None
    for line in text.splitlines():
        if line.strip().startswith(interface + ":"):
            parts = line.split()
            # wlan0: status link level noise ...
            try:
                return int(float(parts[3].rstrip(".")))
            except (IndexError, ValueError):
                return None
    return None


def parse_problem(text):
    """The voice watchdog's note: no file -> None, empty -> False, a reason -> True."""
    if text is None:
        return None
    return bool(text.strip())


class PiHealth:
    """Collects one snapshot of the Pi's health per call to read()."""

    def __init__(self, repo_dir=None):
        self.repo_dir = repo_dir or os.path.abspath(
            os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
        )
        self._version = None

    def software_version(self):
        if self._version is None:
            # The daemon runs as root and the repo belongs to the panel user:
            # without safe.directory git refuses ("dubious ownership").
            out = _run(["git", "-c", f"safe.directory={self.repo_dir}", "-C", self.repo_dir,
                        "rev-parse", "--short", "HEAD"])
            if out:
                self._version = out.strip()
        return self._version

    def fan_speed(self):
        for path in sorted(glob.glob(FAN_GLOB)):
            text = _read(path)
            if text is not None:
                try:
                    return int(text.strip())
                except ValueError:
                    return None
        return None

    def disk_used(self):
        try:
            usage = shutil.disk_usage("/")
        except OSError:
            return None
        return round(100.0 * usage.used / usage.total, 1)

    def read(self):
        """One snapshot: a dict of reading name -> value (None where unavailable)."""
        try:
            load = round(os.getloadavg()[0], 2)
        except OSError:
            load = None
        data = {
            "cpu_temperature": parse_cpu_temperature(_read(THERMAL_ZONE)),
            "input_voltage": parse_ext5v(_run(["vcgencmd", "pmic_read_adc", "EXT5V_V"])),
            "fan_speed": self.fan_speed(),
            "cpu_load": load,
            "memory_used": parse_memory_used(_read(MEMINFO)),
            "disk_used": self.disk_used(),
            "boot_time": parse_boot_time(_read(UPTIME)),
            "wifi_signal": parse_wifi_signal(_read(WIRELESS)),
            "software_version": self.software_version(),
            "usb_power_cycles": parse_count(_read(USB_CYCLES)),
            "voice_problem": parse_problem(_read(VOICE_PROBLEM)),
        }
        data["last_update"], data["update_problem"] = parse_update(_read(UPDATE_RESULT))
        flags = parse_throttled(_run(["vcgencmd", "get_throttled"]))
        for name in THROTTLE_BITS:
            data[name] = None if flags is None else flags[name]
        return data
