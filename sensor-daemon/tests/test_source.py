"""A polled sensor from missing, to answering, to failing, to back again."""
from source import Source


class Clock:
    def __init__(self):
        self.t = 0.0

    def __call__(self):
        return self.t


class Rig:
    """A Source whose sensor the test plugs in, reads from and breaks."""

    def __init__(self, **kwargs):
        self.clock = Clock()
        self.sensor = None      # what opening the sensor returns
        self.value = []         # what reading it returns
        self.opened = 0
        self.log = []
        self.source = Source(
            "touch", open_sensor=self.open, read=lambda s: self.value,
            publish=lambda topic, payload: self.log.append((topic, payload)),
            available=lambda name, up: self.log.append((name, up)),
            interval=1.0, clock=self.clock, **kwargs)

    def open(self):
        self.opened += 1
        return self.sensor

    def step(self):
        self.log.clear()
        wait = self.source.step()
        self.clock.t += wait
        return list(self.log)


def test_a_sensor_missing_at_start_is_found_later():
    rig = Rig()
    assert rig.step() == [("touch", False)]
    rig.sensor, rig.value = "chip", [("touch/button0", "pressed")]
    assert rig.step() == [("touch/button0", "pressed"), ("touch", True)]


def test_a_missing_sensor_is_looked_for_less_and_less_often():
    rig = Rig()
    waits = [rig.source.step() for _ in range(12)]
    assert waits[0] == 10
    assert waits == sorted(waits)
    assert waits[-1] == 600


def test_one_failed_read_changes_nothing():
    rig = Rig(grace=3)
    rig.sensor, rig.value = "chip", [("t", 1)]
    rig.step()
    rig.value = None
    assert rig.step() == []
    rig.value = [("t", 2)]
    assert rig.step() == [("t", 2)]
    assert rig.opened == 1


def test_a_sensor_that_stops_answering_becomes_unavailable_and_is_reopened():
    rig = Rig(grace=3, when_lost=[("touch/button0", "released")])
    rig.sensor, rig.value = "chip", [("touch/button0", "pressed")]
    rig.step()
    rig.value = None
    out = []
    for _ in range(4):
        out += rig.step()
    assert out == [("touch/button0", "released"), ("touch", False)]
    rig.value = []
    rig.step()
    assert rig.opened == 2
    assert rig.source.sensor == "chip"


def test_opening_publishes_the_resting_state():
    # A key that was held when the daemon last stopped is still "pressed" on the broker.
    rig = Rig(when_opened=[("touch/button0", "released")])
    rig.sensor = "chip"
    assert rig.step() == [("touch/button0", "released"), ("touch", True)]
    assert rig.step() == []


def test_a_sensor_that_raises_counts_as_failing():
    rig = Rig(grace=0)
    rig.sensor = "chip"
    rig.source.read = lambda s: 1 / 0
    assert rig.step() == [("touch", False)]
