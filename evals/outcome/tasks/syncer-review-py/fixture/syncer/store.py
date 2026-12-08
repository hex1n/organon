from __future__ import annotations

import sqlite3

SCHEMA = """
CREATE TABLE IF NOT EXISTS records (
    id TEXT PRIMARY KEY,
    updated_at TEXT NOT NULL,
    title TEXT NOT NULL,
    price_cents INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS record_tags (
    record_id TEXT NOT NULL,
    tag TEXT NOT NULL,
    PRIMARY KEY (record_id, tag)
);
CREATE TABLE IF NOT EXISTS checkpoint (
    name TEXT PRIMARY KEY,
    value TEXT NOT NULL
);
"""


def connect(path: str) -> sqlite3.Connection:
    conn = sqlite3.connect(path)
    conn.executescript(SCHEMA)
    return conn


def upsert_record(conn: sqlite3.Connection, rec: dict) -> None:
    conn.execute(
        "INSERT INTO records (id, updated_at, title, price_cents) VALUES (?, ?, ?, ?) "
        "ON CONFLICT(id) DO UPDATE SET updated_at = excluded.updated_at, title = excluded.title, "
        "price_cents = excluded.price_cents",
        (rec["id"], rec["updated_at"], rec["title"], int(rec["price_cents"])),
    )
    conn.execute("DELETE FROM record_tags WHERE record_id = ?", (rec["id"],))
    conn.executemany(
        "INSERT INTO record_tags (record_id, tag) VALUES (?, ?)",
        [(rec["id"], t) for t in rec["tags"]],
    )


def load_checkpoint(conn: sqlite3.Connection) -> str:
    row = conn.execute("SELECT value FROM checkpoint WHERE name = 'catalog'").fetchone()
    return row[0] if row else "1970-01-01T00:00:00Z"


def save_checkpoint(conn: sqlite3.Connection, value: str) -> None:
    conn.execute(
        "INSERT INTO checkpoint (name, value) VALUES ('catalog', ?) "
        "ON CONFLICT(name) DO UPDATE SET value = excluded.value",
        (value,),
    )
