from __future__ import annotations

from typing import Protocol


class TransientError(Exception):
    """The provider answered 503 or the connection dropped; safe to retry."""


class CatalogClient(Protocol):
    def fetch(self, updated_after: str, page: int, page_size: int) -> dict:
        ...
