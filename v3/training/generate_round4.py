"""Round four: values that come before their label, one value in a private and a public role,
recovery phrases, and everyday text with nothing private in it, mostly German.

Earlier rounds stay byte-identical. Rows go to `*-round4.jsonl`, and `part` names each addition.
"""
from collections import Counter
import json
import random
import re

from generate_v3 import EVALUATION, ROOT, TECHNICAL, fill, layout, read_screens, write
from values_v3 import SPLITS, Values

SEED = 2615
FOLDER = ROOT / "screens" / "round4"
# Rows from `hide` lines alone, pairs of two rows each, and everyday rows.
SIZES = {"train": (1500, 850, 1300), "dev": (100, 50, 100), "test": (250, 150, 250)}
GERMAN_EVERYDAY = 0.75
SKELETON_CAP = 4
HEADER = re.compile(r"=== (\S+) \| (en|de) \| ([a-z_]+)(?::([a-z0-9]+))?")
# A pair needs a value that looks natural in both roles. A row without a twin can use every format.
WIDE = {"password": ["phrase", "phrase", "safe", None, None, None], "otp": ["six", "split", "alnum", None]}


def read_groups(split):
    groups = []
    for line in filter(None, (FOLDER / "pairs" / (split + ".txt")).read_text().splitlines()):
        if match := HEADER.fullmatch(line):
            app, lang, name, style = match.groups()
            groups.append(dict(app=app, lang=lang, slot=(name, style), hide=[], show=[], context=[]))
        else:
            kind, text = line.split(": ", 1)
            assert ("{{value}}" in text) == (kind != "with"), line
            assert not re.search(r"\{\{(?!~|value\}\})", text), line      # Only public slots beside the value.
            groups[-1]["context" if kind == "with" else kind].append(text.replace("\\n", "\n"))
    for number, group in enumerate(groups, 1):
        for kind in ("hide", "show"):
            group[kind] = [(f"{group['app']}-r4-{number:02d}-{kind}{i}", text) for i, text in enumerate(group[kind], 1)]
    return groups


def slot(name, style):
    return "{{" + name + (":" + style if style else "") + "}}"


