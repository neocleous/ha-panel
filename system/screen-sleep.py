#!/usr/bin/env python3
"""
HA Panel — screen sleep + auto-brightness + theme-switch daemon.

Sleep: turns the backlight off two minutes after the last touch (--timeout),
even with someone in front of it, and wakes it on the next touch, on a touch
key, or when someone walks up. While the screen is asleep the touchscreen is held
under an exclusive evdev grab (EVIOCGRAB), so the wake touch — and the whole
gesture it belongs to — is swallowed and never reaches the compositor or
Chromium. No accidental button presses when waking the panel.

Auto-brightness: while awake, the backlight level follows ambient light.
The lux value comes from the sensor daemon via the MQTT broker (retained
topic <MQTT_TOPIC_ROOT>/sensor/light) — no second I2C reader on the
VEML6030, and the values match sensor.panel_XX_light in HA exactly, so the
anchors can be tuned against what HA shows. If MQTT or the config are
unavailable, brightness stays fixed at --on; if lux merely goes stale, the
last level is held (no jumps).

Mapping: log(lux) → linear brightness between two anchors (perceived
brightness is logarithmic). Tunables live in /opt/ha-panel/sensor-config.py;
all are optional, defaults in brackets:

    AUTO_BRIGHTNESS = True     # [True]  False = fixed --on brightness
    BRIGHTNESS_MIN  = 15       # [15]    level at/below LUX_DARK
    BRIGHTNESS_MAX  = 255      # [255]   level at/above LUX_BRIGHT
    LUX_DARK        = 0.1      # [0.1]   lux reading when the room feels dark
    LUX_BRIGHT      = 80.0     # [80.0]  lux reading in bright daylight

    Defaults were measured on the real enclosure: the VEML6030 sits shaded
    at the column base and reads only ~0.1–5 lx in normally lit rooms — far
    below "typical" indoor lux tables. Tune against sensor.panel_XX_light
    in HA, never against a phone lux app.

Theme switch: subscribes to the retained shared topic home/panels/theme
(payload "dark" or "light", published by a single HA automation on
sunset/sunrise for the whole panel fleet) plus the per-panel topic
<MQTT_TOPIC_ROOT>/theme for individual overrides. On a change it
writes/removes the /tmp/panel-dark marker and kills chromium; the kiosk
loop in labwc autostart restarts chromium within seconds, adding
--force-dark-mode when the marker exists, which makes the browser report
prefers-color-scheme: dark so HA renders its real dark theme. Duplicate
retained messages are ignored (no restart unless the state actually flips).
A change while the screen is lit waits until it sleeps, so the dashboard never
vanishes under a finger.

Wake on approach (v5 panel): subscribes to the sensor daemon's radar topics
<MQTT_TOPIC_ROOT>/radar/presence and .../radar/detection_distance. When the
radar reports someone within RADAR_WAKE_DISTANCE_CM of the panel, the screen
wakes before it is touched (the touch grab is released, so the first touch
then works normally). Staying there does not keep it lit: it sleeps after the
timeout, and wakes on approach again once they have been away for 10 seconds.
Someone further away in the room does not wake it. Tunables in
/opt/ha-panel/sensor-config.py, defaults in brackets:

    RADAR_WAKE              = True   # [True]  False = touch wakes only
    RADAR_WAKE_DISTANCE_CM  = 150    # [150]   the radar's gates are 75 cm

Radar presence only counts while the sensor daemon is there to vouch for it:
when the daemon or the broker is gone, nobody is near and touch still wakes.

Backlight switch in Home Assistant: this program owns the screen, so it also
answers the switch. <MQTT_TOPIC_ROOT>/backlight/set takes "on" and "off", and
.../backlight/state always says what the screen really does, including when it
sleeps and wakes by itself. "off" is the same sleep as after the timeout (the
next touch wakes it and is swallowed); someone standing there does not wake it
again until they have left and come back. "on" wakes it for one timeout.
<MQTT_TOPIC_ROOT>/status/screen is online while this program runs.

Replaces swayidle: do not run both.

Requirements:
  - evdev + paho-mqtt: run with /opt/ha-panel/venv/bin/python3 — the venv is
    created with --system-site-packages, so apt's python3-evdev is visible
    inside it alongside pip's paho-mqtt. Under system python3 (no paho) the
    daemon still runs, with auto-brightness and theme switching disabled.
  - user in 'input' group (read/grab /dev/input/event*)
  - write access to the backlight brightness node (udev rule: video group g+w)

Usage (from labwc autostart):
  /opt/ha-panel/venv/bin/python3 screen-sleep.py --timeout 120 \
      --backlight /sys/class/backlight/11-0045/brightness --on 200 \
      --config /opt/ha-panel/sensor-config.py
"""

