class ServiceError(RuntimeError):
    """A service failure with a public-safe message."""


class ImageError(ValueError):
    """The input cannot be decoded as an image."""
