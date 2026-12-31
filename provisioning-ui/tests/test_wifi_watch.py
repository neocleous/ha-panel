from wifi_watch import Watch


def run(states, step=60, delay=180):
    """The actions of a watch that sees one state per minute."""
    now = [0]
    watch = Watch(delay=delay, clock=lambda: now[0])
    actions = []
    for state in states:
        actions.append(watch.step(state))
        now[0] += step
    return actions


def test_the_network_list_opens_after_three_minutes_without_a_network():
    assert run([True, False, False, False, False, False]) == [
        None, None, None, None, "open", None]


def test_a_router_restart_does_not_open_it():
    assert set(run([False, False, True, False, False, True])) == {None}


def test_the_dashboard_returns_as_soon_as_the_panel_is_connected():
    assert run([False] * 4 + [True, True])[3:] == ["open", "close", None]


def test_an_unknown_state_changes_nothing():
    assert set(run([None] * 10)) == {None}
    assert run([False] * 4 + [None, None])[3:] == ["open", None, None]
