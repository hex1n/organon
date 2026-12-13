"""Pure Markdown checks. The caller selects the document and rule snapshot."""

import json
import re
import sys


def require_valid(ok):
    if not ok:
        raise ValueError("Invalid controlled English input")


def word_pattern(config):
    ranges = config["wordRanges"]
    require_valid(config["unicode"] == "17.0" and isinstance(ranges, list) and ranges)
    codes = []
    last = -1
    for pair in ranges:
        require_valid(isinstance(pair, list) and len(pair) == 2 and all(type(n) is int for n in pair))
        lo, hi = pair
        require_valid(last < lo <= hi <= 0x10ffff)
        last = hi
        codes.append(r"\U%08x-\U%08x" % (lo, hi))
    return re.compile("[" + "".join(codes) + "]")


def check(config, document):
    word_pattern_re = word_pattern(config)
    profile, rules = config["profile"], config["rules"]
    file, kind, source = document["file"], document["kind"], document["source"]
    terms = document.get("terms", {})
    require_valid(re.fullmatch(r"1\.[0-9]+\.[0-9]+", profile)
                  and isinstance(rules, dict) and isinstance(terms, dict))
    require_valid(isinstance(file, str) and file and isinstance(source, str))
    require_valid(kind in ("instruction", "description"))
    for key, variant in terms.items():
        require_valid(re.fullmatch(r"[A-Z][A-Z0-9_-]*", key) and isinstance(variant, str)
                      and re.fullmatch(r"[a-z0-9-]+(?: [a-z0-9-]+)*", variant))
    limits = {}
    checks = {"CE-001": "instruction", "CE-002": "description", "CE-003": "descriptionSentences"}
    for key, name in checks.items():
        n = rules[key]["limit"]
        require_valid(rules[key]["check"] == name and type(n) is int and 0 < n < 2**53)
        limits[key] = n
    require_valid(rules["CE-009"]["check"] == "variants" and rules["CE-011"]["check"] == "semicolon")
    output = []
    length_rule = "CE-001" if kind == "instruction" else "CE-002"
    lines = []
    start = close = opening = None

    def report(rule, line, **details):
        output.append(dict(profile=profile, file=file, rule=rule, line=line, **details))

    def measure(rule, observed):
        if observed > limits[rule]:
            report(rule, start, observed=observed, limit=limits[rule])

    def flush():
        if not lines:
            return
        text = re.sub(r'`[^`]+`|"[^"]*"|“[^”]*”', "\x00", " ".join(lines))
        lines.clear()
        links = r"\[([^\]]+)\]\([^)]+\)"
        visible = re.sub(links, r"\1", text)
        countable = re.sub(r"\([^()]+\)", "TERM", re.sub(links, "LINK", text))
        sentences = re.split(r"(?<=[.!?])\s+", countable)
        for sentence in sentences:
            measure(length_rule, sum(token.count("\x00") or bool(word_pattern_re.search(token))
                                     for token in sentence.split()))
        if kind == "description":
            measure("CE-003", len(sentences))
        separated = re.sub(r"\x00|[.!?](?=\s)", " \x00 ", visible.lower())
        plain = " " + re.sub(r"[^a-z0-9\x00-]+", " ", separated) + " "
        for term in sorted(terms):
            if " " + terms[term] + " " in plain:
                report("CE-009", start, term=term)
        if ";" in visible:
            report("CE-011", start)

    # ECMAScript includes the byte order mark in its whitespace class.
    for index, raw in enumerate(re.split(r"\r\n?|\n", source.replace("\ufeff", " "))):
        line = raw.strip()
        if close:
            if line == close or (line.startswith(close) and re.fullmatch(r"`+|~+", line)):
                close = None
            continue
        if not index and line == "---":
            close = "---"
        elif line == "<!-- >>> shared-derived-views -->":
            close = "<!-- <<< shared-derived-views -->"
        elif match := re.match(r"`{3,}|~{3,}", line):
            close = match[0]
        if close or not line or re.match(r"^(?:#{1,6}(?:\s|$)|\|)", line):
            flush()
            if close:
                opening = index + 1
            continue
        body = re.sub(r"^(?:[-+*]|[0-9]{1,9}[.)])\s+", "", line)
        if line != body:
            flush()
        if not lines:
            start = index + 1
        lines.append(body)
    flush()
    if close:
        report("MARKUP", opening)
    return output


if __name__ == "__main__":
    try:
        batch = json.loads(sys.stdin.buffer.read().decode("utf-8"))
        documents = batch["documents"]
        require_valid(isinstance(documents, list) and documents)
        print(json.dumps([check(batch["config"], doc) for doc in documents]))
    except (KeyError, TypeError, ValueError):
        sys.exit("Invalid controlled English input")
