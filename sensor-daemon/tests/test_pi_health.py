from datetime import datetime, timezone

from sensors import pi_health as ph


def test_cpu_temperature():
    assert ph.parse_cpu_temperature("52350\n") == 52.4
    assert ph.parse_cpu_temperature(None) is None
    assert ph.parse_cpu_temperature("x") is None


def test_throttled_bits():
    flags = ph.parse_throttled("throttled=0x50005\n")
    assert flags["under_voltage"] is True
    assert flags["throttled"] is True
    assert flags["freq_capped"] is False
    assert flags["under_voltage_since_boot"] is True
    assert flags["throttled_since_boot"] is True
    assert flags["soft_temp_limit_since_boot"] is False
    assert ph.parse_throttled("throttled=0x0")["under_voltage"] is False
    assert ph.parse_throttled("garbage") is None
    assert ph.parse_throttled(None) is None


def test_ext5v():
    assert ph.parse_ext5v("  EXT5V_V volt(24)=5.15624000V\n") == 5.156
    assert ph.parse_ext5v("") is None


def test_memory_used():
    text = "MemTotal:        4000000 kB\nMemFree:  100 kB\nMemAvailable:    3000000 kB\n"
    assert ph.parse_memory_used(text) == 25.0
    assert ph.parse_memory_used("MemTotal: 10 kB\n") is None


def test_boot_time_is_stable_to_the_minute():
    now = datetime(2026, 11, 28, 22, 30, 42, tzinfo=timezone.utc).timestamp()
    assert ph.parse_boot_time("3600.55 1234.00\n", now=now) == "2026-11-28T21:30:00+00:00"
    assert ph.parse_boot_time(None) is None


def test_wifi_signal():
    text = (
        "Inter-| sta-|   Quality        |   Discarded packets               | Missed | WE\n"
        " face | tus | link level noise |  nwid  crypt   frag  retry   misc | beacon | 22\n"
        " wlan0: 0000   58.  -52.  -256        0      0      0      0      0        0\n"
    )
    assert ph.parse_wifi_signal(text) == -52
    assert ph.parse_wifi_signal(text, "wlan1") is None


def test_read_never_raises_off_pi():
    data = ph.PiHealth().read()
    for name in ph.THROTTLE_BITS:
        assert name in data
    assert "cpu_temperature" in data


def test_count():
    assert ph.parse_count(None) == 0
    assert ph.parse_count("3\n") == 3
    assert ph.parse_count("x") is None


def test_update_result():
    assert ph.parse_update("OK (1a2b3c4, panel)\n") == ("OK (1a2b3c4, panel)", False)
    assert ph.parse_update("Rolled back to 1a2b3c4: voice active\n")[1] is True
    assert ph.parse_update(None) == (None, None)


def test_voice_problem():
    assert ph.parse_problem(None) is None  # no watchdog on this panel
    assert ph.parse_problem("\n") is False
    assert ph.parse_problem("ReSpeaker missing for 45s\n") is True
