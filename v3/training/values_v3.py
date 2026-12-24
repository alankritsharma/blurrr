"""Fictional slot values for the v3 screens.

Nothing here should work anywhere: phone numbers come from ranges reserved for fiction,
domains are reserved, card numbers and IBANs fail their checksums, key prefixes are invented.
Names and words are partitioned by split, so no private name part is shared across splits.
"""
import base64
import json
import string
import uuid

SPLITS = ("train", "dev", "test")

FIRST = """Aaliyah Aiko Alejandro Amara Amber Anders Anika Anneliese Antonio Arash Astrid Ayşe Beatriz Benedikt Bilal
Björn Bogdan Brigitte Caitlin Callum Camille Carlos Cem Chidi Chloé Clara Dale Daniela Darius Deepa Dimitri Dorothea
Edda Eleanor Emeka Enzo Esra Eun-ji Fatima Felix Fiona Florian Freya Gabriela George Giulia Grace Greta Gustav Hamza
Hannah-Marie Heinrich Helga Hiroshi Hope Ibrahim Ines Ingrid Isabelle Ivan Jakub Jasmin Jean-Luc Jiho Jonas Jordan
Josefine Kareem Katarzyna Kenji Khadija Kwame Lars Layla Leticia Liam Linh Lorenzo Ludmila Magnus Malik Marek Margarethe
Mateo Mehmet Mei Milena Mohammed Moritz Nadia Naomi Nikolai Niamh Oksana Olivia Oskar Paloma Pavel Petra Priya Quentin
Rafael Ravi Renate Rosa Rose Rukhsana Saoirse Sebastian Selin Shanice Siobhán Sophie Stefan Svetlana Takumi Thandiwe
Theodor Tobias Ulrike Valentina Viktor Wei Wiebke Xavier Yasmin Yuki Yusuf Zanele Zoë""".split()
LAST = """Abdullah|Achterberg|Adeyemi|Aguilar|Andersson|Baptiste|Becker|Bergström|Bianchi|Blackwood|Brandt|Çelik|Chaudhry|
Chukwu|Clarke|Cruz|D'Angelo|Dahl|de Souza|Delacroix|Demir|Diallo|Dietrich|Dubois|Eberhardt|El-Sayed|Engel|Eriksen|
Faulkner|Fernández|Fitzgerald|Friedrich|Fujimoto|Gallagher|Ghosh|Greenwood|Große|Haas|Hakimi|Hashimoto|Hofmann|Horvat|
Hussain|Ivanova|Jankowski|Jansen|Kaya|Keller|Kimura|Kowalczyk|Kuznetsov|Lambert|Lindqvist|Löwe|MacLeod|Maier|Mbeki|
McCarthy|Mehta|Mendoza|Moreau|Moss|Möller|Nakamura|Navarro|Neumann|Nkosi|O'Brien|O'Connor|Oduya|Okafor|Olsen|Öztürk|
Papadopoulos|Park|Pereira|Petrov|Pham|Quinn|Rahman|Ramírez|Reuter|Richter|Romano|Ryan|Sánchez|Sato|Schäfer|Schwarz|
Sharma|Silva|Sokolov|Stein|Steiner|Suzuki|Takahashi|Tanaka|Thompson|Tran|van den Berg|van Dijk|Vargas|Vasquez|Vogel|
von Arnim|Walker|Watanabe|Whitfield|Winkler|Wood|Yamamoto|Yıldız|Zhang|Zhou|Ziegler""".replace("\n", "").split("|")
WORDS = """anchor apple arrow autumn badger bamboo barrel basket beacon bicycle biscuit blanket bottle bramble breeze bridge
bronze bucket butter cabin cactus camera candle canyon carpet castle cedar cherry chimney cinnamon circle clover cobalt
coffee comet compass copper coral corner cotton cricket crystal curtain daisy dolphin donkey dragon drizzle eagle ember
engine falcon feather fiddle flint forest fountain galaxy garden garlic ginger glacier granite guitar hammer harvest
hazel helmet hollow honey horizon island ivory jacket jungle kettle kitten ladder lantern lemon lizard lobster magnet
mango marble meadow melon mirror mitten monkey mosaic mountain mustard needle nickel oasis olive onion orbit orchid otter
oyster paddle panther paper parrot pebble pencil pepper pickle pigeon pillow planet plum pocket polar potato prairie
pumpkin puzzle quartz rabbit radish raven ribbon river robin rocket saddle saffron salmon sandal satin saturn shadow
signal silver sketch spiral spruce squirrel stone sugar summit sunset tablet tiger timber tomato trumpet tulip tunnel
turtle umbrella valley vanilla velvet violet violin walnut walrus whistle willow window winter wizard yellow zebra""".split()
WORDS_DE = """Abend Ampel Apfel Bagger Birne Blume Brücke Dachs Dampf Donner Drache Eiche Eimer Fähre Feder Fenster Flöte
Frosch Garten Gipfel Hafen Hammer Honig Igel Insel Kabel Kaffee Kamin Karotte Kerze Kiesel Kirsche Koffer Kuchen Lampe
Laterne Löffel Mantel Möwe Mühle Nebel Ofen Papier Pfeffer Pinsel Quelle Rakete Regen Schaufel Schlüssel Schnee Segel
Sommer Spiegel Straßenbahn Teller Tiger Tulpe Uhr Vogel Wolke Würfel Zebra Ziegel Zucker Zwiebel""".split()
STREETS = """Alder Ashgrove Beech Birchfield Bramley Carrick Chestnut Cloverdale Dunmore Elmhurst Fairview Fenwick Glenmore
Hawthorn Heather Hollybush Juniper Kingsley Larkspur Linden Lockwood Marlowe Mulberry Northgate Oakridge Orchard Pemberton
Quarry Redwood Rosemont Sheldon Stonebridge Sycamore Thornbury Tilbury Walnut Westbrook Willowbank""".split()
STREETS_DE = """Ahorn Amsel Bach Birken Blumen Brunnen Buchen Dorf Eichen Erlen Feld Finken Garten Hafen Kastanien Kiefern
Kirch Lerchen Linden Mühlen Quellen Rosen Schiller Schloss Sonnen Tannen Ufer Wald Weiden Wiesen""".split()
TOWNS = """Brackenford Millhaven Eastmere Copperdale Larkfield Stonewick Ravenport Willowmere Ashbourne-on-Lea Kingsmarsh
Northvale Pinecrest Fernley Harrowgate Oakhollow""".split()
TOWNS_DE = """Musterstadt Lindenau-Süd Altbrunn Neuwiesen Steinhagenau Birkenrode Seefelden Mühlbronn Tannwalde Rosenfurt
Königswiesen Bad Erlau""".split()
CITIES = "Leeds Lisbon Toronto Austin Dublin Oslo Nairobi Osaka Seattle Glasgow Paris Florence Sydney Phoenix".split()
CITIES_DE = "Leipzig Bremen Köln Dresden Freiburg Nürnberg Kiel Münster Graz Bern Hannover Essen".split()
PROJECTS = """atlas northwind bluebird lighthouse kestrel meridian harborline papertrail driftwood sundial tidepool
switchyard moonrise cobblestone fieldnotes evergreen""".split()
COMPANIES = """Northwind Supply|Harbor & Finch|Bluebell Logistics|Marlowe Partners|Greenfield Dental|Cooper Street Coffee|
Atlas Freight|Lumen Studio|Rose & Wood Interiors|Stone Bridge Bank|Juniper Labs|Walker's Bakery|Summit Outdoor|
Paper Lantern Books|Fox River Energy|Hope Street Clinic""".replace("\n", "").split("|")
COMPANIES_DE = """Nordlicht Energie GmbH|Becker & Söhne KG|Stadtwerke Altbrunn|Lindenhof Apotheke|Hansa Transport AG|
Bäckerei Sommer|Kranich Reisen GmbH|Silbersee Outdoor|Vogel Maschinenbau AG|Engel Versicherung""".replace("\n", "").split("|")
MONTHS = "January February March April May June July August September October November December".split()
MONTHS_DE = "Januar Februar März April Mai Juni Juli August September Oktober November Dezember".split()
DAYS = "Mon Tue Wed Thu Fri Sat Sun".split()
LABELS = {  # Slots whose label differs from the slot name, to match v2's label set.
    "card": "finance", "iban": "finance", "account": "finance", "cvv": "finance",
}
ALNUM = string.ascii_letters + string.digits
B64URL = ALNUM + "-_"


