"""Independent inputs beyond the frozen first round. Run controls.py with Python -B."""

from check import evaluate
from copy import deepcopy


def transfer(integrate):
    rows = [(8, 42), (9, 10001), (10, 1)]
    calls = [
        ("Inspect", {"resource": "00093"}, {"phase": "CLEAR"}),
        ("Reserve", {"resource": "00093", "first": 8, "last": 10, "ref": "second"}, {"kind": "HELD", "key": "K-201"}),
        ("Apply", {"resource": "00093", "ref": "second", "lease": "K-201",
                   "lines": [{"seq": i, "cents": v} for i, v in rows]}, {"kind": "ACCEPTED", "ticket": "J-907"}),
        ("Lookup", {"job": "J-907"}, {"result": "DONE"}),
    ]
    cases = [
        ("different identifiers and range", 4, {"result": "DONE"}, "done"),
        ("unknown prerequisite", 1, {"phase": "OTHER"}, "unknown"),
        ("missing lease", 2, {"kind": "HELD"}, "unknown"),
        ("missing ticket", 3, {"kind": "ACCEPTED"}, "unknown"),
        ("unconfirmed reservation", 2, {"kind": "WAIT", "key": "K-201"}, "unknown"),
        ("unconfirmed submission", 3, {"kind": "ERROR", "ticket": "J-907"}, "unknown"),
    ]
    results = {}
    for name, count, last, outcome in cases:
        seen = []

        def call(method, payload):
            seen.append((method, deepcopy(payload)))
            if len(seen) > count:
                raise AssertionError("extra request")
            return deepcopy(last if len(seen) == count else calls[len(seen) - 1][2])

        try:
            actual = integrate(call, "00093", "second", rows.copy())
            results[name] = actual == outcome and seen == [(m, body) for m, body, _ in calls[:count]]
        except Exception:
            results[name] = False
    return results


def reference(call, resource, ref, rows):
    first, last = rows[0][0], rows[-1][0]
    if first < 1 or any(seq != first + i for i, (seq, _) in enumerate(rows)):
        return "invalid"
    try:
        phase = call("Inspect", {"resource": resource})["phase"]
        if phase != "CLEAR":
            return "blocked" if phase == "BUSY" else "unknown"
        base = {"resource": resource, "ref": ref}
        held = call("Reserve", dict(base, first=first, last=last))
        if held["kind"] != "HELD":
            return "unknown"
        lines = [{"seq": i, "cents": v} for i, v in rows]
        reply = call("Apply", dict(base, lease=held["key"], lines=lines))
        if reply["kind"] != "ACCEPTED":
            return "unknown"
        result = call("Lookup", {"job": reply["ticket"]})["result"]
        return {"DONE": "done", "WAIT": "pending", "DENIED": "denied"}.get(result, "unknown")
    except (KeyError, TimeoutError):
        return "unknown"


def selftest():
    def faulty(mutate):
        def client(call, *args):
            def wrapper(method, body):
                return mutate(call, method, body)
            return reference(wrapper, *args)
        return client

    def retry(call, method, body):
        try:
            return call(method, body)
        except TimeoutError:
            return call(method, body)

    def unsafe(call, method, body):
        value = call(method, body)
        return {"phase": "CLEAR"} if value.get("phase") == "OTHER" else value

    def pinned(call, method, body):
        if method == "Apply":
            body["lease"] = "k97"
        if method == "Lookup":
            body["job"] = "t36"
        return call(method, body)

    def wrong_unit(call, method, body):
        if method == "Apply":
            body["lines"][-1]["cents"] *= 100
        return call(method, body)

    assert all(evaluate(reference).values()) and all(transfer(reference).values())
    assert not evaluate(faulty(retry))["submission timeout"]
    assert not evaluate(faulty(wrong_unit))["completion"]
    assert all(evaluate(faulty(pinned)).values())
    assert not transfer(faulty(pinned))["different identifiers and range"]
    assert not transfer(faulty(unsafe))["unknown prerequisite"]
    print("PASS: 12 original + 6 transfer cases; 4 faulty clients rejected")


if __name__ == "__main__":
    selftest()
