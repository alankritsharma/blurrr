"""Round three: wording from three public sources, around our own fictional values.

Only the words come from the sources. Every private value in them is replaced by a slot and filled from
`values_v3.py`, so labels stay exact and no real-looking key or address is kept. Rounds one and two stay
byte-identical. Each row names its `part` and `origin`, so a source can be left out or credited.

The sources are not in the repository. The guide lists the download commands, and the hashes below must match.
"""
import ast
from collections import Counter, defaultdict
import hashlib
import json
import random
import re

import pyarrow.parquet as parquet

from generate_v3 import ROOT, SLOT, fill, layout, write
from values_v3 import SPLITS, Values

SEED = 2614
CACHE = ROOT.parents[1] / ".cache" / "round3"
SOURCES = {
    "gitlab/gitlab.po": "897c231d4dab15820d4a17506963133614299861afa4d616aebcc6add10e7dc2",
    "gretel/train.parquet": "93169003eaa23d0499dbbe26794514216af22bc1bbee71b7b1e1f23edca5ce79",
    "code-pii/sample.jsonl": "3238e3532a3156c3b8a2c596fab3184aa6959efb6880e76df753fc724157500a",
}
# Rows here must not appear in our data, because models are scored on them.
EVALUATION = ("v1/data/test", "v2/data/test", "v2/data/dev", "v2/data/nemotron-fresh", "v2/data/documents-dev", "shared/data/nemotron",
              "shared/data/screenleak")
# Rows from interface text, documents and code.
SIZES = {"train": (4200, 1200, 600), "dev": (260, 90, 50), "test": (520, 180, 100)}
# The largest share of rows that may contain each common type. "plain" rows contain no slot at all.
LIMITS = {
    "documents": dict.fromkeys(("birthdate", "gov_id", "person", "email", "address", "phone"), 0.35),
    "code": {"api_key": 0.25, "email": 0.15, "private_key": 0.15, "~public_key": 0.12, "plain": 0.3},
}
CLEAN_SHARE = 0.6        # Of interface rows. Wrongly blurring harmless text is v2's largest problem.
GERMAN_SHARE = 0.5
# Real vendor key formats, which would trip secret scanners.
VENDORS = re.compile(r"\b(?:gh[pousr]_|github_pat_|glpat-|[sr]k_(?:live|test)_|AKIA|ASIA|AIza|xox[abprs]-|sk-(?:ant|proj)|"
                     r"dop_v1_|npm_\w{20})|hooks\.slack", re.I)

# Interface text is split by product area, documents by industry and code by language.
AREAS = {
    "dev": """JiraService DastProfiles IdentityVerification GoogleArtifactRegistry Trial Microsoft MlExperimentTracking
        AuditLogs Pipeline Job StatusCheck DuoSlack CiCatalog MergeChecks""",
    "test": """Profiles ServiceDesk HarborIntegration AuditStreams Runners TwoFactorAuth ContinuousDeployment AbuseReport
        SlackIntegration SemanticSearch Tracing Iterations DeployTokens RepositoriesAnalytics Onboarding Observability
        SecurityInventory PackageRegistry BillingPlans UsageQuota ObservabilityLogs PipelineSchedules AlertSettings
        ProjectQualitySummary Members Crm""",
}
# Areas about other companies' AI products.
SKIPPED_AREAS = {"AgentArtifacts", "AiGovernance", "SecurityConfiguration"}
INDUSTRIES = {"dev": "education marine manufacturing aviation", "test": """travel-hospitality insurance human-resources
        telecommunications real-estate supply-chain agriculture-food-services"""}
LANGUAGES = {"dev": "Ruby GO PowerShell Shell Scala", "test": "Python C++ Rust"}


def owner(groups, name):
    return next((split for split, names in groups.items() if name in names.split()), "train")


