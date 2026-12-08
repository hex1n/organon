from __future__ import annotations

from syncer.client import TransientError


class FakeCatalog:
    """In-memory provider following docs/upstream-api.md."""

    def __init__(self, records, fail_pages=None):
        self.records = sorted(records, key=lambda r: (r["updated_at"], r["id"]))
        self.fail_pages = dict(fail_pages or {})
        self.calls = []

    def fetch(self, updated_after, page, page_size):
        self.calls.append((updated_after, page))
        if self.fail_pages.get(page, 0) > 0:
            self.fail_pages[page] -= 1
            raise TransientError(f"503 on page {page}")
        matching = [r for r in self.records if r["updated_at"] > updated_after]
        start = (page - 1) * page_size
        items = matching[start:start + page_size]
        return {"items": items, "page": page, "has_more": start + page_size < len(matching)}


def rec(i, ts, price=100, tags=("a",)):
    return {"id": f"r{i:04d}", "updated_at": ts, "title": f"item {i}", "price_cents": price, "tags": list(tags)}
