"""
HA Panel sensor daemon: polls the panel's sensors and publishes them to Home
Assistant over MQTT, with discovery.

One thread per source:
  touch        AT42QT1070 keys (I²C 0x1B), polled every POLL_INTERVAL_TOUCH
  environment  BME680 (I²C 0x77 or 0x76), every POLL_INTERVAL_ENV, offsets applied
  light        VEML6030 (I²C 0x48), every POLL_INTERVAL_LIGHT
  radar        LD2410C on RADAR_DEVICE (UART0), reports as they arrive
  health       the Pi's own health (D413), every POLL_INTERVAL_HEALTH

Settings come from config.py (a symlink to /opt/ha-panel/sensor-config.py,
outside the repo). Every setting added for the v5 panel is optional, with the
default shown in config.example.py.

A sensor that is missing or stops answering is looked for again until it is
back (source.py); its entities are unavailable in Home Assistant meanwhile.

Availability: the daemon's MQTT last will sets <root>/status to "offline",
and it publishes "online" on every connect, so Home Assistant marks the
panel's entities unavailable when the daemon or the Pi stops. Each sensor has
its own <root>/status/<source> under that.

Every message is remembered and sent again on every connect: a key released
or a person leaving while the broker was away would otherwise stay "pressed"
or "on" in Home Assistant.

The Restart and Shut down buttons in Home Assistant arrive on
<root>/system/set. They do nothing while a nightly update is running.

The backlight is not touched here: system/screen-sleep.py owns the screen and
answers the Backlight switch.
"""

import os
import subprocess
import sys
import threading
import time

import paho.mqtt.client as mqtt
import smbus2

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import config as cfg  # noqa: E402  (the panel's own config, symlinked)
import discovery  # noqa: E402
from sensors.at42qt1070 import AT42QT1070  # noqa: E402
from sensors.bme680 import BME680  # noqa: E402
from sensors.pi_health import PiHealth  # noqa: E402
from sensors.veml6030 import VEML6030  # noqa: E402
from source import Source  # noqa: E402

PANEL_ID = cfg.PANEL_ID
ROOT = getattr(cfg, "MQTT_TOPIC_ROOT", f"home/{PANEL_ID}")
STATUS_TOPIC = f"{ROOT}/{discovery.STATUS_SUFFIX}"

POLL_INTERVAL_TOUCH = getattr(cfg, "POLL_INTERVAL_TOUCH", 0.025)
POLL_INTERVAL_LIGHT = getattr(cfg, "POLL_INTERVAL_LIGHT", 10)
POLL_INTERVAL_ENV = getattr(cfg, "POLL_INTERVAL_ENV", 30)
POLL_INTERVAL_HEALTH = getattr(cfg, "POLL_INTERVAL_HEALTH", 60)

FEATURES = set(getattr(cfg, "FEATURES", ("environment", "light", "touch", "radar", "health")))


# The Restart and Shut down buttons; the daemon runs as root.
SYSTEM_TOPIC = f"{ROOT}/{discovery.SYSTEM_SUFFIX}"
SYSTEM_COMMANDS = {
    discovery.RESTART: ["systemctl", "reboot"],
    discovery.SHUT_DOWN: ["systemctl", "poweroff"],
}
UPDATE_MARKER = "/run/ha-panel-updating"    # exists while update.sh works
UPDATE_MAX_AGE = 2 * 3600                   # older than this, the update hangs


def log(msg):
    print(msg, flush=True)


def make_client():
    try:
        client = mqtt.Client(client_id=PANEL_ID,
                             callback_api_version=mqtt.CallbackAPIVersion.VERSION1)
    except (AttributeError, TypeError):
        client = mqtt.Client(client_id=PANEL_ID)  # paho 1.x
    client.username_pw_set(cfg.MQTT_USERNAME, cfg.MQTT_PASSWORD)
    client.will_set(STATUS_TOPIC, discovery.OFFLINE, qos=1, retain=True)
    client.reconnect_delay_set(min_delay=1, max_delay=60)
    return client


mqtt_client = make_client()
health = PiHealth()

# The last payload of every topic under the root, sent again on every connect.
_states = {f"{discovery.STATUS_SUFFIX}/{source}": discovery.OFFLINE
           for source in discovery.SOURCES if source in FEATURES}
_states_lock = threading.RLock()


def publish(topic, payload):
    """Publish retained under the panel's topic root, and remember it."""
    with _states_lock:
        _states[topic] = payload
        mqtt_client.publish(f"{ROOT}/{topic}", payload, retain=True)


def set_available(source, up):
    log(f"{source}: {'answering' if up else 'not answering'}")
    publish(f"{discovery.STATUS_SUFFIX}/{source}", discovery.ONLINE if up else discovery.OFFLINE)