def check_sources():
    for name, expected in SOURCES.items():
        with (CACHE / name).open("rb") as stream:
            assert hashlib.file_digest(stream, "sha256").hexdigest() == expected, f"Unexpected {name}"


# Interface text

MARKUP = re.compile(r"%\{\w*(?:start|end|open|close)\w*\}", re.I)
PLACEHOLDER = re.compile(r"%\{(\w+)\}")
# Placeholders whose meaning is clear from their name. A string with any other placeholder is skipped.
FILL = {
    "{{username}}": "username user_username source_username reassign_to_username lock_user_name reassigned_by_username",
    "{{person}}": """author user user_name userName inviter owner reviewer merge_author author_name authorName source_user_name
        reassign_to_name reassigned_by_name recipient_name assigneeName assignee_name reportedUser committer users authors
        humanAuthor reviewer_names project_creator_name""",
    "{{email}}": "email email_address customEmail user_secondary_email",
    "{{ip}}": "ip ips",
    "{{~num}}": """count limit total max number days size_limit user_count userCount seats months hours minutes percentage
        free_user_limit min current approvals_count""",
    "{{~date}}": "date start_date end_date due_date created_date expires_at expiry_date startDate endDate dueDate authoredDate",
    "{{~time}}": "time",
    "{{~version}}": "version current_version",
    "{{~branch}}": "branch source_branch target_branch branchName branch_name ref sourceBranch targetBranch",
    "{{~project}}": """project project_name projectName group group_name groupName namespace namespace_name workspace
        environment environmentName project_or_group_name resource_name""",
    "{{~size}}": "size",
    "{{~duration}}": "duration",
    "{{~host}}": "host hostname",
}
FILL = {name: slot for slot, names in FILL.items() for name in names.split()}
# Examples of keys, addresses and long numbers inside a message would be unlabeled secrets.
UNSAFE = re.compile(r"[@<>\\{}]|https?:|www\.|\d{1,3}(?:\.\d{1,3}){3}|::|arn:|\d{6,}|%[a-z]|:\w+:|"
                    r"\b(?=\w*\d)(?=\w*[A-Za-z])\w{12,}\b|\b(?=[a-f]*\d)[\da-f]{10,}\b", re.I)


def prepare(text):
    """One message as a screen line, or None when it cannot be shown safely."""
    text = MARKUP.sub("", text)
    text = re.sub(r"\[([^\]]+)\]\([^)]*\)", r"\1", text).replace("**", "").replace("`", "").strip()
    names = PLACEHOLDER.findall(text)
    if any(name not in FILL for name in names):
        return None
    if UNSAFE.search(PLACEHOLDER.sub(" ", text)) or VENDORS.search(text) or not 2 < len(text) <= 150:
        return None
    return re.sub(r"\s+", " ", PLACEHOLDER.sub(lambda m: FILL[m[1]], text))


def read_fields():
    fields = {}
    for line in (ROOT / "screens" / "round3" / "gitlab-fields.txt").read_text().splitlines():
        if line and not line.startswith("#"):
            slot, names = line.split(" = ", 1)
            fields.update({name.strip().casefold(): slot for name in names.split("|")})
    return fields