import argparse
import importlib.util
import math
import os
import select
import subprocess
import sys
import threading
import time

from evdev import InputDevice, ecodes, list_devices

# Minimum change (0–255 scale) before a new brightness level is written —
# stops the backlight visibly hunting on small lux fluctuations.
BRIGHTNESS_DEADBAND = 6

# Auto-brightness anchor defaults — measured on the real enclosure (shaded
# VEML6030 at the column base). Override per panel in sensor-config.py.
DEFAULT_LUX_DARK = 0.1
DEFAULT_LUX_BRIGHT = 80.0

# Shared fleet-wide theme topic — one HA automation serves every panel.
SHARED_THEME_TOPIC = "home/panels/theme"

# Wake-on-approach default: two of the radar's 75 cm gates. Tune at bring-up
# against sensor.panel_XX_presence_distance in HA.
DEFAULT_RADAR_WAKE_DISTANCE_CM = 150

# Someone has left once the radar has seen nobody near for this long; shorter
# gaps are the radar losing a person who stands or sits still.
LEFT_AFTER_SECS = 10

# Marker file checked by the chromium loop in labwc autostart on every
# (re)launch: present = add --force-dark-mode. Lives in /tmp so a reboot
# starts clean; the retained MQTT theme message re-establishes the correct
# state within seconds of the MQTT connection coming up.
DARK_MARKER = "/tmp/panel-dark"


def log(msg):
    print(f"{time.strftime('%Y-%m-%d %H:%M:%S')} screen-sleep: {msg}", flush=True)


def find_touchscreen():
    """Return the first evdev device with multitouch absolute axes."""
    for path in list_devices():
        try:
            dev = InputDevice(path)
        except OSError:
            continue
        caps = dev.capabilities()
        abs_caps = caps.get(ecodes.EV_ABS, [])
        abs_codes = [code for code, _ in abs_caps]
        if ecodes.ABS_MT_POSITION_X in abs_codes:
            return dev
        dev.close()
    return None


def set_backlight(path, value):
    try:
        with open(path, "w") as f:
            f.write(str(value))
    except OSError as e:
        log(f"backlight write failed: {e}")


def drain(dev):
    """Read and discard all pending events."""
    try:
        while dev.read_one() is not None:
            pass
    except BlockingIOError:
        pass


def load_config(path):
    """Import the panel sensor config as a module. None on any failure."""
    try:
        spec = importlib.util.spec_from_file_location("panel_sensor_config", path)
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
        return mod
    except Exception as e:
        log(f"config load failed ({path}): {e} — mqtt features disabled")
        return None


def apply_theme(payload):
    """Reconcile the dark-mode marker with the requested theme; restart
    chromium only when the state actually changes."""
    want_dark = payload.strip().lower() == "dark"
    have_dark = os.path.exists(DARK_MARKER)
    if want_dark == have_dark:
        return
    try:
        if want_dark:
            with open(DARK_MARKER, "w"):
                pass
        else:
            os.remove(DARK_MARKER)
    except OSError as e:
        log(f"theme marker update failed: {e}")
        return
    log(f"theme -> {'dark' if want_dark else 'light'} — restarting chromium")
    # The kiosk while-loop in labwc autostart relaunches chromium ~3s later,
    # re-evaluating the marker to add/remove --force-dark-mode.
    subprocess.run(["pkill", "-x", "chromium"], check=False)