def on_connect(client, userdata, flags, rc):
    if rc != 0:
        log(f"MQTT connection failed: {rc}")
        return
    for topic, payload in discovery.discovery_messages(
            PANEL_ID, ROOT, FEATURES, sw_version=health.software_version()):
        client.publish(topic, payload, retain=True)
    with _states_lock:
        for topic, payload in _states.items():
            client.publish(f"{ROOT}/{topic}", payload, retain=True)
        client.publish(STATUS_TOPIC, discovery.ONLINE, qos=1, retain=True)
    client.subscribe(SYSTEM_TOPIC)
    log("MQTT connected: discovery, states and online status published")


def execute(argv):
    subprocess.Popen(argv)


def updating():
    try:
        return time.time() - os.path.getmtime(UPDATE_MARKER) < UPDATE_MAX_AGE
    except OSError:
        return False


def on_message(client, userdata, msg):
    command = msg.payload.decode(errors="replace").strip()
    # A retained command would restart the panel again at every start.
    if msg.topic != SYSTEM_TOPIC or msg.retain or command not in SYSTEM_COMMANDS:
        return
    if updating():
        log(f"{command}: refused, an update is running")
        return
    log(f"{command}: asked for in Home Assistant")
    execute(SYSTEM_COMMANDS[command])


def open_touch(bus):
    touch = AT42QT1070(bus, key_map=getattr(cfg, "TOUCH_KEY_MAP", (0, 1, 2, 3)))
    if not touch.available:
        return None
    log(f"AT42QT1070: key map {touch.key_map}")
    return touch


def read_touch(sensor):
    events = sensor.read()
    if events is None:
        return None
    return [(f"touch/button{e['button']}", e["state"]) for e in events]


def open_environment():
    env = BME680(bus_number=getattr(cfg, "I2C_BUS", 1),
                 temperature_offset=getattr(cfg, "TEMPERATURE_OFFSET", 0.0),
                 humidity_offset=getattr(cfg, "HUMIDITY_OFFSET", 0.0))
    return env if env.available else None


def read_environment(sensor):
    data = sensor.read()
    if not data:
        return None
    return [(f"sensor/{key}", data[key]) for key in ("temperature", "humidity", "pressure", "voc")]


def open_light():
    light = VEML6030()
    return light if light.sensor is not None else None


def read_light(sensor):
    lux = sensor.read()
    return None if lux is None else [("sensor/light", lux)]


def health_payload(value):
    if isinstance(value, bool):
        return "on" if value else "off"
    return value


def health_loop(source):
    while True:
        try:
            for key, value in source.read().items():
                if value is not None:
                    publish(f"health/{key}", health_payload(value))
        except Exception as e:  # never let a health read stop the daemon
            log(f"health: {type(e).__name__}: {e}")
        time.sleep(POLL_INTERVAL_HEALTH)


def start(target, *args):
    t = threading.Thread(target=target, args=args, daemon=True)
    t.start()
    return t


def main():
    mqtt_client.on_connect = on_connect
    mqtt_client.on_message = on_message
    # connect_async + loop_start: start-up never blocks on the broker and the
    # client reconnects in the background (discovery is re-sent on connect).
    mqtt_client.connect_async(cfg.MQTT_BROKER, getattr(cfg, "MQTT_PORT", 1883), 60)
    mqtt_client.loop_start()

    bus = smbus2.SMBus(getattr(cfg, "I2C_BUS", 1))

    def poll(name, open_sensor, read, interval, **kwargs):
        start(Source(name, open_sensor, read, publish, set_available, interval, **kwargs).run)

    if "touch" in FEATURES:
        released = [(f"touch/button{n}", "released") for n in range(4)]
        poll("touch", lambda: open_touch(bus), read_touch, POLL_INTERVAL_TOUCH, grace=2.0,
             when_opened=released, when_lost=released)
    if "environment" in FEATURES:
        poll("environment", open_environment, read_environment, POLL_INTERVAL_ENV)
    if "light" in FEATURES:
        poll("light", open_light, read_light, POLL_INTERVAL_LIGHT)

    if "radar" in FEATURES:
        try:
            from sensors.ld2410c import LD2410C
            LD2410C(publish,
                    device=getattr(cfg, "RADAR_DEVICE", "/dev/ttyAMA0"),
                    baud_rate=getattr(cfg, "RADAR_BAUD", 256000),
                    log=log,
                    available=lambda up: set_available("radar", up)).start()
        except ImportError as e:
            log(f"LD2410C: library missing ({e}) — radar disabled")

    if "health" in FEATURES:
        start(health_loop, health)

    try:
        while True:
            time.sleep(1)
    except KeyboardInterrupt:
        mqtt_client.publish(STATUS_TOPIC, discovery.OFFLINE, qos=1, retain=True)
        mqtt_client.loop_stop()
        bus.close()


if __name__ == "__main__":
    main()