def read_messages():
    """Per split and area: the lines, and the field names that take a value, in both languages."""
    entry = re.compile(r'^(msgid|msgstr)(?:\[0\])? ((?:"(?:[^"\\]|\\.)*"\s*)+)', re.M)
    fields, areas, found = read_fields(), defaultdict(list), set()
    for block in (CACHE / "gitlab" / "gitlab.po").read_text().split("\n\n")[1:]:
        parts = {m[1]: "".join(json.loads(s) for s in re.findall(r'"(?:[^"\\]|\\.)*"', m[2])) for m in entry.finditer(block)}
        if not parts.get("msgid") or "msgid_plural" in block:
            continue
        area, _, english = parts["msgid"].rpartition("|")
        if area in SKIPPED_AREAS or "Compliance integration" in english:
            continue
        name = english.strip().rstrip(":").casefold()
        slot = fields.get(name)
        found |= {name} if slot else set()
        areas[area if re.fullmatch(r"\w+", area) else ""].append((slot, english, parts.get("msgstr", "")))
    assert not fields.keys() - found, ("not in GitLab", fields.keys() - found)
    result = {split: defaultdict(lambda: defaultdict(list)) for split in SPLITS}
    for area, messages in areas.items():
        split = owner(AREAS, area)
        if split == "train" and len(messages) < 8:
            area = ""        # Areas this small join the general ones.
        for slot, english, german in messages:
            for lang, text in (("en", english), ("de", german)):
                line = prepare(text)
                if not line:
                    continue
                if slot:
                    kind, line = "public" if "{{~" in slot and "{{link" not in slot else "private", f"{line.rstrip(':')}   {slot}"
                    result[split][area][lang, kind + "-field"].append(line)
                else:
                    private = any(not m[1] for m in SLOT.finditer(line))
                    result[split][area][lang, "private-line" if private else "line"].append(line)
    drop_repeats(result)
    return result


def phrases(line):
    """The wording of a line. Labels of one or two words, like Status, may appear in every split."""
    words = re.findall(r"[^\W\d_]+", SLOT.sub(" ", line).casefold())
    return " ".join(words) if len(words) > 2 else None


def drop_repeats(result):
    seen = set()
    for split in SPLITS:
        lines = [group for area in result[split].values() for group in area.values()]
        for group in lines:
            group[:] = [line for line in dict.fromkeys(group) if phrases(line) not in seen]
        seen |= {phrases(line) for group in lines for line in group} - {None}


def interface_screen(split, areas, rng, private):
    lang = "de" if rng.random() < GERMAN_SHARE else "en"
    names = [name for name in areas if name and len(areas[name][lang, "line"]) > 3]
    # A quarter of training rows use the general messages, which outnumber every single area.
    area = "" if split == "train" and rng.random() < 0.25 else rng.choices(names, [len(areas[n][lang, "line"]) ** 0.5 for n in names])[0]

    def pick(kind):
        own = areas[area][lang, kind]
        # Few areas have fields of their own, so most rows borrow one from the same split.
        return rng.choice(own if own and rng.random() < 0.7 else pools[lang, kind] or areas[area][lang, "line"])
    pools = defaultdict(list)
    for group in areas.values():
        for key, lines in group.items():
            pools[key] += lines
    lines = []
    for _ in range(rng.choice([1, 1, 2, 2, 3, 3] if private else [0])):
        lines.append(pick("private-field" if rng.random() < 0.8 else "private-line"))
    for _ in range(rng.choice([0, 1, 2, 3, 4] if private else [1, 1, 2, 3, 4, 5, 6])):
        lines.append(pick("public-field") if rng.random() < 0.3 else pick("line"))
    if not private and rng.random() < 0.15:
        lines.append(re.sub(r"   .*", "   " + rng.choice(["{{~masked}}", "{{~placeholder}}"]), pick("private-field")))
    rng.shuffle(lines)
    return dict(app="gitlab-" + (area or "general").lower(), lang=lang, lines=list(dict.fromkeys(lines)))


# Documents

