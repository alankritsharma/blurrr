// Synchronous, local text inference once the two small assets and threshold load.
const encoder = new TextEncoder();
const graphemes = new Intl.Segmenter('und', {granularity:'grapheme'});

async function readAsset(name) {
  const url = new URL(name, import.meta.url);
  if (url.protocol === 'file:' && typeof process !== 'undefined') {
    const bytes = await (await import('node:fs/promises')).readFile(url);
    return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  }
  const response = await fetch(url);
  if (!response.ok) throw Error('Missing byte model asset ' + name);
  return response.arrayBuffer();
}

// Dequantize once into WASM memory, not on every invocation.
// kernel.c expects convolution filters transposed for output-channel SIMD.
function unpack(buffer, quantized, target) {
  if (buffer.byteLength !== (quantized ? 32552 : 119812)) throw Error('Bad byte model size');
  let offset = 0, cursor = 0;
  function floats(n) {
    const a = new Float32Array(buffer, offset, n);
    offset += 4 * n;
    return a;
  }
  function matrix(rows, cols, transpose = false) {
    const scales = quantized && floats(rows);
    const n = rows * cols;
    const a = quantized ? new Int8Array(buffer, offset, n) : floats(n);
    if (quantized) offset += n;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const j = r * cols + c;
        target[cursor + (transpose ? c * rows + r : j)] = a[j] * (quantized ? scales[r] : 1);
      }
    }
    cursor += n;
  }
  matrix(256, 32);
  for (let i = 0; i < 7; i++) {
    matrix(32, 96, true);
    target.set(floats(32), cursor);
    cursor += 32;
  }
  matrix(1, 32);
  target[cursor++] = floats(1)[0];
  if (offset !== buffer.byteLength || cursor !== target.length || !target.every(Number.isFinite))
    throw Error('Bad byte model format');
}

export async function loadScores(variant) {
  if (!['fp32','int8'].includes(variant)) throw Error('Unknown byte model');
  const [wasm, params] = await Promise.all([readAsset('kernel.wasm'),readAsset(variant+'.bin')]);
  const {instance} = await WebAssembly.instantiate(wasm);
  const api = instance.exports;
  const memory = api.memory.buffer;
  unpack(params, variant === 'int8', new Float32Array(memory, api.weights(), 29953));
  const ids = new Uint8Array(memory, api.input(), 512);
  const output = new Float32Array(memory, api.output(), 512);
  return text => {
    const bytes = encoder.encode(text);
    const logits = new Float32Array(bytes.length);
    // Keep 40-byte halos on internal boundaries, exactly the receptive radius.
    for (let pos = 0; pos < bytes.length;) {
      const start = Math.max(0, pos - 40);
      const end = Math.min(start + ids.length, bytes.length);
      const next = end === bytes.length ? end : end - 40;
      ids.set(bytes.subarray(start, end));
      api.predict(end - start);
      logits.set(output.subarray(pos - start, next - start), pos);
      pos = next;
    }
    return logits;
  };
}

export function decode(text, scores, threshold, anchor = threshold) {
  // A positive byte masks the entire grapheme, including any combining marks.
  const spans = [];
  let b = 0, peak = -Infinity;
  const ascii = !/[^\x00-\x7f]|\r\n/.test(text);
  function emit(start, end, stop) {
    let top = -Infinity;
    while (b < stop) {
      top = Math.max(top, scores[b++]);
    }
    if (top >= threshold) {
      peak = Math.max(peak, top);
      const last = spans.at(-1);
      if (last && last.end === start) last.end = end;
      else spans.push({start, end});
    } else if (peak !== -Infinity) {
      if (peak < anchor) spans.pop();
      peak = -Infinity;
    }
  }
  if (ascii) {
    for (let i = 0; i < text.length; i++) emit(i, i + 1, i + 1);
  } else {
    for (const {index, segment} of graphemes.segment(text)) {
      let stop = b;
      for (const ch of segment) {
        const p = ch.codePointAt(0);
        stop += p < 128 ? 1 : p < 2048 ? 2 : p < 65536 ? 3 : 4;
      }
      emit(index, index + segment.length, stop);
    }
  }
  if (b !== scores.length) throw Error('Bad byte offsets');
  if (peak !== -Infinity && peak < anchor) spans.pop();
  return spans;
}

export async function loadByte(variant) {
  const [score, config] = await Promise.all([loadScores(variant),readAsset('threshold.json')]);
  const {threshold, anchor} = JSON.parse(new TextDecoder().decode(config));
  if (![threshold, anchor].every(Number.isFinite)) throw Error('Missing byte threshold');
  return text => decode(text, score(text), threshold, anchor);
}