class Split:
    def __init__(self, name, used, texts):
        self.name, self.used, self.texts, self.rows = name, used, texts, []
        self.rng = random.Random(f"{SEED}-{name}")
        self.values = Values(self.rng, name)
        self.groups = read_groups(name)
        self.uses, self.skeletons = Counter(), Counter()

    def accept(self, text, spans):
        private = {s["value"].casefold() for s in spans if len(s["value"]) > 8}
        return text is not None and text.casefold() not in self.texts and all(self.used.get(v, self.name) == self.name for v in private)

    def add(self, skeleton, text, spans, **fields):
        self.texts.add(text.casefold())
        self.used.update({s["value"].casefold(): self.name for s in spans if len(s["value"]) > 8})
        self.skeletons[skeleton] += 1
        self.uses[fields["screen"]] += 1
        self.rows.append(dict(id=f"v3r4-{self.name}-{len(self.rows)}", **fields, text=text, spans=spans))

    def least_used(self, lines):
        """Spread rows evenly, so every way of phrasing it appears about equally often."""
        fewest = min(self.uses[screen] for screen, _ in lines)
        return self.rng.choice([line for line in lines if self.uses[line[0]] == fewest])

    def surround(self, group, line):
        """Neighboring text that says nothing about the value."""
        rng, before, after = self.rng, [], []
        extra = rng.sample(group["context"], rng.choice([0, 1, 1, min(2, len(group["context"]))]))
        for text in extra:
            rng.choice([before, after]).append(text)
        gap = rng.choice(["\n"] * 6 + ["  ", " | "]) if "\n" not in line else "\n"
        return gap.join([*before, line, *after])

    def build(self, group, line, secret):
        skeleton = self.surround(group, line)
        if self.skeletons[skeleton] >= SKELETON_CAP:
            return None
        text, spans = fill(skeleton.replace("{{value}}", secret), self.values)
        return (skeleton, text, spans) if self.accept(text, spans) else None

    def alone(self, size):
        """The value as a secret, in any format."""
        lines = [(group, line) for group in self.groups for line in group["hide"]]
        owner = {screen: group for group, (screen, _) in lines}
        attempts = done = 0
        while done < size:
            attempts += 1
            assert attempts < 200 * size, (self.name, "needs more lines")
            screen, line = self.least_used([line for _, line in lines])
            group = owner[screen]
            name, style = group["slot"]
            if name in WIDE and style != "words":
                style = self.rng.choice(WIDE[name])
            self.values.new_row(group["lang"], group["app"] in TECHNICAL)
            if built := self.build(group, line, slot(name, style)):
                self.add(*built, lang=group["lang"], app=group["app"], screen=screen, part="value-first")
                done += 1

    def pairs(self, size):
        """The same value once as a secret and once as something harmless."""
        values, attempts, done = self.values, 0, 0
        while done < size:
            attempts += 1
            assert attempts < 200 * size, (self.name, "needs more pairs")
            group = self.groups[done % len(self.groups)]
            values.forced = None
            values.new_row(group["lang"], group["app"] in TECHNICAL)
            values.forced = group["slot"], values.draw(*group["slot"])
            chosen = [self.least_used(group[kind]) for kind in ("hide", "show")]
            built = [self.build(group, line, secret)
                     for (_, line), secret in zip(chosen, (slot(*group["slot"]), "{{~forced}}"))]
            values.forced = None
            if not all(built):
                continue
            for (screen, _), row in zip(chosen, built):
                self.add(*row, lang=group["lang"], app=group["app"], screen=screen, part="role-pair", pair=f"r4-{self.name}-{done}")
            done += 1

    def everyday(self, size):
        screens = read_screens(self.name, FOLDER, "r4-")
        limits = {"de": round(size * GERMAN_EVERYDAY)}
        limits["en"] = size - limits["de"]
        count, attempts = Counter(), 0
        while sum(count.values()) < size:
            attempts += 1
            assert attempts < 400 * size, (self.name, "needs more everyday screens")
            lang = self.rng.choice([lang for lang, limit in limits.items() if count[lang] < limit])
            screen_id, _ = self.least_used([(s["id"], None) for s in screens if s["lang"] == lang])
            if self.rng.random() < 0.3:      # Do not wait for the shortest screens to catch up.
                screen_id = self.rng.choice([s["id"] for s in screens if s["lang"] == lang])
            screen = next(s for s in screens if s["id"] == screen_id)
            skeleton = layout(screen, self.rng)
            self.values.new_row(lang)
            text, spans = fill(skeleton, self.values)
            if len(text) < 20 or self.skeletons[skeleton] >= SKELETON_CAP or not self.accept(text, spans):
                continue
            self.add(skeleton, text, spans, lang=lang, app=screen["app"], screen=screen_id, part="everyday")
            count[lang] += 1


def main():
    used, texts = {}, set()      # Shared by all splits and rounds, so nothing repeats.
    for name in EVALUATION:
        for line in (ROOT.parents[1] / f"{name}.jsonl").open():
            row = json.loads(line)
            texts.add((row.get("text") or row["window"]).casefold())
    for split in SPLITS:
        for suffix in ("", "-round2", "-round3"):
            for line in (ROOT / f"{split}{suffix}.jsonl").open():
                row = json.loads(line)
                texts.add(row["text"].casefold())
                raw = row["text"].encode("utf-16-le")
                for span in row["spans"]:
                    value = raw[2 * span["start"]:2 * span["end"]].decode("utf-16-le").casefold()
                    if len(value) > 8:
                        used[value] = split
    for split in SPLITS:
        alone, pairs, everyday = SIZES[split]
        data = Split(split, used, texts)
        data.alone(alone)
        data.pairs(pairs)
        data.everyday(everyday)
        write(ROOT / (split + "-round4.jsonl"), data.rows)
        print(split, len(data.rows), "rows,", sum(not r["spans"] for r in data.rows), "clean,", dict(Counter(r["part"] for r in data.rows)),
              dict(Counter(r["lang"] for r in data.rows)), len(data.uses), "layouts")


if __name__ == "__main__":
    main()
