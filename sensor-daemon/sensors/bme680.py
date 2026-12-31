import bme680
import smbus2

# The BME680's address is strap-selectable (SDO): 0x77 on the panel's first
# board, 0x76 on many others. The CJMCU-680 in the v5 panel leaves SDO
# unwired, so its address is whatever the board's own resistor sets: try both.
ADDRESSES = (0x77, 0x76)


def apply_offsets(temperature, humidity, temperature_offset=0.0, humidity_offset=0.0):
    """Calibration offsets from the panel's config; humidity kept within 0..100 %."""
    t = round(temperature + temperature_offset, 1)
    h = round(min(100.0, max(0.0, humidity + humidity_offset)), 1)
    return t, h


class BME680:
    def __init__(self, bus_number=1, temperature_offset=0.0, humidity_offset=0.0,
                 addresses=ADDRESSES):
        self.temperature_offset = float(temperature_offset)
        self.humidity_offset = float(humidity_offset)
        self.sensor = None
        self._bus = None
        self.address = None
        self._available = False
        for addr in addresses:
            bus = None
            try:
                bus = smbus2.SMBus(bus_number)
                sensor = bme680.BME680(i2c_addr=addr, i2c_device=bus)
            except Exception as e:
                print(f"BME680: not at 0x{addr:02x} ({e})", flush=True)
                if bus is not None:
                    bus.close()  # looked for again and again: leave nothing open
                continue
            try:
                sensor.set_humidity_oversample(bme680.OS_2X)
                sensor.set_pressure_oversample(bme680.OS_4X)
                sensor.set_temperature_oversample(bme680.OS_8X)
                sensor.set_filter(bme680.FILTER_SIZE_3)
                sensor.set_gas_status(bme680.ENABLE_GAS_MEAS)
                sensor.set_gas_heater_temperature(320)
                sensor.set_gas_heater_duration(150)
                sensor.select_gas_heater_profile(0)
            except Exception as e:
                print(f"BME680: set-up at 0x{addr:02x} failed ({e})", flush=True)
                bus.close()
                continue
            self.sensor = sensor
            self._bus = bus
            self.address = addr
            self._available = True
            print(f"BME680: initialised at 0x{addr:02x}, offsets "
                  f"{self.temperature_offset:+.1f} °C / {self.humidity_offset:+.1f} %RH", flush=True)
            break
        if not self._available:
            print("BME680: not found", flush=True)

    @property
    def available(self):
        return self._available

    def close(self):
        if self._bus is not None:
            self._bus.close()

    def read(self):
        if not self._available:
            return None
        try:
            if self.sensor.get_sensor_data():
                d = self.sensor.data
                t, h = apply_offsets(d.temperature, d.humidity,
                                     self.temperature_offset, self.humidity_offset)
                return {
                    "temperature": t,
                    "humidity": h,
                    "pressure": round(d.pressure, 1),
                    "voc": round(d.gas_resistance, 0),
                }
            return None
        except Exception:
            return None