ENTITY = {
    "name": "{{person}}", "first_name": "{{person:first}}", "last_name": "{{person:last}}", "email": "{{email}}",
    "phone_number": "{{phone}}", "street_address": "{{address}}", "address": "{{address}}", "customer_id": "{{customer_id}}",
    "license_plate": "{{license_plate}}", "ssn": "{{gov_id:ssn}}", "national_id": "{{gov_id}}", "tax_id": "{{gov_id:tax}}",
    "date_of_birth": "{{birthdate}}", "credit_card_number": "{{card}}", "account_number": "{{account}}", "user_name": "{{username}}",
    "password": "{{password}}", "api_key": "{{api_key}}", "ipv4": "{{ip}}", "ipv6": "{{ip}}", "cvv": "{{cvv}}", "pin": "{{otp:pin}}",
    "date": "{{~date}}", "time": "{{~time}}", "date_time": "{{~date}} {{~time}}", "company_name": "{{~company}}", "city": "{{~city}}",
}
# The words before a value must agree with its type. The source has wrong labels, such as a founding date marked as a birth date.
CUE = {
    "birthdate": r"birth|\bborn\b|\bdob\b", "customer_id": r"customer|client|\bcid\b|passenger|member|subscriber|policyholder",
    "license_plate": r"plate|registration", "gov_id": r"\bssn|social security|national id|\btax\b|\btin\b", "account": r"\bacc(?:oun)?t",
    "username": r"user|login", "password": r"passw|passphrase", "api_key": r"\bkey\b|token", "card": r"\bcard\b|\bcc\b", "cvv": r"cvv|cvc",
    "otp": r"\bpin\b", "ip": r"\bip(?:v\d)?\b|server|host|address",
    "phone": r"phone|\btel|mobile|\bcell|\bcall|contact|\bfax|reach|\bat\b|\bor\b",
}
CONFLICT = {
    "customer_id": r"order|invoice|track|ticket|product|batch|shipment|serial|employee|medical|e-?mail",
    "person": r"company|product|vessel|ship name|bank|brand|project|organi[sz]ation|vendor|supplier|store|hospital",
    "~date": r"address|name|phone|birth|born|\bdob\b|ssn|number", "account": r"e-?mail|name|user|user ?id", "address": r"e-?mail|\bip\b|name|\bid\b",
    "phone": r"\bid\b|e-?mail\W*$", "email": r"\bid\b|phone\W*$",
    "birthdate": r"issue|expir|founded|establish", "password": r"user", "username": r"passw",
}
LEFTOVER = re.compile(r"\d{5,}|\b(?=[\w-]*\d)(?=[\w-]*[A-Za-z])[\w-]{6,}\b|@|https?:|www\.|\d{1,4}[-./]\d{1,2}[-./]\d{1,4}|\d{3}[ -]\d{2,}|"
                      r"\b(?:name|by|contact|patient|driver|address|signature|signed|sincerely|regards|attn|dear)\W*[:,]\s*(?!\{\{)\S|"
                      r"\b(?:mr|mrs|ms|dr|prof|judge)\.? (?!\{\{)|\$2[aby]?\$|"
                      # A field that should hold a private value must hold a slot or an obvious blank.
                      r"(?:user(?:_?name|_?id)?|login|handle|nickname|pass(?:word|wd|code)?(?:_?hash)?|token|secret|key)[\"']?\s*[:=]\s*[\"']?(?![\s\"'\[{<(])", re.I)
NAMES_IN_A_ROW = re.compile(r"\{\{person:first\}\}(?:(?: [A-Z]\.)? \{\{person:first\}\})*(?: [A-Z]\.)? \{\{person:last\}\}")


def words(text):
    """Lowercase words, with names like firstName or first_name taken apart."""
    return re.findall(r"[^\W\d_]{3,}", re.sub(r"(?<=[a-z])(?=[A-Z])", " ", text).casefold())


def slot_names(text):
    return [m[1] + m[2] for m in SLOT.finditer(text)]


def cues_agree(text):
    last = 0
    for match in SLOT.finditer(text):
        name = match[1] + match[2]
        clause = text[max(last, text.rfind("\n", 0, match.start()) + 1):match.start()]
        if name in CUE and not re.search(CUE[name], clause, re.I) or name in CONFLICT and re.search(CONFLICT[name], clause, re.I):
            return False
        last = match.end()
    return True


