"""Round two: messy browser text, thin and missing secret types, and lookalike pairs.

Round one stays byte-identical. These rows go to `*-round2.jsonl`, and each row names its
part and noise, so every addition can be left out of a training run and measured on its own.
"""
from collections import Counter
import json
import random
import re

from generate_v3 import GAP, LITERAL, ROOT, SLOT, TECHNICAL, crop, fill, layout, read_screens, units, write
from values_v3 import SPLITS, Values

SEED = 2613
FOLDER = ROOT / "screens" / "round2"
# Rows from new screens, messy rows from round-one screens, and lookalike pairs of two rows each.
SIZES = {"train": (2400, 2400, 600), "dev": (160, 160, 40), "test": (300, 300, 100)}
CLEAN_SHARE = {"new-screens": 0.25, "messy": 0.38}
SKELETON_CAP = 5
NOISE = ["cut-off"] * 2 + ["typing"] * 6 + ["popup"] * 2 + ["glued"]
TYPED = {"password", "otp", "finance", "email", "api_key", "phone", "customer_id"}
CELL_END = re.compile(r"\n|\t| {2,}| \| | · ")
PAIR = re.compile(r"=== (\S+) \| (en|de) \| ([a-z_]+)(?::([a-z0-9]+))?")


def split_pieces(text, spans):
    """Text as (string, label) pieces, so a value can be shortened without breaking later offsets."""
    raw, pieces, cursor = text.encode("utf-16-le"), [], 0
    for span in spans:
        pieces += [(raw[2 * cursor:2 * span["start"]].decode("utf-16-le"), None), (span["value"], span["label"])]
        cursor = span["end"]
    return pieces + [(raw[2 * cursor:].decode("utf-16-le"), None)]


def join_pieces(pieces):
    text, spans = "", []
    for value, label in pieces:
        if label:
            spans.append(dict(label=label, start=units(text), end=units(text) + units(value), value=value))
        text += value
    visible = " ".join(value for value, label in pieces if not label).casefold()
    if text != text.strip() or any(len(s["value"]) > 3 and s["value"].casefold() in visible for s in spans):
        return None, None
    return text, spans


def cut_off(pieces, rng):
    """An ellipsis hides the end of a value or of the last line. What still shows of a secret stays private."""
    mark = rng.choice(["…", "…", "..."])
    options = [i for i, (value, label) in enumerate(pieces) if label and len(value) >= 8 and "\n" not in value]
    if options and rng.random() < 0.8:
        i = rng.choice(options)
        value, label = pieces[i]
        kept = value[:rng.randint(5, min(len(value) - 2, 20))].rstrip()
        # The cut runs to the end of the line or cell, as it does on a page.
        rest = pieces[i + 1][0]
        end = CELL_END.search(rest)
        if not end and i + 2 < len(pieces):
            return None
        return pieces[:i] + [(kept, label), (mark + (rest[end.start():] if end else ""), None)] + pieces[i + 2:]
    tail = pieces[-1][0]
    line = tail.rsplit("\n", 1)[-1]
    if len(line) < 14:
        return None
    keep = len(tail) - len(line) + rng.randint(8, len(line) - 3)
    return pieces[:-1] + [(tail[:keep].rstrip() + mark, None)]


def typing(pieces, rng):
    """Someone is part way through typing a value at the end of its line."""
    options = [i for i, (value, label) in enumerate(pieces) if label in TYPED and len(value) >= 4 and "\n" not in value
               and re.match(r"\n|$", pieces[i + 1][0])]
    if not options:
        return None
    i = rng.choice(options)
    value, label = pieces[i]
    return pieces[:i] + [(value[:rng.randint(3, len(value) - 1)].rstrip(), label)] + pieces[i + 1:]


def popup(screen, rng, overlays):
    """A notification, menu or page header lands between the lines of the page."""
    lines = layout(screen, rng).split("\n")
    lines.insert(rng.randint(0, len(lines)), rng.choice(overlays))
    return "\n".join(lines)


def glued(screen, rng):
    """`textContent` joins neighbouring elements without any space."""
    lines = crop(screen, rng)
    if screen["app"] in LITERAL or len(lines) > 4:
        return None
    text = "".join(GAP.sub("", line) for line in lines).strip()
    return text if SLOT.search(text) else None


def ambiguous(pieces):
    """Digits glued to digits leave nobody able to say where the value starts."""
    return any((a[1] is None) != (b[1] is None) and a[0][-1:].isdigit() and b[0][:1].isdigit()
               for a, b in zip(pieces, pieces[1:]))


