// Finds private values in text. Runs locally in a browser or Node.js, without dependencies.
const MAX = 254, STRIDE = 48;
const punct = /^[!-/:-@[-`{-~\p{P}]$/u, space = /^[\s\p{Zs}]$/u, control = /^[\p{Cc}\p{Cf}\p{Co}\p{Cn}\p{Cs}]$/u, mark = /\p{Mn}/gu;
const cjk = c => c >= 0x4e00 && c <= 0x9fff || c >= 0x3400 && c <= 0x4dbf || c >= 0x20000 && c <= 0x2ceaf || c >= 0xf900 && c <= 0xfaff || c >= 0x2f800 && c <= 0x2fa1f;

export function tokenizer(vocab) {
  const ids = new Map(vocab.map((t, i) => [t, i])), unk = ids.get("[UNK]");
  return text => {
    const out = [];
    let word = [];
    const flush = () => {
      if (!word.length) return;
      const found = [];
      let i = 0;
      if (word.length <= 100) while (i < word.length) {
        let j = word.length, id;
        for (; j > i; j--) if ((id = ids.get((i ? "##" : "") + word.slice(i, j).map(c => c[0]).join(""))) !== undefined) break;
        if (j === i) break;
        found.push([id, word[i][1], word[j - 1][2]]);
        i = j;
      }
      if (i < word.length) out.push([unk, word[0][1], word.at(-1)[2]]); else out.push(...found);
      word = [];
    };
    let at = 0;
    for (const c of text) {
      const start = at, code = c.codePointAt(0);
      at += c.length;
      if (space.test(c)) { flush(); continue; }
      if (code === 0 || code === 0xfffd || control.test(c)) continue;
      const alone = cjk(code);
      if (alone) flush();
      for (const n of c.normalize("NFD").replace(mark, "").toLowerCase()) {
        if (punct.test(n)) { flush(); word.push([n, start, at]); flush(); } else word.push([n, start, at]);
      }
      if (alone) flush();
    }
    flush();
    return out;
  };
}

const cased = t => { const l = t.toLowerCase(), u = t.toUpperCase(); return [l !== u, t === l, t === u]; };
function features(text, tokens) {
  let last = 0;
  return tokens.map(([, a, b]) => {
    const t = text.slice(a, b), gap = text.slice(last, a), [letters, lower, upper] = cased(t);
    const g = gap.includes("\n") || last === 0 && a === 0 ? 3 : gap.includes("\t") || [...gap].length > 1 ? 2 : gap ? 1 : 0;
    const c = /^[\p{Nd}²³¹⁰⁴-⁹₀-₉①-⑨]+$/u.test(t) ? 1 : letters && lower ? 2 : letters && upper ? 3 : /^\p{Lu}/u.test(t) ? 4 : /\p{L}/u.test(t) ? 5 : 0;
    last = b;
    return 1 + g * 6 + c;
  });
}

export async function create({ config, weights, kernel }) {
  const { hidden: W, layers, net, labels, vocab } = config, K = labels.length;
  const { instance: { exports: e } } = await WebAssembly.instantiate(kernel);
  const base = (e.heap() + 15) & ~15, need = base + net - e.memory.buffer.byteLength;
  if (need > 0) e.memory.grow(Math.ceil(need / 65536));
  const memory = e.memory.buffer;
  new Uint8Array(memory, base, net).set(new Uint8Array(weights, 0, net));
  const table = new Float32Array(memory, e.table(), 4097);
  for (let i = 0; i <= 4096; i++) { const x = i / 256 - 8; table[i] = x * phi(x); }
  let at = net;
  const take = (Type, n) => { const a = new Type(weights.slice(at, at + n * Type.BYTES_PER_ELEMENT)); at += a.byteLength; return a; };
  const position = take(Float32Array, 256 * W), feature = take(Float32Array, 25 * W), scale = take(Float32Array, vocab.length), words = take(Int8Array, vocab.length * W);
  const tokenize = tokenizer(vocab), cls = vocab.indexOf("[CLS]"), sep = vocab.indexOf("[SEP]");
  const input = new Float32Array(memory, e.input(), 256 * W), output = new Float32Array(memory, e.output(), 256 * 16);

  function scores(text) {
    const tokens = tokenize(text), feats = features(text, tokens), best = tokens.map(() => null);
    for (let from = 0; from < tokens.length; from += MAX - STRIDE) {
      const n = Math.min(MAX, tokens.length - from);
      for (let i = 0; i < n + 2; i++) {
        const id = i === 0 ? cls : i === n + 1 ? sep : tokens[from + i - 1][0], f = i === 0 || i === n + 1 ? 0 : feats[from + i - 1], s = scale[id];
        for (let c = 0; c < W; c++) input[i * W + c] = words[id * W + c] * s + position[i * W + c] + feature[f * W + c];
      }
      e.run(base, layers, n + 2, K);
      for (let i = 0; i < n; i++) {
        const edge = Math.min(from ? i : 999, n - 1 - i);
        if (best[from + i] && best[from + i].edge >= edge) continue;
        const z = output.subarray((i + 1) * 16, (i + 1) * 16 + K), top = Math.max(...z);
        let total = 0, label = 1;
        for (let k = 0; k < K; k++) { total += Math.exp(z[k] - top); if (k && z[k] > z[label]) label = k; }
        best[from + i] = { edge, p: 1 - Math.exp(z[0] - top) / total, label };
      }
      if (from + n >= tokens.length) break;
    }
    return tokens.map(([, start, end], i) => ({ start, end, p: best[i].p, label: best[i].label }));
  }

  function detect(text, { threshold = config.threshold ?? 0.5 } = {}) {
    const t = scores(text), low = threshold * 0.6, out = [];
    for (let i = 0; i < t.length; i++) {
      if (t[i].p < low) continue;
      let j = i;
      // Two different kinds of value on neighboring lines stay separate.
      const next = k => !(t[k].label !== t[k - 1].label && text.slice(t[k - 1].end, t[k].start).includes("\n"));
      while (j + 1 < t.length && next(j + 1) && (t[j + 1].p >= low || j + 2 < t.length && t[j + 2].p >= threshold && !/\s/.test(text.slice(t[j].start, t[j + 2].end)))) j++;
      const part = t.slice(i, j + 1);
      if (part.some(x => x.p >= threshold)) {
        const votes = {};
        for (const x of part) votes[x.label] = (votes[x.label] ?? 0) + x.p;
        out.push({ start: t[i].start, end: t[j].end, label: labels[Object.entries(votes).sort((a, b) => b[1] - a[1])[0][0]] });
      }
      i = j;
    }
    return out;
  }
  detect.scores = scores;
  detect.tokenize = tokenize;
  return detect;
}
// Normal distribution function, for the GELU table.
function phi(x) {
  let sum = x, term = x;
  if (x < -6) return 0;
  if (x > 6) return 1;
  for (let k = 1; k < 200; k++) { term *= x * x / (2 * k + 1); sum += term; }
  return 0.5 + sum * Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI);
}