def read_documents():
    rows = parquet.read_table(CACHE / "gretel" / "train.parquet").to_pylist()
    # Names the source uses, minus those that are also everyday words. One left in a text would be unlabeled.
    everyday, found, parsed = Counter(), set(), []
    for row in rows:
        entities = [(e["entity"], e["types"][0]) for e in ast.literal_eval(row["entities"])]
        rest = row["text"]
        for value, kind in entities:
            rest = rest.replace(value, " ")
            if kind in ("name", "first_name", "last_name"):
                found |= set(re.findall(r"[^\W\d_]{3,}", value.casefold()))
        everyday.update(set(re.findall(r"\b[a-z]{3,}\b", rest)))
        parsed.append((row, entities))
    names = {name for name in found if everyday[name] < 5} | {"john", "jane", "doe", "smith", "alice", "bob"}
    result = {split: [] for split in SPLITS}
    for row, entities in parsed:
        text = row["text"]
        if any(kind not in ENTITY for _, kind in entities) or "{{" in text or VENDORS.search(text):
            continue
        for value, kind in sorted(entities, key=lambda e: -len(e[0])):
            text = text.replace(value.strip(), ENTITY[kind], 1)
        text = NAMES_IN_A_ROW.sub("{{person}}", text)
        # A page shows the formatting, not the Markdown marks.
        text = re.sub(r"\*\*|`|^#+ *|^[-*] +|(?<=\W)[<>]|[<>](?=\W|$)", "", text, flags=re.M)
        text = re.sub(r"\n{3,}", "\n\n", re.sub(r"[ \t]+$", "", text, flags=re.M)).strip()
        rest = SLOT.sub(" ", text)
        if not 30 <= len(rest) <= 420 or LEFTOVER.search(SLOT.sub("{{}}", text)) or not cues_agree(text):
            continue
        if names & set(words(rest)) or re.search(r"\}\}\w|\w\{\{|\}\}\{\{|\"\n\"", text):
            continue
        result[owner(INDUSTRIES, row["domain"])].append(dict(app="doc-" + row["domain"], lang="en", skeleton=text,
                                                             screen="gretel-" + row["uid"][:12], origin="gretel:" + row["uid"]))
    return result, names


# Code

SECRET_WORD = re.compile(r"pass|pwd|secret|token|key|auth|credential|salt|bearer|basic|login|user|mail|name|author|owner|assignee|review|maintain|"
                         r"contact|ask|://|BEGIN", re.I)
CODE_LEFTOVER = re.compile(r"@|EXAMPLEKEY|https?:|www\.|copyright|\(c\)|licen[sc]e|author|maintain|contributor|written by|created by|modified by|"
                           r"\b(?=\w*\d)(?=\w*[A-Za-z])\w{16,}\b|\d{7,}|\d{1,3}(?:\.\d{1,3}){3}|passw\w*\W+[\"'][^\"']+[\"']|BEGIN|\{\{", re.I)


def pem(value, slot):
    """Keep the header and footer, which are public, around a new body on one line or several."""
    kind = re.search(r"-----BEGIN ([A-Z ]+)-----", value)
    if not kind:
        return None
    inline = "\\n" in value
    line = "\\n" if inline else "\n"
    return f"-----BEGIN {kind[1]}-----{line}{{{{{slot}{':inline' if inline else ''}}}}}{line}-----END {kind[1]}-----"


