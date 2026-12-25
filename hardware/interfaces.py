from typing import Protocol


class Camera(Protocol):
    stream_url: str

    def capture(self) -> bytes: ...


class Display(Protocol):
    def write_text(self, text: str) -> None: ...

    def disconnect(self) -> None: ...
