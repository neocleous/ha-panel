"""cloth.py: what it makes of the keys, the radar's reports and a recording."""
import importlib.util
import os
import wave

spec = importlib.util.spec_from_file_location(
    "cloth", os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "bringup", "cloth.py"))
cloth = importlib.util.module_from_spec(spec)
spec.loader.exec_module(cloth)


def report(state, distance):
    body = bytes([2, 0xAA, state, 0, 0, 0, 0, 0, 0]) + distance.to_bytes(2, "little") + b"\x55\x00"
    return cloth.HEAD + len(body).to_bytes(2, "little") + body + cloth.TAIL


def test_radar_reports():
    data = b"\x01\x02" + report(2, 103) + report(0, 0) + report(3, 98)[:-3]
    assert cloth.frames(data) == [(True, 103), (False, 0)]


def test_taps():
    now = [0.0]
    pressed = [(1.0, 1.08, 8), (1.5, 1.6, 8), (2.0, 2.1, 4)]   # from, to, status
    seen = cloth.count_taps(lambda: sum(s for a, b, s in pressed if a <= now[0] < b),
                            clock=lambda: now[0], sleep=lambda s: now.__setitem__(0, now[0] + s))
    assert seen == {3: 2, 2: 1}
    assert 5.0 < now[0] < 5.3
    assert cloth.count_taps(lambda: None, clock=lambda: now[0],
                            sleep=lambda s: now.__setitem__(0, now[0] + s)) == {}


def test_cards_and_level(tmp_path):
    listing = "**** List ****\ncard 0: vc4hdmi0 [vc4-hdmi-0], device 0: x\ncard 3: Lite [ReSpeaker Lite], device 0: USB Audio\n"
    assert cloth.card(listing, "ReSpeaker") == "plughw:3,0"
    assert cloth.card(listing, "DigiAMP") is None
    p = str(tmp_path / "a.wav")
    for level, want in ((16384, -6.0), (0, None)):
        with wave.open(p, "wb") as w:
            w.setnchannels(1), w.setsampwidth(2), w.setframerate(16000)
            w.writeframes(level.to_bytes(2, "little") * 100)
        assert cloth.peak_db(p) == want


def test_plays_only_at_the_safe_level(monkeypatch):
    import types
    asked = []

    def amixer(answer):
        def run(*cmd):
            asked.append(cmd)
            return types.SimpleNamespace(stdout=answer)
        return run

    monkeypatch.setattr(cloth, "run", amixer("Front Left: Playback 199 [96%] [-4.00dB] [on]"))
    assert cloth.quiet_enough("plughw:3,0"[7:-2])
    assert asked[0][:3] == ("amixer", "-c", "3")
    monkeypatch.setattr(cloth, "run", amixer("Front Left: Playback 207 [100%] [0.00dB] [on]"))
    assert not cloth.quiet_enough("3")
    monkeypatch.setattr(cloth, "run", amixer(""))
    assert not cloth.quiet_enough("3")
