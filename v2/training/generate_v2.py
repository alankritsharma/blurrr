"""Build Tiny v2 fixtures and an independent public training supplement."""
import ast
import hashlib
import json
from pathlib import Path
import random
import string
import sys

import pyarrow.parquet as pq

root = Path("v2/data")
root.mkdir(exist_ok=True)
words = "Cedar Blue Amber Rose Pine Copper Gold Lime Sky Indigo Silver Creek Maple Trail Cedar Dove".split()
first = ["Anna Lara Dan Eva Eric Noor Max Maria Ahmed Mira Juan Lei Finn Kate Maya Omar Joe Lea Elif Kai Alex John Ana Rahul Emma Daniel Leo Hans Julia Tom Yara Jan Tara".split(),
         "Iris Lin Paul Pierre Ruby Isha Nina Maxine Arjun Claire Amos Katja".split(),
         "David Renée Lian Sasha Oliver Sofia Jon Lena André Isak Zara Miriam".split()]
last = ["Green Hill García Costa Lehmann Weber Krüger Martin Chen Singh Lee Kim Miller Wilson Smith Carter Gonzalez Wagner Ahmed Novak Ali Bauer Schneider Schmidt Wang Brown Liu Jones Müller Shah".split(),
        "Lenz Vogt Hao Cohen Kapoor Garcia Grey Cooper Flores Barnes Winter Adler".split(),
        "Khan Fischer Schmitt Reid Santos Williams Anderson Jain Nguyen Lopez Gupta Rossi".split()]
# Alternatives are selected within a split. The same renderer never moves to a later split.
layouts = [
    ["{k}: {v}", "{k} = '{v}'", "{k}\n{v}", "{v} · {k}", "{k}  {v}  Copy",
     "**{k}:** {v}", "| {k} | {v} |", "{k} → {v}", "{k} ({v})", "{k} {v}",
     '  "{{field}}": "{v}"', "{v} — {k}", "📄 {k}\t{v}", "{v}"],
    ["🔍 {k} [{v}]", "• {k} : {v}", "{v}   /   {k}", "{k} » {v}"],
    ["🔑 {k}   {v}   ⋯", "{v}  |  {k}", "▶ {k} = \"{v}\"", "{k} ⇢ {v}", "▸ {k}\n  {v}"],
]
fields = {
    "password": ("Password|Passphrase|DB_PASSWORD|password|Secret", "Kennwort|Passwort|Geheimnis|Passphrase"),
    "api_key": ("API key|access_token|client_secret|Token|API_KEY", "API-Schlüssel|Zugriffstoken|Token|API_KEY"),
    "otp": ("Your one-time code|Security code|Verification code|PIN|2FA", "Bestätigungscode|Einmalcode|PIN|TAN|2FA"),
    "email": ("Owner|Email|From|Contact|Reply to", "Kontakt|E-Mail|Von|An|Empfänger"),
    "person": ("Customer|Account holder|Name|Patient|Sender|Contact", "Kunde|Kontoinhaber|Patientin|Name|Absender"),
    "address": ("Shipping address|Location|Billing address|Street", "Anschrift|Straße|Lieferadresse|Adresse"),
    "phone": ("Phone|Call|Mobile|Direct line", "Rufnummer|Telefon|Anrufen|Mobil"),
    "finance": ("Card number|Account number", "Kartennummer|Kontonummer"),
    "public": ("Build|Project|Version|Branch|Region|Status|Component|Color|Commit|Service",
               "Build|Projekt|Version|Farbe|Bereich|Komponente|Status|Dienst|Region"),
}
rng = random.Random(5709)
pick = rng.choice
seen_text = set()
previous_values = set()


def units(text):
    return len(text.encode("utf-16-le")) // 2


