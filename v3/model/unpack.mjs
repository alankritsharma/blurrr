// Turns model-4bit.bin back into the 8-bit layout that the runner reads.
export function unpack(buffer, { hidden: W, layers, net, labels, vocab }) {
  const from = new Uint8Array(buffer), to = new Uint8Array(net + 4 * 281 * W + vocab.length * (4 + W));
  let i = 0, o = 0;
  const raw = n => { to.set(from.subarray(i, i + n), o); i += n; o += n; };
  const quant = n => {
    const groups = n / 32, scales = from.subarray(i, i + groups);
    i += groups;
    for (let g = 0; g < groups; g++) {
      const s = scales[g] * 127 / 255 / 7;
      for (let k = 0; k < 16; k++) {
        const pair = from[i++];
        for (const q of [(pair & 15) - 8, (pair >> 4) - 8]) to[o++] = Math.max(-127, Math.min(127, Math.round(q * s)));
      }
    }
  };
  const dense = (a, b) => { raw(8 * b); quant(a * b); o += -o & 15; };
  raw(8 * W);
  for (let l = 0; l < layers; l++) {
    for (let k = 0; k < 4; k++) dense(W, W);
    raw(8 * W); dense(W, 4 * W); dense(4 * W, W); raw(8 * W);
  }
  dense(W, labels.length);
  raw(4 * 281 * W + 4 * vocab.length);
  quant(vocab.length * W);
  if (i !== from.length || o !== to.length) throw Error("model-4bit.bin does not match model.json");
  return to.buffer;
}