def partition(items, split):
    """Seven of ten items for training, one for dev, two for test."""
    want = {"train": range(7), "dev": (7,), "test": (8, 9)}[split]
    return [item for i, item in enumerate(items) if i % 10 in want]


def luhn(number):
    total = 0
    for i, char in enumerate(reversed(number)):
        digit = int(char) * (1 + i % 2)
        total += digit - 9 * (digit > 9)
    return total % 10 == 0


def iban_valid(value):
    moved = value[4:] + value[:4]
    return int("".join(str(int(c, 36)) for c in moved)) % 97 == 1


class Values:
    """Draw a value for one slot. `private` holds the state shared by slots in one row."""

    def __init__(self, rng, split):
        self.rng = rng
        self.pick = rng.choice
        self.first, self.last = partition(FIRST, split), partition(LAST, split)
        self.words, self.words_de = partition(WORDS, split), partition(WORDS_DE, split)
        self.streets, self.streets_de = partition(STREETS, split), partition(STREETS_DE, split)
        self.split = split
        self.forced = None      # Round two: ((slot, style), value) shared by both rows of a lookalike pair.
        self.new_row("en")

    def new_row(self, lang, technical=False):
        self.de, self.technical = lang == "de", technical
        self.person_parts = None
        # One format per row, the way one interface would show it.
        self.date_style, self.time_style = self.rng.randrange(5), 2 if technical else self.rng.randrange(2)
        self.currency = self.pick("$$£€")

    def draw(self, name, style):
        if self.forced and (name == "forced" or (name, style) == self.forced[0]):
            return self.forced[1]
        return getattr(self, "v_" + name)(style) if style else getattr(self, "v_" + name)()

    # Helpers

    def digits(self, count):
        return "".join(self.rng.choices(string.digits, k=count))

    def chars(self, alphabet, low, high=None):
        return "".join(self.rng.choices(alphabet, k=self.rng.randint(low, high or low)))

    def word(self):
        return self.pick(self.words_de if self.de and self.rng.random() < 0.7 else self.words)

    # Private values

    def v_person(self, style="full"):
        first, last = self.pick(self.first), self.pick(self.last)
        if style != "first":
            self.person_parts = first, last
        if style == "full":
            roll = self.rng.random()
            if roll < 0.08:
                return f"{first} {self.pick(string.ascii_uppercase)}. {last}"
            if roll < 0.14:
                return f"{first} {self.pick(self.first)} {last}"
            if roll < 0.18:
                return f"{first} {last}-{self.pick([n for n in self.last if ' ' not in n])}"
            return f"{first} {last}"
        return {"first": first, "last": last, "reversed": f"{last}, {first}",
                "initial": f"{first[0]}. {last}", "upper": f"{first} {last}".upper()}[style]

    def ascii(self, text):
        for a, b in zip("äöüßşçığáéíóúñëø", ("ae", "oe", "ue", "ss", "s", "c", "i", "g", *"aeiouneo")):
            text = text.replace(a, b)
        return "".join(c for c in text if c.isascii() and c.isalnum())

    def handle_parts(self):
        if not self.person_parts or self.rng.random() < 0.4:
            return self.ascii(self.pick(self.first).lower()), self.ascii(self.pick(self.last).lower())
        return tuple(self.ascii(part.lower()) for part in self.person_parts)

    def v_username(self, style=None):
        if style == "word":
            return self.pick(self.words) + self.pick(["", "_", "-"]) + self.pick(self.words) + self.digits(2)
        first, last = self.handle_parts()
        return self.pick([
            first + last, first[0] + last, f"{first}.{last}", f"{first}_{last[:1]}", last + self.digits(2),
            f"{self.pick(self.words)}{self.pick(self.words)}{self.digits(2)}", f"{self.pick(self.words)}_{first}",
            f"{first}-{self.digits(3)}", f"the_{self.pick(self.words)}", first + self.digits(4)])

    def v_email(self):
        first, last = self.handle_parts()
        local = self.pick([f"{first}.{last}", f"{first[0]}.{last}", first + last, first, f"{last}.{first}",
                           f"{first}_{last}", f"{first}{self.digits(2)}", f"{first}.{last}+{self.pick(self.words)}",
                           f"{self.pick(self.words)}.{self.pick(self.words)}"])
        domain = self.pick(["example.com", "example.org", "example.net", "mail.example.com",
                            f"{self.pick(self.words)}{self.pick(self.words)}.example",
                            f"{self.pick(self.words)}-{self.pick(self.words)}.test",
                            f"mail.{self.pick(self.words)}.example"])
        address = f"{local}@{domain}"
        return address.title() if self.rng.random() < 0.03 else address

    def v_phone(self):
        if self.de:
            area, number = self.pick([("30", "23125" + self.digits(3)), ("69", "90009" + self.digits(3)),
                                      ("40", "66969" + self.digits(3)), ("221", "4710" + self.digits(3)),
                                      ("89", "99998" + self.digits(3)), ("171", "39200" + self.digits(2))])
            return self.pick([f"+49 {area} {number}", f"0{area} {number}", f"0{area}/{number}", f"0{area}-{number}",
                              f"+49 (0){area} {number[:-3]} {number[-3:]}", f"+49{area}{number}", f"(0{area}) {number}"])
        if self.rng.random() < 0.35:
            area, number = self.pick([("7700", "900" + self.digits(3)), ("20", "79460" + self.digits(3)),
                                      ("161", "4960" + self.digits(3))])
            split = len(number) - 4 if area != "7700" else 3
            return self.pick([f"+44 {area} {number[:split]} {number[split:]}", f"0{area} {number[:split]} {number[split:]}",
                              f"+44{area}{number}", f"0{area}{number}", f"(0{area}) {number[:split]} {number[split:]}"])
        area, line = self.pick("202 212 303 312 415 512 617 702 813 916".split()), "01" + self.digits(2)
        return self.pick([f"({area}) 555-{line}", f"{area}-555-{line}", f"+1 {area} 555 {line}", f"{area}.555.{line}",
                          f"+1-{area}-555-{line}", f"+1{area}555{line}", f"1 ({area}) 555-{line}"])

    def v_address(self, style="full"):
        number = self.rng.randint(1, 240)
        if self.de:
            stem = self.pick(self.streets_de)
            street = self.pick([f"{stem}straße", f"{stem}weg", f"{stem}allee", f"{stem}str.", f"Am {stem}platz",
                                f"{stem}gasse"]) + f" {number}" + self.pick(["", "", "", "a", " b"])
            if style == "street":
                return street
            place = f"{self.rng.randint(1000, 99999):05d} {self.pick(TOWNS_DE)}"
            return self.pick([f"{street}, {place}", f"{street}, {place}", f"{street} · {place}",
                              f"{street}, 2. OG, {place}"])
        kind = self.pick("Road Street Avenue Lane Drive Close Way Court Rd St Ave Blvd Terrace".split())
        street = f"{number}{self.pick(['', '', '', 'A', 'B'])} {self.pick(self.streets)} {kind}"
        if self.rng.random() < 0.2:
            street = self.pick([f"Flat {self.rng.randint(1, 40)}, {street}", f"{street}, Apt {self.rng.randint(1, 40)}",
                                f"{street} #{self.rng.randint(1, 40)}"])
        if style == "street":
            return street
        town = self.pick(TOWNS)
        code = self.pick([f"{self.pick(['OR', 'TX', 'NY', 'WA', 'OH'])} {self.digits(5)}",
                          f"{self.pick('QVX')}{self.pick(string.ascii_uppercase)}{self.digits(1)} {self.digits(1)}ZZ"])
        return self.pick([f"{street}, {town}, {code}", f"{street}, {town} {code}", f"{street}, {town}"])

    def v_password(self, style=None):
        rng, pick = self.rng, self.pick
        if style is None:
            if rng.random() < 0.14:
                return self.v_password("phrase")
            word, other = self.word(), self.word()
            symbol = pick("!?#$%&*+@=^~")
            return pick([
                word.capitalize() + self.digits(rng.randint(2, 4)) + symbol,
                word + other.capitalize() + self.digits(2),
                pick("$#!@*") + self.chars(ALNUM + "!?#$%&*+@=^~", 9, 17),
                self.chars(ALNUM + "!?#$%&*+@=^~-_.", 10, 22),
                self.chars(ALNUM, 8, 16),
                "-".join(self.chars(ALNUM, 6) for _ in range(3)),
                word.capitalize() + pick("-_.") + other.capitalize() + pick("-_.") + self.digits(2),
                word.replace("a", "4").replace("e", "3").replace("o", "0") + symbol + self.digits(2),
                word.capitalize() + str(rng.randint(1970, 2026)) + symbol * rng.randint(0, 2),
                word.lower() + other.lower(),
                f"{symbol}{word}{symbol}{other}{symbol}",
                self.digits(rng.randint(8, 10)),
                word.capitalize() + "&" + other.capitalize() + self.digits(1) + pick(["", "]", "??"]),
            ])
        if style == "phrase":
            words = [self.word() for _ in range(rng.randint(3, 6))]
            words = pick([[w.lower() for w in words], [w.capitalize() for w in words],
                          [words[0].capitalize(), *(w.lower() for w in words[1:])]])
            text = pick([" ", " ", " ", " ", "-", "."]).join(words)
            return text + pick(["", "", "", " " + self.digits(2), self.digits(1), "!"])
        if style == "seed":
            words = [pick(self.words) for _ in range(12)]
            return " ".join(words if rng.random() < 0.6 else [f"{i}. {w}" for i, w in enumerate(words, 1)])
        if style == "words":    # Round four: recovery phrases as wallets show them.
            words = [pick(self.words).lower() for _ in range(pick([12, 12, 12, 15, 18, 24]))]
            numbered = [f"{i}. {word}" for i, word in enumerate(words, 1)]
            return pick([" ", " ", " ", ", "]).join(words) if rng.random() < 0.65 else pick([" ", "\n", "  "]).join(numbered)
        if style == "plain":
            return pick([self.word().lower() + self.word().capitalize() + self.digits(2), self.chars(ALNUM, 9, 14) + "7",
                         self.word().capitalize() + "-" + self.digits(4)])
        if style == "word":
            return pick([self.word().lower(), self.word().capitalize(), self.word().lower() + self.digits(2)])
        assert style == "safe"  # Valid unquoted in YAML, shell and connection strings.
        return pick([self.word() + self.digits(3), self.chars(ALNUM + "_-.", 12, 24).strip("-.") + "7",
                     f"{self.word()}_{self.word()}_{self.digits(2)}", self.word().capitalize() + "!" + self.digits(4)])

    def v_api_key(self, style=None):
        style = style or self.pick(["hex", "prefixed", "prefixed", "opaque", "base64", "uuid"])
        if style in ("hex40", "hex64"):
            return self.chars("0123456789abcdef", int(style[3:]))
        if style == "hex":
            return self.chars("0123456789abcdef", self.pick([32, 40, 64]))
        if style == "uuid":
            return str(uuid.UUID(int=self.rng.getrandbits(128), version=4))
        if style == "opaque":
            return self.chars(ALNUM, 1) + self.chars(B64URL, 18, 40) + self.chars(ALNUM, 1)
        if style == "base64":
            return self.chars(ALNUM + "+/", 38, 42) + self.pick(["", "=", "=="])
        if style == "id":
            return "KX" + self.chars(string.ascii_uppercase + string.digits, 16)
        if style == "totp":
            return self.pick(["", " "]).join(self.chars(string.ascii_uppercase + "234567", 4) for _ in range(8))
        assert style == "prefixed"
        prefix = self.pick(["demo_live_", "demo_test_", "acmepat_", "tok-", "key-", "zxsec_", "nw.", "svc_prod_", "wh_"])
        return prefix + self.chars(ALNUM, 20, 40)

    def v_otp(self, style=None):
        if style is None:
            return self.digits(self.pick([6, 6, 6, 6, 4, 5, 8]))
        if style in ("six", "four"):
            return self.pick("123456789") + self.digits(5 if style == "six" else 3)
        upper = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
        return {
            "split": lambda: self.pick([" ", " ", "-"]).join((self.digits(3), self.digits(3))),
            "pin": lambda: self.digits(self.pick([4, 4, 5, 6])) + self.pick(["", "", "", "#"]),
            "alnum": lambda: self.pick([self.chars(upper, 6, 8), self.chars(upper, 3) + "-" + self.chars(upper, 3),
                                        self.chars(ALNUM, 6)]),
            "giftcard": lambda: self.pick(["-", " "]).join(self.chars(upper, 4) for _ in range(self.pick([3, 4]))),
            "recovery": lambda: self.pick([self.chars("0123456789abcdef", 5) + "-" + self.chars("0123456789abcdef", 5),
                                           self.digits(4) + " " + self.digits(4), self.chars(upper, 10)]),
        }[style]()

    def cookie_pair(self):
        name = self.pick(["session", "sid", "sessionid", "connect.sid", "auth_token", "csrftoken", "_ga", "_gid", "JSESSIONID",
                          "PHPSESSID", "remember_me", "__Host-session", "cart_id", "uid", "XSRF-TOKEN", "user_session", "jwt"])
        return name + "=" + self.v_cookie("value")

    def v_cookie(self, style="header"):
        if style == "value":
            return self.pick([self.chars("0123456789abcdef", 32), self.chars(B64URL, 20, 40) + self.chars(ALNUM, 1),
                              "s%3A" + self.chars(ALNUM, 24) + "." + self.chars(ALNUM, 12), self.v_api_key("uuid"),
                              f"GA1.2.{self.digits(9)}.17{self.digits(8)}", self.chars(ALNUM, 26)])
        if style == "pair":
            return self.cookie_pair()
        if style == "attributes":
            extras = ["Path=/", "HttpOnly", "Secure", "SameSite=" + self.pick(["Lax", "Strict", "None"]),
                      f"Max-Age={self.rng.randint(600, 31536000)}", "Domain=." + self.v_host(),
                      f"Expires={self.pick(DAYS)}, {self.rng.randint(1, 28):02d} {self.pick(MONTHS)[:3]} 2027 "
                      f"{self.rng.randint(0, 23):02d}:{self.digits(1)}0:00 GMT"]
            chosen = self.rng.sample(extras, self.rng.randint(1, 5))
            if self.rng.random() < 0.15:
                chosen = [part.lower() for part in chosen]
            return "; ".join([self.cookie_pair(), *chosen])
        pairs = [self.cookie_pair() for _ in range(self.rng.randint(1, 4))]
        if self.rng.random() < 0.5:
            pairs.insert(self.rng.randint(0, len(pairs)), self.pick(["theme=dark", "lang=de", "consent=1", "ab_bucket=7"]))
        return "; ".join(pairs)

    def v_link(self, style="query"):
        plain = [self.chars("0123456789abcdef", 32), self.chars(B64URL, 22, 44) + "x", self.v_api_key("uuid"),
                 self.chars(ALNUM, 16, 30)]
        if style == "query":
            plain.append(self.chars(ALNUM, 18) + "%2B" + self.chars(ALNUM, 8) + "%3D")
        return self.pick(plain)

    def v_connection(self):
        return self.pick([self.word() + self.pick("!$*") + self.digits(3), self.chars(ALNUM, 12, 24),
                          self.chars(ALNUM + "-_.~", 14, 22) + "q", self.ascii(self.word()) + "%40" + self.digits(3),
                          self.chars(ALNUM, 6) + "%23" + self.chars(ALNUM, 6), f"{self.word()}-{self.word()}-{self.digits(2)}"])

    def v_bearer(self, style=None):
        style = style or self.pick(["jwt", "opaque"])
        if style == "opaque":
            return self.pick([self.v_api_key("opaque"), self.v_api_key("prefixed"), self.v_api_key("hex")])
        if style == "basic":
            return base64.b64encode(f"{self.v_username()}:{self.v_password('safe')}".encode()).decode()

        def part(data):
            return base64.urlsafe_b64encode(json.dumps(data, separators=(",", ":")).encode()).decode().rstrip("=")
        return ".".join([part({"alg": self.pick(["HS256", "RS256"]), "typ": "JWT"}),
                         part({"sub": self.digits(6), "exp": 1700000000 + self.rng.randrange(10**8), "demo": True}),
                         self.chars(B64URL, 42) + "A"])

    def v_card(self, style=None):
        while True:
            number = self.pick(["4", "51", "55", "37", "6011"])
            number += self.digits((15 if number == "37" else 16) - len(number))
            if not luhn(number):
                break
        if style == "last4":
            return number[-4:]
        groups = [number[:4], number[4:10], number[10:]] if len(number) == 15 else [number[i:i + 4] for i in range(0, 16, 4)]
        return self.pick([" ", " ", "", "-"]).join(groups)

    def v_cvv(self):
        return self.digits(3)

    def v_iban(self):
        while True:
            value = self.pick(["DE"] * 3 + ["AT"] if self.de else ["GB", "NL", "DE", "FR"])
            size = {"DE": 18, "AT": 16, "FR": 23}.get(value)
            value += self.digits(2) + (self.digits(size) if size else self.pick(["TEST", "DEMO"])
                                       + self.digits(14 if value == "GB" else 10))
            if not iban_valid(value):
                break
        return " ".join(value[i:i + 4] for i in range(0, len(value), 4)) if self.rng.random() < 0.7 else value

    def v_account(self, style=None):
        if style == "sort":
            return "00-" + self.digits(2) + "-" + self.digits(2)
        return self.pick([self.digits(8), self.digits(10), self.digits(4) + " " + self.digits(4), self.digits(12)])

    def v_birthdate(self):
        day, month, year = self.rng.randint(1, 28), self.rng.randint(1, 12), self.rng.randint(1938, 2008)
        if self.de:
            return self.pick([f"{day:02d}.{month:02d}.{year}", f"{day}. {MONTHS_DE[month - 1]} {year}", f"{day}.{month}.{year}"])
        return self.pick([f"{day} {MONTHS[month - 1]} {year}", f"{month:02d}/{day:02d}/{year}", f"{year}-{month:02d}-{day:02d}",
                          f"{MONTHS[month - 1][:3]} {day}, {year}", f"{day:02d}/{month:02d}/{year}"])

    def v_gov_id(self, style=None):
        if style == "passport":
            return self.pick([self.pick("CFGXZ") + self.chars("0123456789CFGHJKLMNPRTVWXYZ", 7) + self.digits(1),
                              self.digits(9), self.pick("XZ") + self.digits(7)])
        if style == "ssn":
            return self.pick(["000", "666"]) + "-" + self.digits(2) + "-" + self.digits(4)
        if style == "tax":
            return self.pick(["0" + self.digits(10), f"00 {self.digits(3)} {self.digits(3)} {self.digits(3)}",
                              f"00/{self.digits(3)}/{self.digits(5)}"])
        if self.de:
            return self.pick([self.pick(string.ascii_uppercase) + self.digits(9), "0" + self.digits(10),
                              "00 " + " ".join(self.digits(3) for _ in range(3))])
        return self.pick([f"000-{self.digits(2)}-{self.digits(4)}", f"666-{self.digits(2)}-{self.digits(4)}",
                          "QQ " + " ".join(self.digits(2) for _ in range(3)) + " " + self.pick("ABCD"),
                          self.pick("XZ") + self.digits(8), self.digits(3) + " " + self.digits(3) + " " + self.digits(4)])

    def v_ip(self):
        """Addresses reserved for documentation, with a separate block for each split."""
        if self.rng.random() < 0.2:
            block = {"train": "2001:db8:1", "dev": "2001:db8:2", "test": "2001:db8:3"}[self.split]
            return f"{block}::{self.rng.randrange(1, 65535):x}:{self.rng.randrange(1, 65535):x}"
        block = {"train": self.pick(["192.0.2", "198.51.100"]), "dev": "203.0.113", "test": "203.0.113"}[self.split]
        low, high = {"train": (1, 254), "dev": (1, 90), "test": (91, 254)}[self.split]
        return f"{block}.{self.rng.randint(low, high)}"

    def v_customer_id(self):
        return self.pick([self.digits(4).replace("0", "3") + self.digits(4), "C-" + self.digits(6), "KD-" + self.digits(6),
                          "CUST" + self.digits(7), f"{self.digits(3)}-{self.digits(3)}-{self.digits(3)}", "K" + self.digits(8)])

    def v_license_plate(self):
        letters = lambda n: self.chars("ABCDEFGHJKLMNPRSTUVWXYZ", n)
        if self.de:
            return self.pick([f"{letters(self.rng.randint(1, 3))}-{letters(self.rng.randint(1, 2))} {self.rng.randint(1, 9999)}",
                              f"{letters(2)} {letters(2)} {self.rng.randint(10, 999)}"])
        return self.pick([f"{letters(2)}{self.digits(2)} {letters(3)}", f"{letters(3)}-{self.digits(4)}",
                          f"{self.digits(1)}{letters(3)}{self.digits(3)}", f"{letters(3)} {self.digits(3)}"])

    def v_private_key(self, style=None):
        lines = [self.chars(ALNUM + "+/", 64) for _ in range(self.rng.randint(2, 4))]
        lines.append(self.chars(ALNUM + "+/", 20, 50) + self.pick(["", "=", "=="]))
        return ("\\n" if style == "inline" else "\n").join(lines)

    # Public values. These stay visible, and several look like secrets on purpose.

    def v_num(self): return str(self.rng.randint(2, 40) if self.rng.random() < 0.85 else self.rng.randint(41, 400))
    def v_digit(self): return str(self.rng.randint(1, 9))
    def v_two_digits(self): return self.digits(2)
    def v_id(self): return self.pick("123456789") + self.digits(self.rng.randint(5, 10))
    def v_port(self): return self.pick(["8443", "4443", "8080", "10443"])
    def v_sha(self): return self.chars("0123456789abcdef", self.pick([7, 7, 8, 10]))
    def v_sha_long(self): return self.chars("0123456789abcdef", self.pick([40, 64]))
    def v_fingerprint(self): return self.chars(ALNUM + "+/", 43)
    def v_version4(self): return ".".join(str(self.rng.randint(0, 40)) for _ in range(3)) + f".{self.rng.randint(300, 9999)}"
    def v_uuid(self): return self.v_api_key("uuid")
    def v_sha256(self): return self.chars("0123456789abcdef", 64)
    def v_md5(self): return self.chars("0123456789abcdef", 32)
    def v_ssh_key(self): return "AAAAB3NzaC1yc2EAAAADAQAB" + self.chars(ALNUM + "+/", 90, 150)
    def v_public_key(self, style=None): return self.v_private_key(style)
    def v_masked(self): return self.pick(["••••••••", "••••••••••••", "********", "●●●●●●", "**********", "∙∙∙∙∙∙∙∙"])
    def v_placeholder(self): return self.pick(["<token>", "YOUR_TOKEN", "${TOKEN}", "$TOKEN", "xxxxxxxx", "<your-token-here>"])
    def v_project(self): return self.pick(PROJECTS) + self.pick(["", "", "-web", "-core", "-2"])
    def v_company(self): return self.pick(COMPANIES_DE if self.de else COMPANIES)
    def v_percent(self): return f"{self.rng.randint(1, 99)}{self.pick([' %', ' %', '%']) if self.de else '%'}"

    def v_local_ip(self):
        return self.pick(["127.0.0.1", "0.0.0.0", f"10.{self.rng.randint(0, 99)}.{self.rng.randint(0, 99)}.{self.rng.randint(1, 99)}",
                          f"192.168.{self.rng.randint(0, 9)}.{self.rng.randint(1, 254)}", f"172.16.0.{self.rng.randint(1, 254)}"])

    def v_big(self):
        value = int(10 ** self.rng.uniform(3, 6.5))
        return self.pick([str(value), f"{value:,}".replace(",", "." if self.de else ",")])

    def v_version(self):
        parts = [self.rng.randint(0, 24), self.rng.randint(0, 30), self.rng.randint(0, 40)]
        return self.pick(["", "v"]) + ".".join(map(str, parts)) + self.pick(["", "", "", "-rc.1", "-beta"])

    def v_build(self):
        return self.pick([self.digits(6), f"2026.{self.rng.randint(1, 12)}.{self.digits(3)}", "b" + self.digits(5)])

    def v_ticket(self):
        return self.pick([f"{self.pick(['OPS', 'WEB', 'CORE', 'PAY'])}-{self.rng.randint(10, 9999)}",
                          f"#{self.rng.randint(1000, 999999)}", f"INV-2026-{self.digits(4)}",
                          self.pick(["RE", "NO", "DX"]) + self.digits(7)])

    def v_branch(self):
        return self.pick(["main", "develop", f"release/{self.rng.randint(1, 20)}.{self.rng.randint(0, 9)}",
                          f"fix/{self.pick(PROJECTS)}-login", f"feature/{self.pick(['session-refresh', 'token-cache', 'dark-mode'])}"])

    def v_host(self):
        name = self.pick(PROJECTS)
        return self.pick([f"{name}.example", f"app.{name}.example", f"{name}.test", f"{name}-staging.example.com", f"{name}.example.org"])

    def v_city(self):
        real, made_up = (CITIES_DE, TOWNS_DE) if self.de else (CITIES, TOWNS)
        return self.pick(real if self.rng.random() < 0.6 else made_up)

    def v_date(self):
        day, month, year = self.rng.randint(1, 28), self.rng.randint(1, 12), self.pick([2025, 2026, 2026, 2027])
        if self.de:
            return [f"{day:02d}.{month:02d}.{year}", f"{day}. {MONTHS_DE[month - 1]} {year}", f"{day}. {MONTHS_DE[month - 1]}",
                    f"{day:02d}.{month:02d}.", f"{year}-{month:02d}-{day:02d}"][self.date_style]
        return [f"{day} {MONTHS[month - 1]} {year}", f"{MONTHS[month - 1][:3]} {day}", f"{year}-{month:02d}-{day:02d}",
                f"{month:02d}/{day:02d}/{year}", f"{MONTHS[month - 1][:3]} {day}, {year}"][self.date_style]

    def v_month_year(self):
        month, year = self.rng.randint(1, 12), self.rng.randint(2026, 2031)
        return self.pick([f"{month:02d}/{year % 100}", f"{(MONTHS_DE if self.de else MONTHS)[month - 1]} {year}"])

    def v_time(self):
        hour, minute = self.rng.randint(0, 23), self.rng.randint(0, 59)
        if self.time_style == 2:
            return f"{hour:02d}:{minute:02d}:{self.rng.randint(0, 59):02d}"
        if self.de or self.time_style == 0:
            return f"{hour:02d}:{minute:02d}"
        return f"{hour % 12 or 12}:{minute:02d} {'PM' if hour > 11 else 'AM'}"

    def v_duration(self):
        value = self.rng.randint(2, 950)
        if self.technical:
            return self.pick([f"{value} ms", f"{value}ms", f"{value / 100:.2f} s"])
        return self.pick([f"{self.rng.randint(1, 59)} min", f"{self.rng.randint(1, 9)}m {self.rng.randint(1, 59)}s",
                          f"{self.rng.randint(1, 3)}:{self.rng.randint(0, 59):02d} h"])

    def v_size(self):
        return f"{self.rng.randint(10, 9999) / 10:.1f} {'kB' if self.technical else self.pick(['MB', 'GB'])}".replace(".", "," if self.de else ".")

    def v_price(self):
        amount = f"{self.rng.randint(300, 900000) / 100:,.2f}"
        if self.de:
            return amount.translate(str.maketrans(",.", ".,")) + " €"
        return self.currency + amount
