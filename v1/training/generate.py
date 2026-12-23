"""Seeded English/German UI text with disjoint render templates and private values."""
import json
import random
import string
from pathlib import Path

# Each language has train, development and test renderers. Field vocabulary is shared.
layouts = {
    "en": [
        ["{k}: {v}", '{k} = "{v}"', "Your {k} is {v}.", "Edit {k}   {v}   Copy",
         "{v} • {k}", "Settings | {k} | {v}", '{{"{k}":"{v}"}}',
         "Check the {k} {v} before continuing.", "{k}\n{v}", "{k} → {v}"],
        ["{k} displayed as {v}", "Update {k} [{v}]", "{v} — current {k}"],
        ["🔒 {k}   {v}   View details", "We saved {v} as your {k}.",
         "Review / {k}\t{v} · Manage", "Selected {k} ({v})", "{v}  ·  {k} on file"],
    ],
    "de": [
        ["{k}: {v}", '{k} = "{v}"', "Hier steht {k} mit {v}.", "{k}   {v}   Kopieren",
         "{v} • {k}", "Einstellungen | {k} | {v}", "Prüfen Sie {k} {v} vor dem Start.",
         "{k}\n{v}", "{k} → {v}"],
        ["{k} angezeigt als {v}", "{k} ändern [{v}]", "{v} — aktuell für {k}"],
        ["🔒 {k}   {v}   Details anzeigen", "Wir speichern {v} als {k}.",
         "Übersicht / {k}\t{v} · Verwalten", "Auswahl für {k} ({v})", "{v}  ·  {k} im Profil"],
    ],
}

fields = {
    "secret": ("Password|API key|access token|client_secret|session|DB_PASSWORD|Cookie|Bearer|credential",
               "Passwort|API-Schlüssel|Zugangscode|Token|Sitzung|Anmeldedaten|Kennwort|Geheimnis"),
    "otp": ("One-time code|Verification code|PIN|2FA|OTP", "Bestätigungscode|Einmalcode|PIN|2FA|OTP"),
    "email": ("Email|Owner|Contact|Reply to|From|Recipient", "E-Mail|Kontakt|Von|An|Empfänger"),
    "phone": ("Phone|Call|Mobile|Direct line|Telephone", "Telefon|Mobil|Anrufen|Rufnummer"),
    "person": ("Customer|Account holder|Name|Patient|Recipient|Welcome|Signed by",
               "Kunde|Kontoinhaber|Name|Patientin|Empfänger|Willkommen|Absender"),
    "address": ("Shipping address|Address|Billing address|Location|Street",
                "Lieferadresse|Adresse|Rechnungsanschrift|Wohnort|Straße"),
    "public": ("Project|Region|Build|Release|Commit|Color|Branch|Version|Service|Status|Component",
               "Projekt|Region|Build|Version|Farbe|Dienst|Status|Bereich|Komponente"),
}
names = [
    ("Ada Max Leo Lisa Noah Emma Ava Mina David Lena Julian Jonas Paul Nora Ben Nora Oliver Alex Iris Amir Zoe Omar Sara Marie Tim Carol Karl".split(),
     "Berg Wolf Kraus Hoffmann Sommer Hart Lane Park Shah Fisher Davis Torres Brown Garcia Murphy Young Hall Kumar Reed Becker Wagner Stein Weber".split()),
    ("Tina Finn Luca Theo Lila René Felix Clara".split(), "Winter Moss West Bell Vogt Kim Grant Haas".split()),
    ("Elena Mia André Priya Sam Henry Alina Isabel Kai Anna".split(), "Fischer Brandt Schulz Martin Khan Singh Dunn Patel Hill Vogel".split()),
]
words = "Amber River Blue Cloud Valley Clear Oak North Silver Maple Sunny Rose Gold Red Lake Lime Echo Sky Pine Green".split()
rng = random.Random(731)
pick = rng.choice
seen_text = set()
seen_values = set()


def value(kind, split, language):
    number = rng.randrange(100000, 1000000)
    first, last = (pick(pool) for pool in names[split])
    word = pick(words) + pick(words)
    if kind == "secret":
        opaque = "".join(rng.choices(string.ascii_letters + string.digits + "_-", k=rng.randint(14, 36)))
        return pick([word + str(number % 1000), word + "!" + str(number), opaque, "demo_" + opaque])
    if kind == "otp":
        return str(number)
    if kind == "email":
        return f"{first.lower()}.{last.lower()}{number % 300}@{word.lower()}.test"
    if kind == "phone":
        suffix = split * 300 + number % 300
        if language == "de":
            return f"+49 30 23125 {suffix:03d}"
        area = [202, 212, 415][split]
        return pick([f"+1 {area} 555 01{number%100:02d}", f"({area}) 555-01{number%100:02d}", f"+44 7700 900{suffix:03d}"])
    if kind == "person":
        return f"{first} {last}"
    if kind == "address":
        if language == "de":
            return f"{word}straße {number%99+1}, {number//10} Teststadt"
        return f"{number%300+1} {word} {pick(['Road', 'Street', 'Ave', 'Lane'])}, Sampleton"
    return pick([str(number), word + str(number % 1000), f"v{number%9}.{number%13}.{number%27}",
                 f"#{number}", f"{number:x}ab", f"{pick(words)} {pick(words)}",
                 f"eu-west-{number%4}", f"release-{number}", "OK", "Online"])


def render(split, lang, kind, current_values):
    # Dead fields and code references are hard negatives even beside a sensitive label.
    field = "secret" if kind == "empty" else kind
    label = pick(fields[field][int(lang == "de")].split("|"))
    if kind == "empty":
        item = pick(["disabled", "null", "getPassword()", "undefined", "deaktiviert", "None", "not set"])
    else:
        item = value(kind, split, lang)
    private = kind not in {"public", "empty"}
    if private and item.casefold() in seen_values:
        return None
    if private:
        current_values.add(item.casefold())
    template = pick(layouts[lang][split])
    if private and rng.random() < 0.13:
        template = "{v}"
    prefix, suffix = template.format(k=label, v="\0").split("\0")
    return prefix, item, suffix, kind if private else None


def units(text):
    return len(text.encode("utf-16-le")) // 2


for split, (name, count) in enumerate([("train", 20000), ("dev", 2000), ("test", 2000)]):
    current_values = set()
    rows = []
    while len(rows) < count:
        lang = ["en", "de"][len(rows) % 2]
        kinds = [pick(["secret", "secret", "otp", "email", "phone", "person", "address", "public", "public", "public", "empty"])]
        if rng.random() < 0.45:
            kinds.append(pick(["public", "public", "email", "secret", "person", "empty"]))
        text, spans = "", []
        for kind in kinds:
            result = render(split, lang, kind, current_values)
            if result is None:
                break
            prefix, item, suffix, label = result
            if text:
                text += pick(["\n", "   |   ", " · ", "  /  "])
            text += prefix
            if label:
                spans.append(dict(label=label, start=units(text), end=units(text) + units(item)))
            text += item + suffix
        else:
            if text.casefold() in seen_text:
                continue
            seen_text.add(text.casefold())
            rows.append(dict(id=f"{name}-{len(rows)}", lang=lang, text=text, spans=spans))
    seen_values.update(current_values)
    Path(f"v1/data/{name}.jsonl").write_text("".join(json.dumps(r, ensure_ascii=False) + "\n" for r in rows))
    print(name, len(rows), "rows", sum(len(r["spans"]) for r in rows), "spans")
