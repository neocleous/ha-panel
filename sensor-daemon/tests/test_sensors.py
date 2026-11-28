from sensors.at42qt1070 import AT42QT1070, DEFAULT_KEY_MAP, validate_key_map
from sensors.bme680 import apply_offsets


class FakeBus:
    def __init__(self, status=0):
        self.status = status

    def read_byte_data(self, addr, reg):
        assert addr == 0x1B
        return self.status


def test_key_map_validation():
    assert validate_key_map((3, 2, 1, 0)) == (3, 2, 1, 0)
    assert validate_key_map((0, 0, 1, 2)) == DEFAULT_KEY_MAP
    assert validate_key_map(None) == DEFAULT_KEY_MAP
    assert validate_key_map(["3", "2", "1", "0"]) == (3, 2, 1, 0)


def test_key_map_routes_keys_to_buttons():
    bus = FakeBus()
    keys = AT42QT1070(bus, key_map=(3, 2, 1, 0))
    bus.status = 0b0001  # KEY0 touched
    assert keys.read() == [{"key": 0, "button": 3, "state": "pressed"}]
    bus.status = 0b0000
    assert keys.read() == [{"key": 0, "button": 3, "state": "released"}]
    bus.status = 0b1000  # KEY3 touched
    assert keys.read() == [{"key": 3, "button": 0, "state": "pressed"}]


def test_bme680_offsets():
    assert apply_offsets(23.04, 43.5, -0.7, 0.0) == (22.3, 43.5)
    assert apply_offsets(20.0, 99.0, 0.0, 3.0) == (20.0, 100.0)
    assert apply_offsets(20.0, 1.0, 0.0, -3.0) == (20.0, 0.0)
