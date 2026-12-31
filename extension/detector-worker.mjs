import { createDetector } from "./core/index.mjs";

const detectors = new Map();
let work = Promise.resolve();

self.addEventListener("message", ({ data: { id, model, texts } }) => {
  work = work.then(async () => {
    try {
      if (!detectors.has(model)) detectors.set(model, await createDetector({ model }));
      const detector = detectors.get(model);
      const results = [];
      for (const text of texts) results.push(await detector.detect(text));
      self.postMessage({ id, result: { results } });
    } catch {
      detectors.delete(model);
      self.postMessage({ id, result: { error: "The selected model could not analyze the page." } });
    }
  });
});