class MqttLink:
    """MQTT subscriptions shared by auto-brightness (lux) and theme switch.

    .enabled is True only when the MQTT subscription was set up; .read_lux()
    returns the latest lux or None if nothing has been received yet.
    """

    def __init__(self, cfg):
        self.enabled = False
        self.auto_brightness = False
        self.radar_wake = False
        self.wake_distance = DEFAULT_RADAR_WAKE_DISTANCE_CM
        self._lux = None
        self._presence = False
        self._distance = None
        self._daemon_up = False     # the sensor daemon, which speaks for the radar
        self._screen_on = None
        self._command = None
        self._key = False
        self._theme = None          # waits for the screen to sleep
        self._lock = threading.Lock()

        if cfg is None:
            return
        try:
            import paho.mqtt.client as mqtt
        except ImportError:
            log("paho-mqtt not importable — auto-brightness/theme disabled "
                "(run with /opt/ha-panel/venv/bin/python3)")
            return
        try:
            panel_id = cfg.PANEL_ID
            broker = cfg.MQTT_BROKER
            user = cfg.MQTT_USERNAME
            password = cfg.MQTT_PASSWORD
        except AttributeError as e:
            log(f"config missing MQTT settings ({e}) — auto-brightness/theme disabled")
            return
        port = int(getattr(cfg, "MQTT_PORT", 1883))
        topic_root = getattr(cfg, "MQTT_TOPIC_ROOT", f"home/{panel_id}")
        self.auto_brightness = bool(getattr(cfg, "AUTO_BRIGHTNESS", True))
        self.radar_wake = bool(getattr(cfg, "RADAR_WAKE", True))
        self.wake_distance = float(getattr(cfg, "RADAR_WAKE_DISTANCE_CM",
                                           DEFAULT_RADAR_WAKE_DISTANCE_CM))
        light_topic = f"{topic_root}/sensor/light"
        theme_topics = (f"{topic_root}/theme", SHARED_THEME_TOPIC)
        presence_topic = f"{topic_root}/radar/presence"
        distance_topic = f"{topic_root}/radar/detection_distance"
        daemon_topic = f"{topic_root}/status"
        set_topic = f"{topic_root}/backlight/set"
        key_topics = tuple(f"{topic_root}/touch/button{n}" for n in range(4))
        status_topic = f"{topic_root}/status/screen"
        self._state_topic = f"{topic_root}/backlight/state"

        # client_id MUST differ from the sensor daemon's (which uses PANEL_ID)
        # — identical ids make the broker disconnect the other client in a loop.
        client_id = f"{panel_id}-screensleep"
        try:
            client = mqtt.Client(
                client_id=client_id,
                callback_api_version=mqtt.CallbackAPIVersion.VERSION1,
            )
        except (AttributeError, TypeError):
            client = mqtt.Client(client_id=client_id)  # paho 1.x
        client.username_pw_set(user, password)
        client.will_set(status_topic, "offline", qos=1, retain=True)
        self.client = client

        def on_connect(c, userdata, flags, rc, *args):
            if rc == 0:
                subs = [(light_topic, 0), (set_topic, 0)]
                subs += [(t, 0) for t in theme_topics + key_topics]
                if self.radar_wake:
                    subs += [(daemon_topic, 0), (presence_topic, 0), (distance_topic, 0)]
                c.subscribe(subs)
                self._send_screen()
                c.publish(status_topic, "online", qos=1, retain=True)
                log(f"mqtt connected, subscribed {', '.join(t for t, _ in subs)}")
            else:
                log(f"mqtt connect failed rc={rc}")

        def on_disconnect(c, userdata, *args):
            with self._lock:
                self._presence, self._distance, self._daemon_up = False, None, False

        def on_message(c, userdata, msg):
            try:
                payload = msg.payload.decode()
            except UnicodeDecodeError:
                return
            if msg.topic in theme_topics:
                if msg.retain:      # what holds now, at the start or after a gap
                    apply_theme(payload)
                    return
                with self._lock:
                    self._theme = payload
                return
            if msg.topic in key_topics:
                if payload.strip().lower() == "pressed" and not msg.retain:
                    with self._lock:
                        self._key = True
                return
            if msg.topic == set_topic:
                word = payload.strip().lower()
                if word in ("on", "off") and not msg.retain:
                    with self._lock:
                        self._command = word
                return
            if msg.topic == daemon_topic:
                with self._lock:
                    self._daemon_up = payload.strip().lower() == "online"
                    if not self._daemon_up:
                        self._presence, self._distance = False, None
                return
            if msg.topic == presence_topic:
                with self._lock:
                    self._presence = payload.strip().lower() == "on"
                return
            if msg.topic == distance_topic:
                try:
                    value = float(payload)
                except ValueError:
                    return
                with self._lock:
                    self._distance = value
                return
            try:
                value = float(payload)
            except ValueError:
                return
            with self._lock:
                self._lux = value

        client.on_connect = on_connect
        client.on_disconnect = on_disconnect
        client.on_message = on_message
        client.reconnect_delay_set(min_delay=1, max_delay=60)
        try:
            # connect_async + loop_start: never blocks startup, reconnects
            # forever in the background if the broker is unreachable.
            client.connect_async(broker, port, keepalive=60)
            client.loop_start()
        except Exception as e:
            log(f"mqtt setup failed: {e} — auto-brightness/theme disabled")
            return
        self.enabled = True
        log(f"mqtt link up: {broker}:{port} (lux + theme)")

    def read_lux(self):
        with self._lock:
            return self._lux

    def someone_near(self):
        """True while the radar sees someone within the wake distance."""
        if not (self.enabled and self.radar_wake):
            return False
        with self._lock:
            return self._daemon_up and is_near(self._presence, self._distance,
                                               self.wake_distance)

    def take_command(self):
        """The Backlight switch's last command, "on" or "off", once; else None."""
        with self._lock:
            command, self._command = self._command, None
            return command

    def take_key(self):
        """True once after a touch key was pressed."""
        with self._lock:
            key, self._key = self._key, False
            return key

    def apply_waiting_theme(self):
        """Day or night has changed: restart the browser. Called while the screen sleeps."""
        with self._lock:
            theme, self._theme = self._theme, None
        if theme is not None:
            apply_theme(theme)

    def report_screen(self, on):
        """Tell Home Assistant whether the screen is lit; repeated on every connect."""
        self._screen_on = on
        if self.enabled:
            self._send_screen()

    def _send_screen(self):
        if self._screen_on is not None:
            self.client.publish(self._state_topic, "on" if self._screen_on else "off",
                                retain=True)


