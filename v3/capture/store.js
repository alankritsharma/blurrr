// Captures live in this browser profile only, one storage entry each.
const PREFIX = "real-";

export async function loadAll() {
  const items = await chrome.storage.local.get(null);
  return Object.entries(items).filter(([id]) => id.startsWith(PREFIX)).map(([, item]) => item).sort((a, b) => a.at - b.at);
}
export const save = item => chrome.storage.local.set({ [item.id]: item });
export const remove = id => chrome.storage.local.remove(id);

/** Read the active tab and store it. Returns a message for the person who asked. */
export async function capture() {
  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  let page;
  try {
    [{ result: page }] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["read_page.js"] });
  } catch {
    return { ok: false, message: "This page can't be read. Browser pages and the extension store are off limits." };
  }
  if (!page) return { ok: false, message: "Reading this page failed. Bring it to the front, let it finish loading and try again." };
  if (!page.text) return { ok: false, message: "No readable text found. Some apps draw their text as a picture." };
  const all = await loadAll();
  if (all.some(item => item.text === page.text)) return { ok: false, message: "You already captured this exact screen." };
  await save({ id: PREFIX + crypto.randomUUID().slice(0, 8), at: Date.now(), app: page.host, lang: page.lang,
    text: page.text, spans: [], checked: false });
  const missed = page.unreadFrames ? ` ${page.unreadFrames} embedded part(s) from another site could not be read.` : "";
  return { ok: true, message: `Captured ${page.text.length.toLocaleString()} characters.${missed}` };
}
