import assert from 'node:assert/strict';
import test from 'node:test';
import { createDetector } from '@blurrr/core';

const text = '🪴 Password: Tulip-A7!\r\nEmail: demo@example.test\nOTP: 830144';
for (const model of ['small', 'medium', 'large']) {
  test(`${model} loads bundled assets and returns UTF-16 spans`, async () => {
    const detector = await createDetector(model === 'medium' ? undefined : { model });
    assert.equal(detector.info.model, model);
    assert.equal(detector.info.version, '0.1.0-alpha');
    // The small and medium detectors include the line break in this range.
    assert.deepEqual(detector.detect(text), [
      { start: 13, end: model === 'large' ? 22 : 24, type: 'password' },
      { start: 31, end: 48, type: 'contact' },
      { start: 54, end: 60, type: 'otp' },
    ]);
    assert.deepEqual(detector.detect(''), []);
    assert.deepEqual(detector.detect('Orchid observatory is open today.'), []);
    assert.equal(detector.redact(text), '🪴 Password: █████████\r\nEmail: █████████████████\nOTP: ██████');
    assert.equal(detector.redact(text).length, text.length);
    assert.equal(detector.redact(''), '');
    assert.throws(() => detector.detect(42), TypeError);
  });
}

test('rejects unknown model names', async () => {
  for (const model of ['missing', 'constructor', '__proto__', null]) {
    await assert.rejects(createDetector({ model }), RangeError);
  }
});
