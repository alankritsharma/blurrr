import { capture, loadAll } from "./store.js";

async function showWaiting() {
  const waiting = (await loadAll()).filter(item => !item.checked).length;
  await chrome.action.setBadgeBackgroundColor({ color: "#2b5c8a" });
  await chrome.action.setBadgeText({ text: waiting ? String(waiting) : "" });
}

// The keyboard shortcut captures without opening the popup, which would close open menus.
chrome.commands.onCommand.addListener(async command => {
  if (command !== "capture") return;
  const { ok } = await capture();
  if (ok) return;
  await chrome.action.setBadgeText({ text: "!" });
  setTimeout(showWaiting, 2000);
});
chrome.storage.onChanged.addListener(showWaiting);
chrome.runtime.onStartup.addListener(showWaiting);
chrome.runtime.onInstalled.addListener(showWaiting);
