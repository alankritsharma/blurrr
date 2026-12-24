"""Fill the v3 screens with fictional values. Standard library only, deterministic for a given seed.

Screens describe what an interface says. `{{slot}}` marks a private value, `{{~slot}}` a public one.
Because code inserts every value, each label's position is known exactly and never guessed.
"""
from collections import Counter
import json
from pathlib import Path
import random
import re

from values_v3 import LABELS, SPLITS, Values

ROOT = Path(__file__).resolve().parents[1] / "data"
SEED = 2612
SIZES = {"train": 10000, "dev": 500, "test": 1000}
CLEAN_SHARE = 0.38       # Rows without any private value. Close to v2's 0.35 in training.
SKELETON_CAP = 6         # Rows that may share one cropped layout and differ only in their values.
HEADER = re.compile(r"=== (\S+) \| (en|de) \| (plain|mixed|hard|clean)")
SLOT = re.compile(r"\{\{(~?)([a-z_0-9]+)(?::([a-z0-9]+))?\}\}")
GAP = re.compile(r"(?<=\S) {2,}(?=\S)")
# Whitespace and line breaks carry meaning here, so these screens keep their layout.
LITERAL = {"terminal", "code-editor", "ci-pipeline", "network-panel", "elements-panel", "log-viewer"}
TECHNICAL = LITERAL | {"issue-tracker", "database-client", "error-tracker", "router-admin", "api-client"}
CREDENTIAL = {"password", "api_key", "otp", "cookie", "link", "bearer", "connection", "private_key"}
# Rows here must not appear in our data, because models are scored on them.
EVALUATION = ("v1/data/test", "v2/data/test", "v2/data/dev", "v2/data/nemotron-fresh", "v2/data/documents-dev", "shared/data/nemotron",
              "shared/data/screenleak")


def units(text):
    return len(text.encode("utf-16-le")) // 2


def read_screens(split, folder=ROOT / "screens", tag=""):
    screens, seen = [], Counter()
    for path in sorted(folder.glob(split + "*.txt")):
        for line in path.read_text().splitlines():
            if match := HEADER.fullmatch(line):
                app, lang, difficulty = match.groups()
                seen[app] += 1
                screens.append(dict(id=f"{app}-{tag}{seen[app]:02d}", app=app, lang=lang, difficulty=difficulty, lines=[]))
            else:
                screens[-1]["lines"].append(line)
    for screen in screens:
        while not screen["lines"][-1].strip():
            screen["lines"].pop()
        private = {m[2] for m in SLOT.finditer("\n".join(screen["lines"])) if not m[1]}
        assert bool(private) != (screen["difficulty"] == "clean"), screen["id"]
        screen["credential"] = bool(private & CREDENTIAL)
    return screens


def needs_context(line):
    """A value with no words beside it cannot be judged without the line above."""
    return bool(SLOT.search(line)) and len(re.findall(r"[^\W\d_]", SLOT.sub("", line))) < 3


def crop(screen, rng):
    lines = screen["lines"]
    start, stop = 0, len(lines)
    if rng.random() > 0.3:
        size = rng.randint(1, len(lines))
        start = rng.randint(0, len(lines) - size)
        stop = start + size
        while start and needs_context(lines[start]):
            start -= 1
    return lines[start:stop]


def layout(screen, rng):
    """Crop to some neighbouring lines, then vary the spacing as different pages would."""
    lines = crop(screen, rng)
    if screen["app"] in LITERAL:
        return "\n".join(lines).strip()
    gap = rng.choice(["   ", "   ", "\t", " ", ": ", "\n", " | "])
    if gap == ": " and any(len(GAP.findall(line)) != 1 or ":" in line for line in lines if GAP.search(line)):
        gap = "  "       # Only label and value pairs read naturally with a colon.
    text = "\n".join(GAP.sub(lambda _: gap, line) if gap != "   " else line for line in lines)
    if len(lines) <= 4 and rng.random() < 0.2:
        text = text.replace("\n", rng.choice([" · ", " | ", "  "]))
    return text.strip()


def fill(skeleton, values):
    text, visible, spans, cursor = "", "", [], 0
    for match in SLOT.finditer(skeleton):
        public, name, style = match.groups()
        text += skeleton[cursor:match.start()]
        visible += skeleton[cursor:match.start()] + " "
        value = values.draw(name, style)
        assert value and value == value.strip(), (name, style)
        if not public:
            spans.append(dict(label=LABELS.get(name, name), start=units(text), end=units(text) + units(value), value=value))
        else:
            visible += value
        text += value
        cursor = match.end()
    # One word cannot be private and public in the same row, like a Walker beside Walker's Bakery.
    visible = (visible + skeleton[cursor:]).casefold()
    if any(len(s["value"]) > 3 and s["value"].casefold() in visible for s in spans):
        return None, None
    return text + skeleton[cursor:], spans


def generate(split, used):
    rng = random.Random(f"{SEED}-{split}")
    values, screens, size = Values(rng, split), read_screens(split), SIZES[split]
    weights = [(1.5 if s["credential"] else 1) * (1.6 if s["lang"] == "de" else 1) for s in screens]
    limit = 2.2 * size / len(screens)       # No single screen may dominate.
    rows, texts, skeletons, per_screen = [], set(), Counter(), Counter()
    clean = attempts = 0
    while len(rows) < size:
        attempts += 1
        assert attempts < 200 * size, "Not enough distinct rows. Add screens or raise SKELETON_CAP."
        screen = rng.choices(screens, weights)[0]
        if per_screen[screen["id"]] >= limit:
            continue
        skeleton = layout(screen, rng)
        if len(skeleton) < 4 or skeletons[skeleton] >= SKELETON_CAP:
            continue
        values.new_row(screen["lang"], screen["app"] in TECHNICAL)
        text, spans = fill(skeleton, values)
        if text is None:
            continue
        if not spans and clean >= CLEAN_SHARE * size or spans and len(rows) - clean >= (1 - CLEAN_SHARE) * size:
            continue
        # Short codes repeat by chance. Anything longer must stay inside one split.
        private = {s["value"].casefold() for s in spans if len(s["value"]) > 8}
        if text.casefold() in texts or any(used.get(v, split) != split for v in private):
            continue
        texts.add(text.casefold())
        used.update(dict.fromkeys(private, split))
        skeletons[skeleton] += 1
        per_screen[screen["id"]] += 1
        clean += not spans
        rows.append(dict(id=f"v3-{split}-{len(rows)}", lang=screen["lang"], app=screen["app"], screen=screen["id"],
                         difficulty=screen["difficulty"], text=text, spans=spans))
    return rows


def write(path, rows):
    with path.open("w") as stream:
        for row in rows:
            spans = [{k: s[k] for k in ("label", "start", "end")} for s in row["spans"]]
            stream.write(json.dumps({**row, "spans": spans}, ensure_ascii=False) + "\n")


def main():
    used = {}
    for split in SPLITS:
        rows = generate(split, used)
        write(ROOT / (split + ".jsonl"), rows)
        print(split, len(rows), "rows,", sum(not r["spans"] for r in rows), "clean,", len({r["screen"] for r in rows}), "screens")


if __name__ == "__main__":
    main()
