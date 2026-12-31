import { classify } from './classify.mjs';

const models = {
  small: {
    info: Object.freeze({ model: 'small', name: 'Round 8 Fixed', version: '0.1.0-alpha' }),
    async load() {
      const { makeDetector } = await import('./models/round10-language/next/round8/models.mjs');
      return makeDetector('fixed');
    },
  },
  medium: {
    info: Object.freeze({ model: 'medium', name: 'Round 10 Adaptive Language', version: '0.1.0-alpha' }),
    async load() {
      const { create } = await import('./models/round10-language/model.mjs');
      return create();
    },
  },
  large: {
    info: Object.freeze({ model: 'large', name: 'Vinayak MiniLM + specialists', version: '0.1.0-alpha' }),
    async load() {
      const { load } = await import('./models/vinayak-v3/detector.mjs');
      return load();
    },
  },
};

/**
 * Loads a packaged model. Text stays in the calling process or browser context.
 */
export async function createDetector({ model = 'medium' } = {}) {
  if (typeof model !== 'string' || !Object.hasOwn(models, model)) {
    throw new RangeError('model must be small, medium, or large');
  }

  const { info, load } = models[model];
  const infer = await load();

  function detect(text) {
    if (typeof text !== 'string') throw new TypeError('text must be a string');
    if (!text.length) return [];
    return infer(text).map(({ start, end, label }) => ({
      start,
      end,
      type: classify(text, start, end, label),
    }));
  }

  function redact(text) {
    const parts = [];
    let cursor = 0;
    for (const { start, end } of detect(text)) {
      parts.push(text.slice(cursor, start), text.slice(start, end).replace(/[^\r\n]/g, '█'));
      cursor = end;
    }
    parts.push(text.slice(cursor));
    return parts.join('');
  }

  return { detect, redact, info };
}
