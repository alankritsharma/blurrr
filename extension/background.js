const offscreenUrl = chrome.runtime.getURL("offscreen.html");
let creatingOffscreen;

async function ensureOffscreen() {
  const running = await chrome.runtime.getContexts({
    contextTypes: ["OFFSCREEN_DOCUMENT"],
    documentUrls: [offscreenUrl],
  });
  if (running.length) return;
  if (!creatingOffscreen) {
    creatingOffscreen = chrome.offscreen.createDocument({
      url: "offscreen.html",
      reasons: ["WORKERS"],
      justification: "Run the packaged local text detector in a module worker.",
    }).finally(() => { creatingOffscreen = undefined; });
  }
  await creatingOffscreen;
}

function registerMenus() {
  chrome.contextMenus.removeAll(() => {
    const parentId = "blurrr-menu";
    chrome.contextMenus.create({ id: parentId, title: "blurrr", contexts: ["all"] });
    chrome.contextMenus.create({ id: "blurrr-hide", parentId, title: "Hide selection or element", contexts: ["all"] });
    chrome.contextMenus.create({ id: "blurrr-show", parentId, title: "Show for 5 seconds", contexts: ["all"] });
    chrome.contextMenus.create({ id: "blurrr-auto", parentId, title: "Restore automatic masking", contexts: ["all"] });
    chrome.contextMenus.create({ id: "blurrr-emergency", parentId, title: "Toggle emergency cover", contexts: ["all"] });
  });
}

async function handleMenuClick(info, tab) {
  if (!tab?.id || !["blurrr-hide", "blurrr-show", "blurrr-auto", "blurrr-emergency"].includes(info.menuItemId)) return;
  const message = {
    target: "blurrr-page",
    action: info.menuItemId.slice("blurrr-".length),
    selection: Boolean(info.selectionText),
  };
  try {
    await chrome.tabs.sendMessage(tab.id, message, { frameId: 0 });
  } catch {
    // The popup or a keyboard shortcut grants activeTab on an ordinary webpage.
    if (message.action !== "emergency") return;
    try {
      await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["content.js"] });
      await chrome.tabs.sendMessage(tab.id, message, { frameId: 0 });
    } catch {
      // Chrome-owned pages cannot be covered.
    }
  }
}

chrome.runtime.onInstalled.addListener(registerMenus);
chrome.contextMenus.onClicked.addListener(handleMenuClick);
chrome.commands.onCommand.addListener(async (command, tab) => {
  if (command !== "blurrr-emergency") return;
  if (!tab?.id) [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  await handleMenuClick({ menuItemId: command }, tab);
});

chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (message?.target !== "blurrr-background" || message.action !== "infer" || !sender.tab || sender.frameId !== 0) return;
  if (!["small", "medium", "large"].includes(message.model) ||
      !Array.isArray(message.texts) || message.texts.length > 32 ||
      !message.texts.every((item) => typeof item === "string" && item.length <= 2048)) {
    reply({ error: "Invalid detection request." });
    return;
  }
  void (async () => {
    try {
      await ensureOffscreen();
      reply(await chrome.runtime.sendMessage({ target: "blurrr-detector", model: message.model, texts: message.texts }));
    } catch {
      reply({ error: "The local detector could not start." });
    }
  })();
  return true;
});
