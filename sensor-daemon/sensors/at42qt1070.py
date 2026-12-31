import smbus2

AT42QT1070_ADDR = 0x1B
REG_DETECTION_STATUS = 0x02
REG_KEY_STATUS = 0x03

# key_map[k] = the button number published for the chip's KEYk.
# Identity means KEY0 -> button 0. The panel's config sets TOUCH_KEY_MAP so
# that each key position keeps its Home Assistant action across board
# revisions (rev C runs KEY3..KEY0 left to right seen from the front; rev E
# runs KEY0..KEY3). Check it at bring-up by touching each key.
DEFAULT_KEY_MAP = (0, 1, 2, 3)


def validate_key_map(key_map):
    """A permutation of 0..3, or DEFAULT_KEY_MAP if it is anything else."""
    try:
        km = tuple(int(k) for k in key_map)
    except (TypeError, ValueError):
        return DEFAULT_KEY_MAP
    if sorted(km) != [0, 1, 2, 3]:
        return DEFAULT_KEY_MAP
    return km


class AT42QT1070:
    def __init__(self, bus, key_map=DEFAULT_KEY_MAP):
        self.bus = bus
        self.key_map = validate_key_map(key_map)
        self._last_state = [False] * 4
        try:
            self.bus.read_byte_data(AT42QT1070_ADDR, REG_DETECTION_STATUS)
            self._available = True
        except Exception:
            self._available = False

    @property
    def available(self):
        return self._available

    def read(self):
        if not self._available:
            return None
        try:
            key_status = self.bus.read_byte_data(AT42QT1070_ADDR, REG_KEY_STATUS)
        except Exception:
            return None  # not the same as "nothing changed"
        events = []
        for key in range(4):
            pressed = bool(key_status & (1 << key))
            if pressed != self._last_state[key]:
                self._last_state[key] = pressed
                events.append({
                    "key": key,
                    "button": self.key_map[key],
                    "state": "pressed" if pressed else "released",
                })
        return events
