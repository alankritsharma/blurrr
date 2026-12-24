import { GOAL, GROUPS, LABELS } from "./labels.mjs";
import { loadAll, remove, save } from "./store.js";

const $ = id => document.getElementById(id);
const view = $("text");
const undo = [];
let items = await loadAll();
let current = items.find(item => !item.checked) ?? items[0];

const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
const say = message => { $("message").textContent = message; $("copies").hidden = true; };

function draw() {
  const checked = items.filter(item => item.checked);
  const apps = new Set(checked.map(item => item.app));
  $("progress").textContent = `${checked.length} of ${GOAL.screens} screens checked, from ${apps.size} of ${GOAL.apps} apps`;
  $("apps").replaceChildren(...[...new Set(items.map(item => item.app))].map(app => new Option(app)));
  $("list").replaceChildren(...items.map(item => {
    const button = document.createElement("button"), app = document.createElement("span"), state = document.createElement("span");
    app.textContent = item.app || "No app name";
    state.textContent = !item.checked ? "To check" : item.spans.length ? plural(item.spans.length, "label") : "Nothing private";
    state.className = item.checked ? "state" : "state waiting";
    button.append(app, state);
    button.setAttribute("aria-current", item === current);
    button.onclick = () => open(item);
    return button;
  }));
  $("empty").hidden = Boolean(current);
  for (const part of [$("fields"), view, $("actions"), $("panel")]) part.hidden = !current;
  if (!current) return;
  if (document.activeElement !== $("app")) $("app").value = current.app;
  if (document.activeElement !== $("lang")) $("lang").value = current.lang;
  const count = current.spans.length;
  $("done").textContent = current.checked ? "Mark as not checked" : count ? `Mark as checked, ${plural(count, "label")}` : "Mark as checked, nothing private";
  $("undo").disabled = !undo.length;
  let cursor = 0;
  view.replaceChildren(...current.spans.flatMap(span => {
    const { name, tone } = LABELS.get(span.label), mark = document.createElement("mark");
    mark.textContent = current.text.slice(span.start, span.end);
    mark.dataset.name = name;
    mark.dataset.tone = tone;
    const before = current.text.slice(cursor, span.start);
    cursor = span.end;
    return [before, mark];
  }), current.text.slice(cursor));
}

function open(item) {
  current = item;
  undo.length = 0;
  view.scrollTop = 0;
  say("");
  draw();
}

async function change(edit) {
  undo.push({ text: current.text, spans: current.spans });
  edit(current);
  draw();
  await save(current);
}

/** The selected text as offsets into the capture, without spaces at either end. */
function selected() {
  const selection = getSelection();
  if (!selection.rangeCount || selection.isCollapsed) return null;
  const range = selection.getRangeAt(0).cloneRange(), all = document.createRange();
  if (!range.intersectsNode(view)) return null;
  all.selectNodeContents(view);
  if (range.compareBoundaryPoints(Range.START_TO_START, all) < 0) range.setStart(view, 0);
  if (range.compareBoundaryPoints(Range.END_TO_END, all) > 0) range.setEnd(view, view.childNodes.length);
  all.setEnd(range.startContainer, range.startOffset);
  const value = range.toString();
  const start = all.toString().length + value.length - value.trimStart().length;
  return value.trim() ? { start, end: start + value.trim().length } : null;
}
const apart = (a, b) => a.end <= b.start || a.start >= b.end;

function addSpans(label, ranges) {
  return change(item => {
    item.spans = [...item.spans.filter(span => ranges.every(range => apart(span, range))),
      ...ranges.map(({ start, end }) => ({ label, start, end }))].sort((a, b) => a.start - b.start);
  });
}

/** Unlabelled copies of a value that stand alone as whole words. */
function copiesOf({ start, end }) {
  const value = current.text.slice(start, end), found = [];
  if (value.length < 4) return found;
  for (let at = current.text.indexOf(value); at >= 0; at = current.text.indexOf(value, at + value.length)) {
    const range = { start: at, end: at + value.length };
    const alone = !/[\p{L}\p{N}]$/u.test(current.text.slice(0, at)) && !/^[\p{L}\p{N}]/u.test(current.text.slice(range.end));
    if (alone && current.spans.every(span => apart(span, range))) found.push(range);
  }
  return found;
}

async function label(id) {
  const range = selected();
  if (!range) return say("Select some text first.");
  await addSpans(id, [range]);
  say("");
  const others = copiesOf(range);
  if (!others.length) return;
  $("copies").hidden = false;
  $("copies").textContent = `Label ${plural(others.length, "other copy").replace("copys", "copies")} too`;
  $("copies").onclick = () => { addSpans(id, others); say(""); };
}

