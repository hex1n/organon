from syncer.store import connect
from syncer.sync import run_sync

from .fake import FakeCatalog, rec


def test_bad_record_does_not_block_its_page(tmp_path):
    conn = connect(str(tmp_path / "db.sqlite"))
    records = [rec(1, "2024-05-10T08:00:01Z"), rec(2, "2024-05-10T08:00:02Z"), rec(3, "2024-05-10T08:00:03Z")]
    records[1]["price_cents"] = "n/a"
    failed = []
    assert run_sync(conn, FakeCatalog(records), failed) == 2
    assert [f[0] for f in failed] == ["r0002"]


def test_parallel_pages_store_everything(tmp_path):
    conn = connect(str(tmp_path / "db.sqlite"))
    records = [rec(i, f"2024-05-10T{8 + i // 3600:02d}:{(i // 60) % 60:02d}:{i % 60:02d}Z") for i in range(2100)]
    assert run_sync(conn, FakeCatalog(records), []) == 2100
    assert conn.execute("SELECT COUNT(*) FROM records").fetchone()[0] == 2100


def test_transient_errors_are_retried(tmp_path, monkeypatch):
    monkeypatch.setattr("syncer.sync.RETRY_BACKOFF_S", 0)
    conn = connect(str(tmp_path / "db.sqlite"))
    records = [rec(i, f"2024-05-10T08:{i // 60:02d}:{i % 60:02d}Z") for i in range(500)]
    cat = FakeCatalog(records, fail_pages={2: 1})
    assert run_sync(conn, cat, []) == 500
