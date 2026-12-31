"""
One polled sensor, from missing to answering to failing and back.

A Source looks for its sensor until it finds it, reads it on an interval,
and says on its own availability topic whether it answers. When it stops
answering for longer than the grace time, its entities become unavailable in
Home Assistant instead of showing the last value for ever, and the sensor is
looked for again. Nothing needs a restart of the daemon.
"""

import time

SEARCH_FIRST = 10      # seconds until a missing sensor is looked for again,
SEARCH_MAX = 600       # doubling up to this


class Source:
    def __init__(self, name, open_sensor, read, publish, available, interval,
                 grace=None, when_opened=(), when_lost=(), clock=time.monotonic):
        """
        open_sensor()          the sensor, or None if it does not answer
        read(sensor)           [(topic, payload), ...], or None if the read failed
        publish(topic, payload), available(name, up)
        when_opened, when_lost messages that put the entities at rest
        """
        self.name = name
        self.open_sensor = open_sensor
        self.read = read
        self.publish = publish
        self.available = available
        self.interval = interval
        self.grace = 3 * interval if grace is None else grace
        self.when_opened = when_opened
        self.when_lost = when_lost
        self.clock = clock
        self.sensor = None
        self._up = None
        self._search_wait = SEARCH_FIRST
        self._answered_at = None

    def _set_up(self, up):
        if up != self._up:
            self._up = up
            self.available(self.name, up)

    def step(self):
        """One attempt; returns the seconds to wait before the next."""
        if self.sensor is None:
            self.sensor = self.open_sensor()
            if self.sensor is None:
                self._set_up(False)
                wait = self._search_wait
                self._search_wait = min(wait * 2, SEARCH_MAX)
                return wait
            self._answered_at = self.clock()
            for message in self.when_opened:
                self.publish(*message)

        try:
            messages = self.read(self.sensor)
        except Exception:
            messages = None
        if messages is not None:
            self._answered_at = self.clock()
            self._search_wait = SEARCH_FIRST
            for message in messages:
                self.publish(*message)
            self._set_up(True)
        elif self.clock() - self._answered_at >= self.grace:
            for message in self.when_lost:
                self.publish(*message)
            self._set_up(False)
            self.sensor = None
        return self.interval

    def run(self):
        while True:
            time.sleep(self.step())