def code_slot(span, private):
    kind, label, context, value = span["value_type"], span["label"], span["context"], span["value"]
    if kind in ("pem_private_key", "public_key_pem"):
        return pem(value, "private_key" if private else "~public_key")
    if not private:
        # Sample addresses are still email addresses, so our rules hide them.
        fixed = {"example_email": "{{email}}", "sha1_git_sha": "{{~sha_long}}", "sha256_hash": "{{~sha256}}", "md5_hash": "{{~md5}}",
                 "uuid": "{{~uuid}}"}
        if kind == "ssh_public_key":
            return "ssh-rsa {{~ssh_key}}" if value.startswith("ssh-rsa ") else None
        return fixed.get(kind) or (None if VENDORS.search(value) else value)
    if kind == "slack_webhook":
        return None
    if label == "person_name":
        return {"full_name": "{{person}}", "first_name": "{{person:first}}", "last_name": "{{person:last}}"}.get(kind)
    if label in ("email", "username"):
        return "{{" + label + "}}"
    if context == "url_credential":
        return "{{connection}}"
    if label == "password":
        return "{{password:safe}}"
    if kind == "basic_auth_b64":
        return "{{bearer:basic}}"
    if context == "auth_header":
        return "{{bearer:jwt}}" if kind == "jwt" else "{{bearer:opaque}}"
    return "{{api_key:hex}}" if "hex" in kind else "{{api_key}}"


def read_code(names):
    files = [json.loads(line) for line in (CACHE / "code-pii" / "sample.jsonl").open()]
    splits = defaultdict(set)
    for file in files:
        splits[file["repo"]].add(owner(LANGUAGES, file["language"]))
    result = {split: [] for split in SPLITS}
    for file in files:
        # Files from one repository stay in one split.
        if len(splits[file["repo"]]) > 1:
            continue
        text, pieces, cursor, broken = file["text"], [], 0, set()
        marks = sorted([(s["start"], s["end"], s, True) for s in file["spans"]] +
                       [(s["start"], s["end"], s, False) for s in file["hard_negatives"]], key=lambda m: m[:2])
        skeleton, anchors = "", []
        for start, end, span, private in marks:
            if start < cursor:
                continue
            slot = code_slot(span, private)
            skeleton += text[cursor:start]
            if slot is None:
                slot = "@@"          # Any window that touches this is dropped.
            anchors.append((len(skeleton), len(skeleton) + len(slot)))
            skeleton += slot
            cursor = end
        skeleton += text[cursor:]
        lines, offsets, at = skeleton.split("\n"), [], 0
        for line in lines:
            offsets.append(at)
            at += len(line) + 1
        safe = [bool(len(line) <= 170 and not CODE_LEFTOVER.search(SLOT.sub(" ", re.sub(r"-----(?:BEGIN|END) [A-Z ]+-----", " ", line)))
                     and not names & set(words(SLOT.sub(" ", line))) and not VENDORS.search(line)
                     and not re.search(r"[^\x00-\u024f\u2000-\u2bff]", line)) for line in lines]
        windows = {}
        for start, end in anchors:
            first = max(i for i, at in enumerate(offsets) if at <= start)
            last = max(i for i, at in enumerate(offsets) if at < end)
            if not all(safe[first:last + 1]) or not SECRET_WORD.search(lines[first]) and "{{~" not in lines[first]:
                continue
            for before, after in ((0, 0), (1, 1), (2, 1), (0, 3), (3, 2)):
                low, high = first, last
                while low > first - before and low and safe[low - 1]:
                    low -= 1
                while high < last + after and high + 1 < len(lines) and safe[high + 1]:
                    high += 1
                windows[low, high] = None
        # Ordinary code with nothing private in it.
        for low in range(0, len(lines) - 5, 9):
            if all(safe[low:low + 5]) and not SLOT.search("\n".join(lines[low:low + 5])):
                windows[low, low + 4] = None
        for low, high in windows:
            block = lines[low:high + 1]
            while block and not block[0].strip():
                block.pop(0)
            indent = min((len(line) - len(line.lstrip()) for line in block if line.strip()), default=0)
            body = "\n".join(line[indent:].rstrip() for line in block).strip()
            if 12 <= len(body) <= 700 and len(re.findall(r"[^\W\d_]", SLOT.sub("", body))) >= 4 and not re.search(r"\}\}\{\{", body):
                result[owner(LANGUAGES, file["language"])].append(dict(
                    app="code-" + file["language"].lower(), lang="en", skeleton=body, screen="code-" + file["id"].removeprefix("ghcc-"),
                    origin=f"{file['repo']}/{file['path']} ({file['license']})"))
    return result