def is_near(presence, distance_cm, wake_distance_cm):
    """Presence on and a known distance within the wake distance (0 = unknown)."""
    return bool(presence) and distance_cm is not None and 0 < distance_cm <= wake_distance_cm


def make_brightness_fn(cfg, link, fallback):
    """Return a zero-arg function giving the current target brightness."""
    bmin = int(getattr(cfg, "BRIGHTNESS_MIN", 15)) if cfg else fallback
    bmax = int(getattr(cfg, "BRIGHTNESS_MAX", 255)) if cfg else fallback
    ldark = float(getattr(cfg, "LUX_DARK", DEFAULT_LUX_DARK)) if cfg else DEFAULT_LUX_DARK
    lbright = float(getattr(cfg, "LUX_BRIGHT", DEFAULT_LUX_BRIGHT)) if cfg else DEFAULT_LUX_BRIGHT
    if ldark <= 0:
        ldark = 0.1
    if lbright <= ldark:
        lbright = ldark * 10
    log_span = math.log(lbright) - math.log(ldark)

    def target():
        if not (link.enabled and link.auto_brightness):
            return fallback
        lux = link.read_lux()
        if lux is None:          # nothing received yet
            return fallback
        if lux <= ldark:
            return bmin
        if lux >= lbright:
            return bmax
        f = (math.log(lux) - math.log(ldark)) / log_span
        return round(bmin + f * (bmax - bmin))

    return target


def read_backlight(path):
    """The level the backlight really has, or None if it cannot be read."""
    try:
        with open(path) as f:
            return int(f.read().strip())
    except (OSError, ValueError):
        return None


