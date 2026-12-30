"""
MQTT discovery for the panel's Home Assistant device.

One device per panel, identified by PANEL_ID. The entities the first panel
already has keep their names and unique ids, so a rebuilt panel-01 keeps its
entities, history, automations and dashboard. Everything is published with an
availability topic: the daemon's last will turns the whole device unavailable
in Home Assistant if the daemon or the Pi stops.

Retired entities (hardware no longer fitted) are removed from Home Assistant
by publishing an empty retained discovery message for them.
"""

import json

STATUS_SUFFIX = "status"          # <topic_root>/status: online / offline (retained)
ONLINE = "online"
OFFLINE = "offline"

# Entities of earlier panels whose hardware is gone: (component, object id suffix).
RETIRED = [
    ("sensor", "proximity"),       # VL53L0X — not fitted from the v5 panel on
]


def device_info(panel_id, sw_version=None):
    short = panel_id.split("-")[1] if "-" in panel_id else panel_id
    dev = {
        "identifiers": [panel_id],
        "name": f"Panel {short}",
        "model": "HA Touch Panel",
        "manufacturer": "Custom",
    }
    if sw_version:
        dev["sw_version"] = sw_version
    return dev


def _sensor(name, suffix, state, unit=None, device_class=None, state_class="measurement",
            diagnostic=False, icon=None, precision=None):
    cfg = {"name": name, "state_topic": state}
    if unit:
        cfg["unit_of_measurement"] = unit
    if device_class:
        cfg["device_class"] = device_class
    if state_class:
        cfg["state_class"] = state_class
    if diagnostic:
        cfg["entity_category"] = "diagnostic"
    if icon:
        cfg["icon"] = icon
    if precision is not None:
        cfg["suggested_display_precision"] = precision
    return ("sensor", suffix, cfg)


def _binary(name, suffix, state, device_class=None, on="on", off="off", diagnostic=False):
    cfg = {"name": name, "state_topic": state, "payload_on": on, "payload_off": off}
    if device_class:
        cfg["device_class"] = device_class
    if diagnostic:
        cfg["entity_category"] = "diagnostic"
    return ("binary_sensor", suffix, cfg)


def entities(root, features):
    """List of (component, object id suffix, config without device/ids).

    features: set of names — "environment", "light", "touch", "radar", "health".
    """
    out = [
        ("switch", "backlight", {
            "name": "Backlight",
            "command_topic": f"{root}/backlight/set",
            "state_topic": f"{root}/backlight/state",
            "payload_on": "on", "payload_off": "off",
        }),
    ]
    if "environment" in features:
        out += [
            _sensor("Temperature", "temperature", f"{root}/sensor/temperature", "°C", "temperature"),
            _sensor("Humidity", "humidity", f"{root}/sensor/humidity", "%", "humidity"),
            _sensor("Pressure", "pressure", f"{root}/sensor/pressure", "hPa", "atmospheric_pressure"),
            _sensor("VOC", "voc", f"{root}/sensor/voc", "Ω"),
        ]
    if "light" in features:
        out.append(_sensor("Light", "light", f"{root}/sensor/light", "lx", "illuminance"))
    if "touch" in features:
        for n in range(4):
            out.append(_binary(f"Button {n}", f"button{n}", f"{root}/touch/button{n}",
                               on="pressed", off="released"))
    if "radar" in features:
        out += [
            _binary("Presence", "presence", f"{root}/radar/presence", "occupancy"),
            _sensor("Presence distance", "presence_distance", f"{root}/radar/detection_distance",
                    "cm", "distance"),
            _sensor("Radar target", "radar_target", f"{root}/radar/target", state_class=None,
                    diagnostic=True, icon="mdi:radar"),
            _sensor("Radar moving distance", "radar_moving_distance",
                    f"{root}/radar/moving_distance", "cm", "distance", diagnostic=True),
            _sensor("Radar static distance", "radar_static_distance",
                    f"{root}/radar/static_distance", "cm", "distance", diagnostic=True),
            _sensor("Radar moving energy", "radar_moving_energy",
                    f"{root}/radar/moving_energy", "%", diagnostic=True, icon="mdi:signal"),
            _sensor("Radar static energy", "radar_static_energy",
                    f"{root}/radar/static_energy", "%", diagnostic=True, icon="mdi:signal"),
        ]
    if "health" in features:
        h = f"{root}/health"
        out += [
            _sensor("CPU temperature", "cpu_temperature", f"{h}/cpu_temperature", "°C",
                    "temperature", diagnostic=True),
            _sensor("Input voltage", "input_voltage", f"{h}/input_voltage", "V", "voltage",
                    diagnostic=True, precision=2),
            _sensor("Fan speed", "fan_speed", f"{h}/fan_speed", "rpm", diagnostic=True,
                    icon="mdi:fan"),
            _sensor("CPU load", "cpu_load", f"{h}/cpu_load", diagnostic=True, icon="mdi:cpu-64-bit",
                    precision=2),
            _sensor("Memory used", "memory_used", f"{h}/memory_used", "%", diagnostic=True,
                    icon="mdi:memory"),
            _sensor("Disk used", "disk_used", f"{h}/disk_used", "%", diagnostic=True,
                    icon="mdi:harddisk"),
            _sensor("Last boot", "boot_time", f"{h}/boot_time", device_class="timestamp",
                    state_class=None, diagnostic=True),
            _sensor("Wi-Fi signal", "wifi_signal", f"{h}/wifi_signal", "dBm", "signal_strength",
                    diagnostic=True),
            _sensor("Software version", "software_version", f"{h}/software_version",
                    state_class=None, diagnostic=True, icon="mdi:source-commit"),
            _sensor("USB power cycles", "usb_power_cycles", f"{h}/usb_power_cycles",
                    state_class="total_increasing", diagnostic=True, icon="mdi:usb-port"),
            _sensor("Last update", "last_update", f"{h}/last_update",
                    state_class=None, diagnostic=True, icon="mdi:update"),
            _binary("Update problem", "update_problem", f"{h}/update_problem", "problem",
                    diagnostic=True),
            _binary("Under-voltage", "under_voltage", f"{h}/under_voltage", "problem",
                    diagnostic=True),
            _binary("Under-voltage since boot", "under_voltage_since_boot",
                    f"{h}/under_voltage_since_boot", "problem", diagnostic=True),
            _binary("Throttled", "throttled", f"{h}/throttled", "problem", diagnostic=True),
            _binary("Throttled since boot", "throttled_since_boot",
                    f"{h}/throttled_since_boot", "problem", diagnostic=True),
        ]
    return out


def discovery_messages(panel_id, root, features, sw_version=None,
                       prefix="homeassistant"):
    """(topic, payload) pairs to publish retained on every MQTT (re)connect."""
    dev = device_info(panel_id, sw_version)
    msgs = []
    for component, suffix, cfg in entities(root, features):
        object_id = f"{panel_id}_{suffix}"
        payload = dict(cfg)
        payload["unique_id"] = object_id
        payload["availability_topic"] = f"{root}/{STATUS_SUFFIX}"
        payload["payload_available"] = ONLINE
        payload["payload_not_available"] = OFFLINE
        payload["device"] = dev
        msgs.append((f"{prefix}/{component}/{panel_id}/{object_id}/config", json.dumps(payload)))
    for component, suffix in RETIRED:
        object_id = f"{panel_id}_{suffix}"
        msgs.append((f"{prefix}/{component}/{panel_id}/{object_id}/config", ""))
    return msgs
