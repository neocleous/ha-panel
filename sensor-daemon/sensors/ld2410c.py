"""
Hi-Link LD2410C presence radar on the Pi's UART0 (/dev/ttyAMA0, 256000 8N1).

The radar sends a report about every 100 ms. This module reads them with the
pinned aio-ld2410 library (asyncio) in a thread of its own, so the sensor
daemon keeps its thread-per-sensor shape, and hands each report to a
RadarState, which decides what is worth publishing:

  presence          on/off, published the moment it changes
  target            none / moving / static / moving_static, on change
  distances, energy published at most every MIN_INTERVAL seconds, and only
                    when they moved by at least the deadband

so Home Assistant sees presence at once without ten messages a second.

The serial port is reopened with a growing back-off if it fails or goes
silent. A radar that reports nothing says nothing about the room, so that is
published as nobody there (presence off, distances 0) and the radar's entities
become unavailable until it reports again. The radar is never configured from
here (its settings stay as the factory or a calibration left them), except
that its firmware version is read once per connection and logged.
"""

import asyncio
import threading
import time

TARGET_NAMES = {0: "none", 1: "moving", 2: "static", 3: "moving_static"}

NUMBERS = ("radar/detection_distance", "radar/moving_distance", "radar/static_distance",
           "radar/moving_energy", "radar/static_energy")

DEFAULT_DEVICE = "/dev/ttyAMA0"
DEFAULT_BAUD = 256000


class RadarState:
    """Pure decision logic: report in, list of (topic suffix, payload) out."""

    def __init__(self, min_interval=1.0, distance_deadband_cm=10, energy_deadband=5,
                 clock=time.monotonic):
        self.min_interval = min_interval
        self.distance_deadband = distance_deadband_cm
        self.energy_deadband = energy_deadband
        self.clock = clock
        self.presence = None
        self.target = None
        self._last_numbers = {}
        self._last_numbers_at = None

    def update(self, target_status, moving_distance, moving_energy,
               static_distance, static_energy, detection_distance):
        """Feed one report; returns the messages to publish now."""
        out = []
        status = int(target_status)
        if status not in TARGET_NAMES:
            # Calibration-run states (4..6) are not presence information.
            return out
        target = TARGET_NAMES[status]
        presence = status != 0

        if presence != self.presence:
            self.presence = presence
            out.append(("radar/presence", "on" if presence else "off"))
        if target != self.target:
            self.target = target
            out.append(("radar/target", target))

        numbers = {
            "radar/detection_distance": detection_distance if presence else 0,
            "radar/moving_distance": moving_distance if status in (1, 3) else 0,
            "radar/static_distance": static_distance if status in (2, 3) else 0,
            "radar/moving_energy": moving_energy if status in (1, 3) else 0,
            "radar/static_energy": static_energy if status in (2, 3) else 0,
        }
        now = self.clock()
        due = self._last_numbers_at is None or (now - self._last_numbers_at) >= self.min_interval
        if due:
            sent = False
            for key, value in numbers.items():
                band = self.energy_deadband if key.endswith("energy") else self.distance_deadband
                last = self._last_numbers.get(key)
                # Always send a return to 0 (target gone), else respect the deadband.
                if last is None or abs(value - last) >= band or (value == 0 and last != 0):
                    self._last_numbers[key] = value
                    out.append((key, value))
                    sent = True
            if sent:
                self._last_numbers_at = now
        return out

    def lost(self):
        """The radar stopped reporting: the messages that clear what it last said."""
        cleared = {key: 0 for key in NUMBERS}
        if self.presence is False and self.target == "none" and self._last_numbers == cleared:
            return []
        self.presence = False
        self.target = "none"
        self._last_numbers = dict(cleared)
        self._last_numbers_at = None  # the first report after this goes out at once
        return [("radar/presence", "off"), ("radar/target", "none"), *cleared.items()]


class LD2410C:
    """Runs the radar reader in a daemon thread; calls publish(suffix, payload)."""

    def __init__(self, publish, device=DEFAULT_DEVICE, baud_rate=DEFAULT_BAUD,
                 state=None, log=print, silence_timeout=5.0, available=lambda up: None):
        self.publish = publish
        self.device = device
        self.baud_rate = baud_rate
        self.state = state or RadarState()
        self.log = log
        self.silence_timeout = silence_timeout
        self.available = available
        self._up = None
        self.firmware = None
        self._thread = None
        self._stop = threading.Event()

    def start(self):
        self._thread = threading.Thread(target=self._run, name="ld2410c", daemon=True)
        self._thread.start()
        return self

    def stop(self):
        self._stop.set()

    def _set_up(self, up):
        if up != self._up:
            self._up = up
            self.available(up)

    def _lost(self):
        for suffix, payload in self.state.lost():
            self.publish(suffix, payload)
        self._set_up(False)

    def _run(self):
        asyncio.run(self._loop())

    async def _loop(self):
        from aio_ld2410 import LD2410  # imported here: the daemon still runs without it

        backoff = 1.0
        while not self._stop.is_set():
            try:
                async with LD2410(self.device, baud_rate=self.baud_rate) as radar:
                    try:
                        async with radar.configure():
                            self.firmware = str(await radar.get_firmware_version())
                        self.log(f"LD2410C: port {self.device} open, firmware {self.firmware}")
                    except Exception as e:  # version read is informative only
                        self.log(f"LD2410C: port {self.device} open, firmware not read ({e})")
                    while not self._stop.is_set():
                        report = await asyncio.wait_for(radar.get_next_report(),
                                                        timeout=self.silence_timeout)
                        if not self._up:
                            self.log(f"LD2410C: reporting, firmware {self.firmware or 'not read'}")
                            backoff = 1.0
                        b = report.basic
                        for suffix, payload in self.state.update(
                                b.target_status, b.moving_distance, b.moving_energy,
                                b.static_distance, b.static_energy, b.detection_distance):
                            self.publish(suffix, payload)
                        self._set_up(True)
            except asyncio.TimeoutError:
                self._lost()
                self.log(f"LD2410C: no report for {self.silence_timeout}s — reopening")
            except Exception as e:
                self._lost()
                self.log(f"LD2410C: {type(e).__name__}: {e} — retrying in {backoff:.0f}s")
            if self._stop.is_set():
                break
            await asyncio.sleep(backoff)
            backoff = min(backoff * 2, 60.0)
