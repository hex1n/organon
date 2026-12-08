from syncer.store import connect, load_checkpoint
from syncer.sync import run_sync

from .fake import FakeCatalog, rec


def test_copies_all_pages_and_moves_checkpoint(tmp_path):
    conn = connect(str(tmp_path / "db.sqlite"))
    records = [rec(i, f"2024-05-10T08:00:{i % 60:02d}Z") for i in range(350)]
    n = run_sync(conn, FakeCatalog(records))
    assert n == 350
    assert conn.execute("SELECT COUNT(*) FROM records").fetchone()[0] == 350
    assert load_checkpoint(conn) == "2024-05-10T08:00:59Z"


def test_second_run_only_fetches_newer(tmp_path):
    conn = connect(str(tmp_path / "db.sqlite"))
    run_sync(conn, FakeCatalog([rec(1, "2024-05-10T08:00:00Z")]))
    cat = FakeCatalog([rec(1, "2024-05-10T08:00:00Z"), rec(2, "2024-05-10T09:00:00Z")])
    assert run_sync(conn, cat) == 1
    assert cat.calls[0][0] == "2024-05-10T08:00:00Z"
