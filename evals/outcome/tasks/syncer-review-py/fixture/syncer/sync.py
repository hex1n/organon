from __future__ import annotations

import sqlite3

from .client import CatalogClient
from .store import load_checkpoint, save_checkpoint, upsert_record

PAGE_SIZE = 200


def run_sync(conn: sqlite3.Connection, client: CatalogClient) -> int:
    """Copy every record updated since the checkpoint. Returns the number of records written.

    The whole run is one transaction: either every page is stored and the checkpoint moves to the
    last record's updated_at, or nothing changes and the next run starts over.
    """
    since = load_checkpoint(conn)
    written = 0
    last = since
    with conn:
        page = 1
        while True:
            body = client.fetch(since, page, PAGE_SIZE)
            for rec in body["items"]:
                upsert_record(conn, rec)
                written += 1
                last = rec["updated_at"]
            if not body["has_more"]:
                break
            page += 1
        save_checkpoint(conn, last)
    return written
