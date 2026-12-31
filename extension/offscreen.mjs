let worker;
let requestId = 0;
const requests = new Map();

function getWorker() {
  if (worker) return worker;
  worker = new Worker(new URL("./detector-worker.mjs", import.meta.url), { type: "module" });
  worker.addEventListener("message", ({ data }) => {
    const reply = requests.get(data.id);
    requests.delete(data.id);
    reply?.(data.result);
  });
  worker.addEventListener("error", () => {
    worker.terminate();
    worker = undefined;
    for (const reply of requests.values()) reply({ error: "The local detector stopped." });
    requests.clear();
  });
  return worker;
}

chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (message?.target !== "blurrr-detector" || sender.id !== chrome.runtime.id || sender.tab) return;
  const id = ++requestId;
  try {
    const detector = getWorker();
    requests.set(id, reply);
    detector.postMessage({ id, model: message.model, texts: message.texts });
    return true;
  } catch {
    requests.delete(id);
    reply({ error: "The local detector could not start." });
  }
});
