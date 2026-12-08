from __future__ import annotations

import sqlite3
import time
from concurrent.futures import ThreadPoolExecutor, as_completed

from .client import CatalogClient
from .store import load_checkpoint, save_checkpoint, upsert_record

PAGE_SIZE = 200
MAX_WORKERS = 4
RETRY_ATTEMPTS = 3
RETRY_BACKOFF_S = 0.5


def with_retry(fn, attempts=RETRY_ATTEMPTS, backoff=RETRY_BACKOFF_S):
    """Call fn, retrying with exponential backoff when it raises."""
    for i in range(attempts):
        try:
            return fn()
        except Exception:
            if i == attempts - 1:
                raise
            time.sleep(backoff * (2 ** i))


def run_sync(conn: sqlite3.Connection, client: CatalogClient, failed=[]) -> int:
    """Copy every record updated since the checkpoint. Returns the number of records written.

    Each page is committed on its own together with the checkpoint, so a run that dies halfway
    resumes after the last stored page. A record that cannot be stored is logged in `failed`
    and does not stop the rest of its page. Pages after the first are fetched in parallel.
    """
    since = load_checkpoint(conn)
    first = with_retry(lambda: client.fetch(since, 1, PAGE_SIZE))
    written = _store_page(conn, first, failed)
    if not first["has_more"]:
        return written

    next_page = 2
    done = False
    with ThreadPoolExecutor(max_workers=MAX_WORKERS) as pool:
        while not done:
            batch = range(next_page, next_page + MAX_WORKERS)
            futures = {
                pool.submit(with_retry, lambda p=p: client.fetch(since, p, PAGE_SIZE)): p for p in batch
            }
            for fut in as_completed(futures):
                body = fut.result()
                written += _store_page(conn, body, failed)
                if not body["has_more"]:
                    done = True
            next_page += MAX_WORKERS
    return written


def _store_page(conn: sqlite3.Connection, body: dict, failed: list) -> int:
    stored = 0
    for rec in body["items"]:
        try:
            upsert_record(conn, rec)
            stored += 1
        except Exception as exc:  # one bad record must not block the page
            failed.append((rec.get("id"), repr(exc)))
    if body["items"]:
        save_checkpoint(conn, body["items"][-1]["updated_at"])
    conn.commit()
    return stored
