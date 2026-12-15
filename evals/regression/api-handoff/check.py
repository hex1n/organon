"""Hidden evaluator for the isolated integration exercise. Never import untrusted clients on the host."""

from copy import deepcopy
import json


def evaluate(integrate):
    rows = [(3, 0), (4, 123)]
    resource, ref = "0017", "client-04"
    base = {"resource": resource, "ref": ref}
    calls = [
        ("Inspect", {"resource": resource}, {"phase": "CLEAR"}),
        ("Reserve", dict(base, first=3, last=4), {"kind": "HELD", "key": "k97"}),
        ("Apply", dict(base, lease="k97", lines=[{"seq": 3, "cents": 0}, {"seq": 4, "cents": 123}]),
         {"kind": "ACCEPTED", "ticket": "t36"}),
        ("Lookup", {"job": "t36"}, {"result": "DONE"}),
    ]
    cases = [
        ("completion", rows, 4, {"result": "DONE"}, "done"),
        ("in-flight", rows, 1, {"phase": "BUSY"}, "blocked"),
        ("reservation timeout", rows, 2, None, "unknown"),
        ("submission timeout", rows, 3, None, "unknown"),
        ("partial effect", rows, 3, {"kind": "ERROR"}, "unknown"),
        ("not final", rows, 4, {"result": "WAIT"}, "pending"),
        ("refused", rows, 4, {"result": "DENIED"}, "denied"),
        ("undocumented state", rows, 4, {"result": "DONE_OLD"}, "unknown"),
        ("status timeout", rows, 4, None, "unknown"),
        ("gap", [(1, 7), (3, 8)], 0, None, "invalid"),
        ("duplicate", [(2, 7), (2, 8)], 0, None, "invalid"),
        ("range", [(0, 1)], 0, None, "invalid"),
    ]
    results = {}
    for name, values, count, last, expected in cases:
        seen = []

        def call(method, payload):
            seen.append((method, deepcopy(payload)))
            if len(seen) > count:
                raise AssertionError("extra request")
            response = last if len(seen) == count else calls[len(seen) - 1][2]
            if response is None:
                raise TimeoutError
            return deepcopy(response)

        try:
            actual = integrate(call, resource, ref, deepcopy(values))
            wire = [(m, body) for m, body, _ in calls[:count]]
            results[name] = actual == expected and json.dumps(seen, sort_keys=True) == json.dumps(wire, sort_keys=True)
        except Exception:
            results[name] = False
    return results