def build(screen, rng, values, overlays, noise):
    skeleton = {"popup": lambda: popup(screen, rng, overlays), "glued": lambda: glued(screen, rng)}.get(
        noise, lambda: layout(screen, rng))()
    if not skeleton or len(skeleton) < 4:
        return None
    values.new_row(screen["lang"], screen["app"] in TECHNICAL)
    text, spans = fill(skeleton, values)
    if text is None:
        return None
    pieces = split_pieces(text, spans)
    if noise == "glued" and ambiguous(pieces):
        return None
    if noise in ("cut-off", "typing"):
        pieces = (cut_off if noise == "cut-off" else typing)(pieces, rng)
        if pieces is None:
            return None
    text, spans = join_pieces(pieces)
    return text and (skeleton, text, spans)


class Split:
    def __init__(self, name, used):
        self.name, self.used, self.rows = name, used, []
        self.rng = random.Random(f"{SEED}-{name}")
        self.values = Values(self.rng, name)
        self.overlays = (FOLDER / "overlays" / (name + ".txt")).read_text().splitlines()
        first = [json.loads(line) for line in (ROOT / (name + ".jsonl")).open()]
        self.texts = {row["text"].casefold() for row in first}

    def accept(self, text, spans):
        private = {s["value"].casefold() for s in spans if len(s["value"]) > 8}
        return text.casefold() not in self.texts and all(self.used.get(v, self.name) == self.name for v in private)

    def add(self, text, spans, **fields):
        self.texts.add(text.casefold())
        self.used.update({s["value"].casefold(): self.name for s in spans if len(s["value"]) > 8})
        self.rows.append(dict(id=f"v3r2-{self.name}-{len(self.rows)}", **fields, text=text, spans=spans))

    def from_screens(self, part, screens, size, noisy):
        skeletons, per_screen = Counter(), Counter()
        count = clean = attempts = 0
        while count < size:
            attempts += 1
            assert attempts < 400 * size, (self.name, part, "needs more screens")
            screen = self.rng.choice(screens)
            if per_screen[screen["id"]] >= 2.5 * size / len(screens):
                continue
            noise = self.rng.choice(NOISE) if self.rng.random() < noisy else None
            built = build(screen, self.rng, self.values, self.overlays, noise)
            if not built or skeletons[built[0]] >= SKELETON_CAP or not self.accept(*built[1:]):
                continue
            skeleton, text, spans = built
            limit = CLEAN_SHARE[part] * size
            if not spans and clean >= limit or spans and count - clean >= size - limit:
                continue
            skeletons[skeleton] += 1
            per_screen[screen["id"]] += 1
            clean += not spans
            count += 1
            self.add(text, spans, lang=screen["lang"], app=screen["app"], screen=screen["id"],
                     difficulty=screen["difficulty"], part=part, noise=noise)

    def pairs(self, size):
        """The same value once as a secret and once as something harmless."""
        groups = []
        for line in filter(None, (FOLDER / "pairs" / (self.name + ".txt")).read_text().splitlines()):
            if match := PAIR.fullmatch(line):
                groups.append(dict(app=match[1], lang=match[2], slot=(match[3], match[4]), hide=[], show=[]))
            else:
                kind, text = line.split(": ", 1)
                groups[-1][kind].append(text)
        done = 0
        while done < size:
            number = done % len(groups)
            group, values = groups[number], self.values
            name, style = group["slot"]
            values.forced = None
            values.new_row(group["lang"], group["app"] in TECHNICAL)
            values.forced = group["slot"], values.draw(name, style)
            secret = "{{" + name + (":" + style if style else "") + "}}"
            built = [fill(self.rng.choice(group[kind]).replace("{{value}}", slot), values)
                     for kind, slot in (("hide", secret), ("show", "{{~forced}}"))]
            values.forced = None
            if any(text is None or not self.accept(text, spans) for text, spans in built):
                continue
            for text, spans in built:
                self.add(text, spans, lang=group["lang"], app=group["app"], screen=f"{group['app']}-pair-{number + 1:02d}",
                         difficulty="hard", part="lookalike", noise=None, pair=f"{self.name}-{done}")
            done += 1


def main():
    # Values from round one keep their split.
    used = {}
    for split in SPLITS:
        for line in (ROOT / (split + ".jsonl")).open():
            row = json.loads(line)
            raw = row["text"].encode("utf-16-le")
            for span in row["spans"]:
                value = raw[2 * span["start"]:2 * span["end"]].decode("utf-16-le").casefold()
                if len(value) > 8:
                    used[value] = split
    for split in SPLITS:
        new, messy, pairs = SIZES[split]
        data = Split(split, used)
        data.from_screens("new-screens", read_screens(split, FOLDER, "r2-"), new, noisy=0.25)
        data.from_screens("messy", read_screens(split), messy, noisy=1)
        data.pairs(pairs)
        write(ROOT / (split + "-round2.jsonl"), data.rows)
        print(split, len(data.rows), "rows,", sum(not r["spans"] for r in data.rows), "clean,",
              dict(Counter(r["noise"] or r["part"] for r in data.rows)))


if __name__ == "__main__":
    main()
