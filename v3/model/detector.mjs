// Finds private values in text: const detect = await load(); detect("Password: hunter2")
// Returns half-open UTF-16 ranges. Works in browsers and Node.js, and sends nothing anywhere.
import { create } from "./encoder.mjs";
import { unpack } from "./unpack.mjs";
import { create as specialist } from "./specialist/index.mjs";

async function read(name) {
  const url = new URL(name, import.meta.url);
  if (url.protocol === "file:") {
    const file = await (await import("node:fs/promises")).readFile(url);
    return file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength);
  }
  const response = await fetch(url);
  if (!response.ok) throw Error(name);
  return response.arrayBuffer();
}

// load({ bits: 4 }) reads the smaller file.
export async function load({ bits = 8 } = {}) {
  const [config, weights, kernel, rules] = await Promise.all([read("model.json"), read(bits === 4 ? "model-4bit.bin" : "model.bin"), read("kernel.wasm"), specialist("both")]);
  const settings = JSON.parse(new TextDecoder().decode(config));
  const encoder = await create({ config: settings, weights: bits === 4 ? unpack(weights, settings) : weights, kernel });
  return (text, options) => {
    const found = [...encoder(text, options), ...rules(text, []).map(({ start, end }) => ({ start, end, label: "password" }))];
    const out = [];
    for (const span of found.sort((a, b) => a.start - b.start || b.end - a.end)) {
      const last = out.at(-1);
      if (last && span.start < last.end) last.end = Math.max(last.end, span.end); else out.push({ ...span });
    }
    return out;
  };
}