class Screen:
    """The one owner of the backlight and the touch grab.

    Awake: lit, following the ambient light, touches go to the dashboard.
    Asleep: dark, touchscreen grabbed. report(on) is called with what the
    backlight really does, whenever that changes.
    """

    def __init__(self, dev, path, target, off, timeout, report, clock=time.monotonic):
        self.dev = dev
        self.path = path
        self.target = target        # () -> the level wanted while awake
        self.off = off
        self.timeout = timeout
        self.report = report
        self.clock = clock
        self.reported = None
        # Whoever was there when it went dark does not wake it by staying.
        self.wait_for_leaving = False
        self.near_at = None         # when the radar last saw someone near
        self.restart(dev)

    def restart(self, dev):
        """Awake on a touchscreen that was just found."""
        self.dev = dev
        self.awake = True
        self.last_input = self.clock()
        self._light(self.target())

    def _light(self, level):
        self.level = level
        set_backlight(self.path, level)
        real = read_backlight(self.path)
        if real is not None and (real > 0) != self.reported:
            self.reported = real > 0
            self.report(self.reported)

    def _ungrab(self):
        try:
            self.dev.ungrab()
        except OSError:
            pass

    def wake(self, why, swallow=False):
        """swallow: this touch wakes the screen and must not reach the dashboard."""
        self._light(self.target())
        drain(self.dev)
        while swallow and select.select([self.dev.fd], [], [], 0.3)[0]:
            drain(self.dev)         # until 300 ms after the finger lifts
        self._ungrab()
        self.awake = True
        self.wait_for_leaving = False
        self.last_input = self.clock()
        log(f"woke {why} (brightness {self.level})")

    def _someone_here(self):
        return self.near_at is not None and self.clock() - self.near_at < LEFT_AFTER_SECS

    def sleep(self, why):
        try:
            self.dev.grab()
        except OSError as e:
            log(f"grab failed: {e}")
        self._light(self.off)
        self.awake = False
        self.wait_for_leaving = self._someone_here()
        log(f"screen off {why} (touch grabbed)")

    def touched(self):
        """The touchscreen has events waiting."""
        if self.awake:
            drain(self.dev)
            self.last_input = self.clock()
        else:
            self.wake("on touch", swallow=True)

    def tick(self, near, command=None, key=False):
        """Twice a second: the Backlight switch, the touch keys, the radar, the
        light, the timeout."""
        if near:
            self.near_at = self.clock()
        if command == "off" and self.awake:
            self.sleep("from Home Assistant")
        elif command == "on":
            if self.awake:
                self.last_input = self.clock()
            else:
                self.wake("from Home Assistant")

        if key:
            if self.awake:
                self.last_input = self.clock()
            else:
                self.wake("on a touch key")

        if not self._someone_here():
            self.wait_for_leaving = False
        elif near and not self.awake and not self.wait_for_leaving:
            # Before the touch: the first touch reaches the dashboard.
            self.wake("on approach")

        if self.awake:
            # Ambient tracking: deadbanded so small lux wobble is ignored
            t = self.target()
            if abs(t - self.level) >= BRIGHTNESS_DEADBAND:
                self._light(t)
                log(f"brightness -> {t}")
            if self.clock() - self.last_input > self.timeout:
                self.sleep("after the timeout")


def wait_for_touchscreen(retry):
    dev = find_touchscreen()
    while dev is None:
        log(f"no touchscreen found — retrying in {retry}s")
        time.sleep(retry)
        dev = find_touchscreen()
    return dev


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--timeout", type=float, default=120.0,
                    help="seconds of inactivity before screen off")
    ap.add_argument("--backlight", default="/sys/class/backlight/11-0045/brightness")
    ap.add_argument("--on", type=int, default=200,
                    help="brightness when awake (fallback when no lux available)")
    ap.add_argument("--off", type=int, default=0, help="brightness when asleep")
    ap.add_argument("--config", default="/opt/ha-panel/sensor-config.py",
                    help="panel sensor config (MQTT + brightness tunables)")
    args = ap.parse_args()

    cfg = load_config(args.config)
    link = MqttLink(cfg)
    target_brightness = make_brightness_fn(cfg, link, args.on)

    dev = wait_for_touchscreen(5)
    log(f"touchscreen: {dev.name} ({dev.path}), timeout {args.timeout}s")
    screen = Screen(dev, args.backlight, target_brightness, args.off, args.timeout,
                    link.report_screen)

    while True:
        try:
            if select.select([screen.dev.fd], [], [], 0.5)[0]:
                screen.touched()
            screen.tick(near=link.someone_near(), command=link.take_command(),
                        key=link.take_key())
            if not screen.awake:
                link.apply_waiting_theme()
        except OSError as e:
            # Device vanished (e.g. driver reload) — reacquire
            log(f"device error: {e} — reacquiring")
            try:
                screen.dev.close()
            except Exception:
                pass
            screen.restart(screen.dev)  # lit meanwhile: no touch could wake it
            time.sleep(3)
            screen.restart(wait_for_touchscreen(3))
            log(f"reacquired: {screen.dev.path}")


if __name__ == "__main__":
    sys.exit(main())