const actions = {
  unlabel() {
    const range = selected();
    if (!range || current.spans.every(span => apart(span, range))) return say("Click a highlighted value first.");
    change(item => { item.spans = item.spans.filter(span => apart(span, range)); });
    say("");
  },
  cut() {
    const range = selected();
    if (!range) return say("Select the text to cut out first.");
    const size = range.end - range.start;
    const move = at => at <= range.start ? at : Math.max(range.start, at - size);
    change(item => {
      item.text = item.text.slice(0, range.start) + item.text.slice(range.end);
      item.spans = item.spans.map(span => ({ ...span, start: move(span.start), end: move(span.end) })).filter(span => span.end > span.start);
    });
    say("");
  },
  undo() {
    if (!undo.length) return;
    Object.assign(current, undo.pop());
    save(current);
    say("");
    draw();
  },
  preview() {
    const on = view.classList.toggle("blurred");
    $("preview").setAttribute("aria-pressed", on);
  },
  async done() {
    if (!current.checked && !current.app.trim()) return say("Give the app a name first.");
    current.checked = !current.checked;
    await save(current);
    if (current.checked) open(items.find(item => !item.checked) ?? current);
    else draw();
  },
  async delete() {
    if (!confirm("Delete this capture? This can't be undone.")) return;
    await remove(current.id);
    const at = items.indexOf(current);
    items.splice(at, 1);
    open(items[at] ?? items[at - 1]);
  },
  export() {
    const ready = items.filter(item => item.checked);
    if (!ready.length) return alert("Mark at least one screen as checked first.");
    const rows = ready.map(({ id, at, app, lang, text, spans }) => JSON.stringify(
      { id, lang, app: app.trim(), screen: id, captured: new Date(at).toISOString().slice(0, 10), source: "real", text, spans }));
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([rows.join("\n") + "\n"], { type: "application/jsonl" }));
    link.download = "real-apps.jsonl";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
  },
  import() { $("file").click(); },
};
for (const [id, run] of Object.entries(actions)) $(id).onclick = run;

$("file").onchange = async () => {
  try {
    const rows = (await $("file").files[0].text()).trim().split("\n").map(line => JSON.parse(line));
    const fresh = rows.filter(row => !items.some(item => item.id === row.id));
    if (rows.some(row => !row.id?.startsWith("real-") || !row.spans.every(span => LABELS.has(span.label)))) throw new Error();
    for (const { id, app, lang, captured, text, spans } of fresh)
      await save({ id, at: Date.parse(captured), app, lang, text, spans, checked: true });
    items = await loadAll();
    open(items.find(item => item.id === current?.id) ?? items[0]);
    alert(`Added ${plural(fresh.length, "screen")}. ${rows.length - fresh.length} already here were left alone.`);
  } catch {
    alert("That file could not be read. Choose a file made by “Export checked screens”.");
  }
  $("file").value = "";
};

for (const field of ["app", "lang"]) $(field).oninput = () => {
  current[field] = field === "lang" ? $(field).value.toLowerCase() : $(field).value;
  save(current);
  draw();
};

$("labels").append(...GROUPS.map(({ name, tone, labels }) => {
  const group = document.createElement("section"), title = document.createElement("h2");
  group.dataset.tone = tone;
  title.textContent = name;
  group.append(title, ...labels.map(([id, text, key]) => {
    const button = document.createElement("button"), hint = document.createElement("kbd");
    hint.textContent = key;
    button.append(text, hint);
    button.onclick = () => label(id);
    return button;
  }));
  return group;
}));
// Clicking a button must not clear the selected text.
for (const part of [$("panel"), $("actions")]) part.addEventListener("mousedown", event => {
  if (event.target.closest("button")) event.preventDefault();
});
view.addEventListener("click", event => {
  if (event.target.tagName === "MARK" && getSelection().isCollapsed) getSelection().selectAllChildren(event.target);
});

const byKey = new Map([...LABELS].map(([id, { key }]) => [key, id]));
addEventListener("keydown", event => {
  if (!current || event.target.tagName === "INPUT") return;
  const key = event.key.toLowerCase();
  if (key === "z") { event.preventDefault(); return actions.undo(); }
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  if (key === " " && !event.target.closest("button, summary")) { event.preventDefault(); actions.preview(); }
  else if (key === "backspace" || key === "delete") actions.unlabel();
  else if (byKey.has(key)) label(byKey.get(key));
});
// A capture made while this page is open joins the list.
chrome.storage.onChanged.addListener(changes => {
  const added = Object.values(changes).filter(({ oldValue, newValue }) => !oldValue && newValue).map(({ newValue }) => newValue)
    .filter(item => !items.some(known => known.id === item.id));
  if (!added.length) return;
  items.push(...added);
  if (current) draw();
  else open(items[0]);
});
draw();