class Split:
    def __init__(self, name, used, texts):
        self.name, self.used, self.texts, self.rows = name, used, texts, []
        self.rng = random.Random(f"{SEED}-{name}")
        self.values = Values(self.rng, name)

    def add(self, skeleton, technical, **fields):
        self.values.new_row(fields["lang"], technical)
        text, spans = fill(skeleton, self.values)
        if text is None or text != text.strip() or text.casefold() in self.texts:
            return False
        private = {s["value"].casefold() for s in spans if len(s["value"]) > 8}
        if any(self.used.get(value, self.name) != self.name for value in private):
            return False
        self.texts.add(text.casefold())
        self.used.update(dict.fromkeys(private, self.name))
        self.rows.append(dict(id=f"v3r3-{self.name}-{len(self.rows)}", **fields, text=text, spans=spans))
        return True

    def interface(self, areas, size):
        clean = count = 0
        while count < size:
            private = clean >= CLEAN_SHARE * size
            screen = interface_screen(self.name, areas, self.rng, private)
            skeleton = layout(screen, self.rng)
            shows = any(not m[1] for m in SLOT.finditer(skeleton))
            if shows != private or len(re.findall(r"[^\W\d_]", SLOT.sub("", skeleton))) < 3:
                continue
            if self.add(skeleton, False, lang=screen["lang"], app=screen["app"], screen=screen["app"], part="interface", origin="gitlab"):
                count += 1
                clean += not private

    def sample(self, part, candidates, size, per_screen):
        """Take each candidate at most once, within the limits for its part."""
        self.rng.shuffle(candidates)
        kinds, screens, count = Counter(), Counter(), 0
        for item in candidates:
            present = set(slot_names(item["skeleton"])) or {"plain"}
            if count == size:
                break
            if screens[item["screen"]] >= per_screen or any(kinds[k] >= LIMITS[part].get(k, 1) * size for k in present):
                continue
            fields = {k: item[k] for k in ("lang", "app", "screen")}
            if self.add(item["skeleton"], part == "code", **fields, part=part, origin=item["origin"]):
                kinds.update(present)
                screens[item["screen"]] += 1
                count += 1
        assert count == size, (self.name, part, count, "of", size, "from", len(candidates))


def main():
    check_sources()
    used, texts = {}, set()      # Shared by all splits and rounds, so nothing repeats.
    for name in EVALUATION:
        for line in (ROOT.parents[1] / f"{name}.jsonl").open():
            row = json.loads(line)
            texts.add((row.get("text") or row["window"]).casefold())
    for split in SPLITS:
        for suffix in ("", "-round2"):
            for line in (ROOT / f"{split}{suffix}.jsonl").open():
                row = json.loads(line)
                texts.add(row["text"].casefold())
                raw = row["text"].encode("utf-16-le")
                for span in row["spans"]:
                    value = raw[2 * span["start"]:2 * span["end"]].decode("utf-16-le").casefold()
                    if len(value) > 8:
                        used[value] = split
    messages = read_messages()
    documents, names = read_documents()
    code = read_code(names)
    for split in SPLITS:
        interface, papers, snippets = SIZES[split]
        data = Split(split, used, texts)
        data.interface(messages[split], interface)
        data.sample("documents", documents[split], papers, per_screen=1)
        data.sample("code", code[split], snippets, per_screen=6)
        write(ROOT / (split + "-round3.jsonl"), data.rows)
        print(split, len(data.rows), "rows,", sum(not r["spans"] for r in data.rows), "clean,", dict(Counter(r["part"] for r in data.rows)),
              dict(Counter(r["lang"] for r in data.rows)), "| candidates:", len(documents[split]), "documents,", len(code[split]), "code")


if __name__ == "__main__":
    main()
