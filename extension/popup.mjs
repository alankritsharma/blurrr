const controls = {
  status: document.querySelector("#status"),
  count: document.querySelector("#count"),
  categories: document.querySelector("#categories"),
  model: document.querySelector("#model"),
  toggle: document.querySelector("#toggle"),
  emergency: document.querySelector("#emergency"),
  emergencyLabel: document.querySelector("#emergency-label"),
};

const names = {
  password: "Passwords", otp: "One-time codes", key: "Keys & tokens", link: "Links",
  person: "Names", contact: "Contact", address: "Addresses", number: "Numbers",
  birthdate: "Birth dates", sensitive: "Sensitive text", embedded: "Embedded content", manual: "Manual",
};

const phases = {
  off: "Redaction is off",
  working: "Scanning this tab",
  active: "Redaction is on",
  error: "Detection failed · pending covers stay on",
  emergency: "Emergency cover is on",
  restricted: "Chrome restricts access to this page",
};

let tabId;
let busy = true;
let preference = "medium";
let status = { enabled: false, emergency: false, model: preference, phase: "off", count: 0, categories: {} };

function render() {
  controls.status.textContent = phases[status.phase] || phases.off;
  controls.status.dataset.state = status.phase;
  controls.count.textContent = String(status.count);
  controls.categories.replaceChildren(...Object.entries(status.categories).map(([type, count]) => {
    const item = document.createElement("li");
    item.textContent = `${names[type] || names.sensitive} · ${count}`;
    return item;
  }));
  controls.categories.hidden = !controls.categories.children.length;
  controls.model.value = status.enabled ? status.model : preference;
  controls.model.disabled = busy;
  controls.toggle.disabled = busy || status.phase === "restricted";
  controls.toggle.textContent = status.enabled ? "Deactivate" : "Activate on this tab";
  controls.toggle.dataset.enabled = String(status.enabled);
  controls.emergency.disabled = busy || status.phase === "restricted";
  controls.emergency.dataset.active = String(status.emergency);
  controls.emergencyLabel.textContent = status.emergency ? "Remove emergency cover" : "Emergency cover";
}

function send(action) {
  return chrome.tabs.sendMessage(tabId, { target: "blurrr-page", action, model: preference }, { frameId: 0 });
}

async function update(action, inject = false) {
  busy = true;
  render();
  try {
    try {
      status = await send(action);
    } catch (error) {
      if (!inject) throw error;
      await chrome.scripting.executeScript({ target: { tabId }, files: ["content.js"] });
      status = await send(action);
    }
  } catch {
    status = { enabled: false, emergency: false, model: preference, phase: "restricted", count: 0, categories: {} };
  } finally {
    busy = false;
    render();
  }
}

chrome.runtime.onMessage.addListener((message, sender) => {
  if (message?.target !== "blurrr-popup" || sender.tab?.id !== tabId || sender.frameId !== 0) return;
  status = message.status;
  render();
});

controls.toggle.addEventListener("click", () => void update(status.enabled ? "disable" : "enable", !status.enabled));
controls.emergency.addEventListener("click", () => void update("emergency", true));
controls.model.addEventListener("change", async () => {
  preference = controls.model.value;
  await chrome.storage.local.set({ model: preference });
  if (status.enabled) await update("set-model");
});

try {
  const [[tab], stored] = await Promise.all([
    chrome.tabs.query({ active: true, currentWindow: true }),
    chrome.storage.local.get("model"),
  ]);
  if (["small", "medium", "large"].includes(stored.model)) preference = stored.model;
  tabId = tab?.id;
  if (!tabId || tab.url && !/^(?:https?|file):/u.test(tab.url)) {
    status.phase = "restricted";
  } else {
    try { status = await send("status"); } catch { /* The inactive tab has no page controller. */ }
  }
} finally {
  busy = false;
  render();
}
