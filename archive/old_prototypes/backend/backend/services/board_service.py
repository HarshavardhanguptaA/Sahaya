"""TOOL 3: Arduino UNO Q. Python (Linux side) talks to the STM32 sketch
through the Bridge. Off the board, a stub is used so you can develop in VS Code.

Self-test:  python -m backend.services.board_service
"""
try:
    from arduino.app_utils import Bridge
    ON_BOARD = True
except ImportError:
    ON_BOARD = False

    class Bridge:  # development stub
        @staticmethod
        def call(name, *args):
            print(f"[stub] Bridge.call({name}, {args})")

        @staticmethod
        def provide(name, fn):
            print(f"[stub] Bridge.provide({name})")

_state = {"led": False, "sensor": None}

def _on_sensor(value):
    """Called by the sketch: Bridge.notify("sensor", value)."""
    _state["sensor"] = value

# Register so the sketch can push sensor readings to Python.
Bridge.provide("sensor", _on_sensor)

def set_led(on: bool) -> bool:
    """Runs set_led() inside the Arduino sketch."""
    Bridge.call("set_led", on)
    _state["led"] = on
    return on

def get_state() -> dict:
    return dict(_state)

if __name__ == "__main__":
    set_led(True)
    print(get_state())