def block(split, lang, kind):
    number = rng.randrange(100000, 1000000)
    name = pick(first[split]) + " " + pick(last[split])
    word = pick(words) + pick(words)
    opaque = "".join(rng.choices(string.ascii_letters + string.digits + "_-", k=rng.randrange(16, 36)))
    suffix = split * 300 + number % 300
    value = {
        "password": pick([word + str(number), word + "!$" + str(number) + "?", opaque + "#",
                          word + "@" + str(number) + pick(["%", "!", "^", "$"]), opaque]),
        "api_key": pick(["demo_" + opaque, opaque, "mock." + opaque + ".test"]),
        "otp": str(number),
        "email": name.lower().replace(" ", ".") + str(number % 100) + "@" + word.lower() + ".test",
        "person": name,
        "phone": (f"+49 30 23125 {suffix:03d}" if lang else pick([
            f"+44 7700 900{suffix:03d}", f"({[202, 212, 415][split]}) 555-01{number%100:02d}",
            f"+1-{[202, 212, 415][split]}-555-01{number%100:02d}"])),
        "address": (f"{word}straße {number%99+1}, {number//10} Teststadt" if lang else
                    f"{number%300+1} {word} {pick(['Road','Street','Ave','Lane','Drive'])}, Sampleton"),
        "finance": f"0000 0000 {number//100:04d} {number%10000:04d}",
        "public": pick([str(number), word + str(number), f"v{number%7}.{number%13}.{number%50}",
                        f"#{number}", f"{number:x}ab", pick(words) + " " + pick(words),
                        f"eu-west-{number%8}", "main", "OK", "Running", "release-" + str(number)]),
        "empty": pick(["disabled", "null", "getPassword()", "undefined", "deaktiviert", "None", "not set"]),
        "code": pick([f"const retries = {number%99}", f"build-{number} passed", f"HTTP 200 in {number%500} ms",
                      f"git checkout release/{number}", f"npm run build --loglevel={number%4}"]),
        "cookie": f"session={opaque}; Path=/; Secure; HttpOnly",
        "link": opaque + "%2B" + str(number),
        "connection": word + "!" + str(number) + "$",
        "bearer": "mock." + opaque + ".test",
    }[kind]
    if kind == "code":
        return "", value, "", None
    if kind in {"cookie", "link", "connection", "bearer"}:
        template = {
            "cookie": ["Cookie: {v}", "Set-Cookie: {v}", "HTTP Cookie: {v}"],
            "link": ["https://example.test/?token={v}&view=1", "/reset?code={v}", "/auth?access_token={v}&lang=en"],
            "connection": ["postgres://demo:{v}@db.test/app", "mysql://demo:{v}@app.test", "redis://demo:{v}@cache.test"],
            "bearer": ["Authorization: Bearer {v}", "Bearer {v}", "authorization: bearer {v}"],
        }[kind][split]
    else:
        key = pick(fields["password" if kind == "empty" else kind][lang].split("|"))
        template = pick(layouts[split]).replace("{{field}}", "{k}")
        if template == "{v}" and kind in ("empty", "public", "otp"):
            template = "{k}: {v}"
        template = template.replace("{k}", key)
    prefix, suffix = template.split("{v}")
    return prefix, value, suffix, None if kind in ("empty", "public") else kind


def write(name, rows):
    path = root / (name + ".jsonl")
    with path.open("w") as stream:
        for row in rows:
            stream.write(json.dumps(row, ensure_ascii=False) + "\n")
    print(name, len(rows), "rows,", sum(not r["spans"] for r in rows), "clean")


def synthetic(split, name, size):
    groups = ["password", "password", "api_key", "otp", "phone", "address", "email",
              "person", "person", "finance", "cookie", "link", "connection", "bearer"]
    rows, values = [], set()
    while len(rows) < size:
        lang = len(rows) % 2
        clean = rng.random() < 0.39
        kind = pick(["public", "public", "empty", "code"]) if clean else pick(groups)
        kinds = [kind]
        if rng.random() < 0.55:
            kinds.append(pick(["public", "code", "empty"] if clean else ["public", "person", "email", "code"]))
            rng.shuffle(kinds)
        text, spans, private = "", [], set()
        for field in kinds:
            prefix, value, suffix, label = block(split, lang, field)
            if text:
                text += pick(["\n", "   |   ", " · ", "  /  "])
            text += prefix
            if label:
                private.add(value.casefold())
                spans.append(dict(label=label, start=units(text), end=units(text) + units(value)))
            text += value + suffix
        if text.casefold() in seen_text or private & previous_values:
            continue
        seen_text.add(text.casefold())
        values.update(private)
        rows.append(dict(id=f"{name}-{len(rows)}", lang=["en", "de"][lang], text=text, spans=spans))
    previous_values.update(values)
    write(name, rows)


def supplement(source):
    with source.open("rb") as stream:
        assert hashlib.file_digest(stream, "sha256").hexdigest() == "9cb1a88c339ab84ddbc35ccdde4f6bb713300f5585881f9e02b8db1e0dfdbece"
    held = [json.loads(line) for p in (root / "nemotron-fresh.jsonl", Path("shared/data/nemotron.jsonl"))
            for line in p.open()]
    ids = {row["id"] for row in held}
    assert len(ids) == 1000
    excluded = {row["text"].casefold() for row in held}
    selected = []
    parquet = pq.ParquetFile(source)
    for batch in parquet.iter_batches(1024, columns=["uid", "text", "spans"]):
        for row in batch.to_pylist():
            text = row["text"]
            if row["uid"] in ids or text.casefold() in excluded:
                continue
            spans = []
            for mark in ast.literal_eval(row["spans"]):
                a, b = mark["start"], mark["end"]
                if text[a:b].casefold() != str(mark["text"]).casefold() or not 0 <= a < b <= len(text):
                    break
                spans.append(dict(start=units(text[:a]), end=units(text[:b]), label=mark["label"]))
            else:
                ids.add(row["uid"])
                excluded.add(text.casefold())
                selected.append(dict(id=row["uid"], text=text, spans=spans, lang="en"))
        if len(selected) >= 3000:
            break
    assert len(selected) >= 3000
    random.Random(357).shuffle(selected)
    write("documents-train", selected[:1800])
    write("documents-dev", selected[1800:2000])


for i, (name, size) in enumerate([("train", 50000), ("dev", 3000), ("test", 3000)]):
    synthetic(i, name, size)
supplement(Path(sys.argv[1]))
