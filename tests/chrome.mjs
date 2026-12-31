import assert from 'node:assert/strict';
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const here = dirname(fileURLToPath(import.meta.url));
const release = resolve(here, '..');
const out = resolve(process.env.BLURRR_QA_OUTPUT || join(here, 'evidence'));
await mkdir(out, { recursive: true });
const staging = await mkdtemp(join(tmpdir(), 'blurrr-qa-'));
const stats = { checks: [], errors: [], transitions: [], network: [] };
let context;

async function step(label, task) {
  try {
    const evidence = await task();
    stats.checks.push({ label, pass: true, ...(evidence && { evidence }) });
    console.log('PASS', label);
  } catch (error) {
    stats.checks.push({ label, pass: false, error: error.message, ...(error.evidence && { evidence: error.evidence }) });
    console.error('FAIL', label, error.message);
  }
}

async function until(task, limit = 5000) {
  const end = Date.now() + limit;
  while (Date.now() < end) {
    const result = await task();
    if (result) return result;
    await new Promise(resolve => setTimeout(resolve, 50));
  }
  throw new Error('Timed out waiting for browser state');
}

function rescale(rects, inWidth, inHeight, outWidth, outHeight) {
  return rects.map(rect => ({
    ...rect,
    x: rect.x * outWidth / inWidth,
    y: rect.y * outHeight / inHeight,
    width: rect.width * outWidth / inWidth,
    height: rect.height * outHeight / inHeight
  }));
}

async function inspectPixels({ frames, rects, includeDecodedImage = false }) {
  const bitmap = async data => {
    const bytes = Uint8Array.from(atob(data), c => c.charCodeAt(0));
    return createImageBitmap(new Blob([bytes], { type: 'image/png' }));
  };
  const first = await bitmap(frames[0]);
  const { width, height } = first;
  first.close();
  const raw = new OffscreenCanvas(width, height).getContext('2d', { willReadFrequently: true });
  const decoded = new OffscreenCanvas(width, height).getContext('2d', { willReadFrequently: true });

  function sample(ctx) {
    return rects.map(({ selector, x, y, width, height }) => {
      const left = Math.ceil(x + 2);
      const top = Math.ceil(y + 2);
      const w = Math.floor(x + width - 2) - left;
      const h = Math.floor(y + height - 2) - top;
      const pixels = ctx.getImageData(left, top, w, h).data;
      let lit = 0;
      let dark = 0;
      let max = 0;
      for (let i = 0; i < pixels.length; i += 4) {
        const channel = Math.max(pixels[i], pixels[i + 1], pixels[i + 2]);
        max = Math.max(max, channel);
        if (channel > 110) lit++;
        if (channel < 100) dark++;
      }
      return { selector, lit, dark, pixels: w * h, max };
    });
  }

  let codecError;
  let bytes = 0;
  const results = [];
  const decoder = new VideoDecoder({
    error: error => { codecError = error; },
    output: frame => {
      decoded.drawImage(frame, 0, 0);
      results[Math.round(frame.timestamp / 33333)].vp8 = sample(decoded);
      frame.close();
    }
  });
  const encoder = new VideoEncoder({
    error: error => { codecError = error; },
    output: chunk => {
      bytes += chunk.byteLength;
      decoder.decode(chunk);
    }
  });
  decoder.configure({ codec: 'vp8' });
  encoder.configure({ codec: 'vp8', width, height, bitrate: 5000000, framerate: 30, latencyMode: 'realtime' });
  for (const [i, png] of frames.entries()) {
    const image = await bitmap(png);
    raw.drawImage(image, 0, 0);
    image.close();
    results.push({ raw: sample(raw) });
    const frame = new VideoFrame(raw.canvas, { timestamp: i * 33333 });
    encoder.encode(frame, { keyFrame: i === 0 });
    frame.close();
  }
  await encoder.flush();
  await decoder.flush();
  encoder.close();
  decoder.close();
  if (codecError) throw codecError;
  let decodedImage;
  if (includeDecodedImage) {
    const blob = await decoded.canvas.convertToBlob({ type: 'image/png' });
    const data = new Uint8Array(await blob.arrayBuffer());
    const pieces = [];
    for (let offset = 0; offset < data.length; offset += 16384) {
      pieces.push(String.fromCharCode(...data.subarray(offset, offset + 16384)));
    }
    decodedImage = btoa(pieces.join(''));
  }
  return { bytes, width, height, frames: results, decodedImage };
}

try {
  const extension = process.env.BLURRR_EXTENSION_DIR ? resolve(process.env.BLURRR_EXTENSION_DIR) : join(staging, 'extension');
  if (!process.env.BLURRR_EXTENSION_DIR) {
    await cp(join(release, 'extension'), extension, { recursive: true });
    await cp(join(release, 'core'), join(extension, 'core'), { recursive: true });
  }
  const manifest = JSON.parse(await readFile(join(extension, 'manifest.json'), 'utf8'));
  context = await chromium.launchPersistentContext('', {
    ...(process.env.BLURRR_CHROME ? { executablePath: process.env.BLURRR_CHROME } : { channel: 'chrome' }),
    headless: true,
    args: ['--enable-unsafe-extension-debugging', '--disable-background-networking'],
    ignoreDefaultArgs: ['--disable-extensions'],
    viewport: { width: 1100, height: 760 },
    deviceScaleFactor: 1
  });
  stats.chrome = context.browser().version();
  stats.release = manifest.version_name || manifest.version;
  stats.extension = manifest.name;
  const browser = await context.browser().newBrowserCDPSession();
  const { id } = await browser.send('Extensions.loadUnpacked', { path: extension });
  const popupUrl = `chrome-extension://${id}/${manifest.action.default_popup}`;
  const page = context.pages()[0];
  const cdp = await context.newCDPSession(page);
  page.on('pageerror', error => stats.errors.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error') stats.errors.push(message.text());
  });
  const fixtures = new Map([
    ['https://juniper-mail.test/', await readFile(join(here, 'inbox.html'))],
    ['https://willow-desk.test/', await readFile(join(here, 'admin.html'))]
  ]);
  await context.route('http*/**', route => {
    const url = route.request().url();
    const body = fixtures.get(url);
    stats.network.push({ url, fixture: Boolean(body) });
    return body ? route.fulfill({ contentType: 'text/html', body }) :
      route.fulfill({ status: 404, contentType: 'text/plain', body: 'QA serves only its fictional pages' });
  });
  await page.goto(fixtures.keys().next().value);

  const tabs = (await browser.send('Target.getTargets', { filter: [{ type: 'tab' }] })).targetInfos;
  assert.equal(tabs.length, 1, 'Expected one content tab before activation');
  const sourceTab = tabs[0].targetId;
  let messageId = 0;
  async function popup(task) {
    await browser.send('Extensions.triggerAction', { id, targetId: sourceTab });
    const target = await until(async () =>
      (await browser.send('Target.getTargets')).targetInfos.find(target => target.url === popupUrl)
    );
    const { sessionId } = await browser.send('Target.attachToTarget', { targetId: target.targetId });
    const pending = new Map();
    const receive = ({ sessionId: receivedSession, message }) => {
      if (receivedSession !== sessionId) return;
      const { id, result, error } = JSON.parse(message);
      const handler = pending.get(id);
      if (!handler) return;
      pending.delete(id);
      if (error || result?.exceptionDetails) {
        handler.reject(new Error(error?.message ?? result.exceptionDetails.exception?.description ?? result.exceptionDetails.text));
      } else {
        handler.resolve(result.result.value);
      }
    };
    browser.on('Target.receivedMessageFromTarget', receive);
    async function evaluate(fn, value) {
      const id = ++messageId;
      const result = new Promise((resolve, reject) => pending.set(id, { resolve, reject }));
      await browser.send('Target.sendMessageToTarget', {
        sessionId,
        message: JSON.stringify({
          id,
          method: 'Runtime.evaluate',
          params: {
            expression: `(${fn})(${JSON.stringify(value)})`,
            returnByValue: true,
            awaitPromise: true
          }
        })
      });
      return result;
    }
    try {
      await until(() => evaluate(() => document.readyState === 'complete' && Boolean(document.querySelector('#toggle:enabled'))));
      return await task(evaluate);
    } finally {
      browser.off('Target.receivedMessageFromTarget', receive);
      await browser.send('Target.closeTarget', { targetId: target.targetId });
    }
  }

  async function rects(selectors) {
    return page.evaluate(selectors => selectors.map(selector => {
      if (selector === '$viewport') return { selector, x: 0, y: 0, width: innerWidth, height: innerHeight };
      const el = document.querySelector(selector);
      if (!el) throw new Error(`Fixture element missing: ${selector}`);
      const range = document.createRange();
      range.selectNodeContents(el);
      const bounds = el.matches('input') ? el.getBoundingClientRect() : range.getBoundingClientRect();
      return { selector, ...bounds.toJSON() };
    }), selectors);
  }

  async function capture(label, expectations) {
    const bounds = await rects(Object.keys(expectations));
    const data = await page.screenshot({ path: join(out, `${label}.png`), animations: 'disabled', scale: 'css' });
    const result = await page.evaluate(inspectPixels, { frames: [data.toString('base64')], rects: bounds });
    const misses = [];
    for (const [format, samples] of Object.entries(result.frames[0])) {
      for (const sample of samples) {
        const covered = sample.lit === 0;
        const visible = sample.lit / sample.pixels >= 0.25 && sample.dark / sample.pixels >= 0.005;
        if (!(expectations[sample.selector] ? covered : visible)) {
          misses.push(`${sample.selector} ${format}: ${sample.lit}/${sample.pixels} bright pixels`);
        }
      }
    }
    const evidence = { expectations, ...result };
    if (misses.length) throw Object.assign(new Error(misses.join(', ')), { evidence });
    return evidence;
  }

  async function state(name = 'active') {
    try {
      await page.locator(`blurrr-overlay[data-state="${name}"]`).waitFor({ state: 'attached', timeout: 25000 });
    } catch (error) {
      const current = await page.locator('blurrr-overlay').getAttribute('data-state', { timeout: 500 }).catch(() => null);
      throw new Error(`Expected content state ${name}, got ${current}`, { cause: error });
    }
  }

  async function control(selector) {
    await popup(async evaluate => {
      await evaluate(selector => document.querySelector(selector).click(), selector);
      await until(() => evaluate(selector => document.querySelector(selector).matches(':enabled'), selector));
    });
  }

  const publicAndPrivate = { '#public': false, '#email': true, '#credential': true, '#field': true, '#otp-field': true };
  let models = ['small', 'medium', 'large'];
  await step('Inactive by default in real action popup', async () => {
    assert.equal(await page.locator('blurrr-overlay').count(), 0);
    const ui = await popup(evaluate => evaluate(() => ({
      model: document.querySelector('#model').value,
      models: [...document.querySelector('#model').options].map(option => option.value),
      toggle: document.querySelector('#toggle').innerText,
      status: document.querySelector('#status').innerText
    })));
    assert.equal(ui.model, 'medium');
    models = ui.models;
    const lite = /\bLite\b/i.test(manifest.name);
    assert.deepEqual(models, lite ? ['small', 'medium'] : ['small', 'medium', 'large']);
    assert.match(ui.toggle, /enable|activate|start/i);
    assert.equal(await page.locator('blurrr-overlay').count(), 0);
    return { ui, ...await capture('01-inactive', { '#public': false, '#email': false, '#credential': false, '#field': false, '#otp-field': false }) };
  });

  await step('Activate Medium and cover visible credentials on the source tab', async () => {
    await control('#toggle');
    await state();
    const ui = await popup(evaluate => evaluate(() => ({
      count: document.querySelector('#count').innerText,
      status: document.querySelector('#status').innerText,
      toggle: document.querySelector('#toggle').innerText
    })));
    assert.match(ui.toggle, /disable|deactivate|stop/i);
    assert.ok(/\d/.test(ui.count), `Expected count, got ${ui.count}`);
    const visibleTabs = context.pages().length;
    assert.equal(visibleTabs, 1);
    return { ui, visibleTabs, ...await capture('02-medium', publicAndPrivate) };
  });

  async function choose(model) {
    await popup(async evaluate => {
      await evaluate(model => {
        const select = document.querySelector('#model');
        select.value = model;
        select.dispatchEvent(new Event('change', { bubbles: true }));
      }, model);
      await until(() => evaluate(async model => {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        const status = await chrome.tabs.sendMessage(tab.id, { target: 'blurrr-page', action: 'status' });
        return status.model === model;
      }, model));
    });
    await state();
    const selected = await popup(evaluate => evaluate(() => document.querySelector('#model').value));
    assert.equal(selected, model);
  }

  for (const model of ['small', 'large', 'medium'].filter(model => models.includes(model))) {
    await step(`Switch to ${model} through the action popup`, async () => {
      const start = Date.now();
      await choose(model);
      const evidence = await capture(`model-${model}`, publicAndPrivate);
      return { elapsedMs: Date.now() - start, ...evidence };
    });
  }

  await step('List cover categories in the action popup', async () => {
    const categories = await popup(evaluate => evaluate(() => document.querySelector('#categories').innerText));
    assert.match(categories, /contact/i);
    assert.match(categories, /password/i);
    return { categories };
  });

  await step('Rerender updated credential and inserted email', async () => {
    const frames = [];
    const start = await page.evaluate(() => performance.timeOrigin + performance.now());
    const frameListener = frame => {
      frames.push({ data: frame.data, timestamp: frame.metadata.timestamp, width: frame.metadata.deviceWidth, height: frame.metadata.deviceHeight });
      void cdp.send('Page.screencastFrameAck', { sessionId: frame.sessionId }).catch(() => {});
    };
    cdp.on('Page.screencastFrame', frameListener);
    await cdp.send('Page.startScreencast', { format: 'png', everyNthFrame: 1 });
    let mutationAt;
    try {
      mutationAt = await page.evaluate(() => {
        document.querySelector('#rotate').click();
        return performance.timeOrigin + performance.now();
      });
      await state();
      await new Promise(resolve => setTimeout(resolve, 450));
    } finally {
      await cdp.send('Page.stopScreencast');
      cdp.off('Page.screencastFrame', frameListener);
    }
    const regions = await rects(['#credential', '#new-email']);
    const viewport = page.viewportSize();
    const captured = frames.filter(frame => frame.timestamp * 1000 >= mutationAt);
    const transition = { start, mutationAt, totalFrames: frames.length, postMutationFrames: captured.length };
    if (captured.length) {
      const sample = captured[0];
      const targets = rescale(regions, viewport.width, viewport.height, sample.width, sample.height);
      const decoded = await page.evaluate(inspectPixels, {
        frames: captured.map(frame => frame.data),
        rects: targets,
        includeDecodedImage: true
      });
      transition.frames = decoded.frames.map((frame, i) => ({ afterMutationMs: captured[i].timestamp * 1000 - mutationAt, ...frame }));
      transition.brightCredentialFrames = transition.frames.filter(frame => frame.vp8[0].lit > 0).length;
      transition.brightInsertedEmailFrames = transition.frames.filter(frame => frame.vp8[1].lit > 0).length;
      await writeFile(join(out, 'transition-first.png'), Buffer.from(captured[0].data, 'base64'));
      await writeFile(join(out, 'transition-last-decoded.png'), Buffer.from(decoded.decodedImage, 'base64'));
    }
    stats.transitions.push(transition);
    assert.ok(transition.postMutationFrames > 0, 'No compositor frames were sampled after mutation');
    assert.equal(transition.brightCredentialFrames, 0, 'Credential region was bright in a sampled decoded frame');
    assert.equal(transition.brightInsertedEmailFrames, 0, 'Inserted email region was bright in a sampled decoded frame');
    return capture('05-mutation', { ...publicAndPrivate, '#new-email': true });
  });

  await step('Password and verification fields remain covered while typing', async () => {
    await page.locator('#field').fill('Rehearsal-Only-810');
    assert.equal(await page.locator('#field').inputValue(), 'Rehearsal-Only-810');
    await page.locator('#otp-field').fill('917602');
    assert.equal(await page.locator('#otp-field').inputValue(), '917602');
    return capture('06-typing', { '#field': true, '#otp-field': true });
  });

  await step('Scroll to a lower-page verification code and return', async () => {
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    await state();
    const lower = await capture('07-scroll', { '#scroll-secret': true });
    await page.evaluate(() => scrollTo(0, 0));
    await state();
    return { lower, return: await capture('08-scroll-return', publicAndPrivate) };
  });

  await step('Detected text stays masked during scrolling without viewport covers', async () => {
    const evidence = [];
    // Disable the viewport overlay to model a compositor frame drawn before it catches up.
    await page.evaluate(() => {
      const layer = document.querySelector('blurrr-overlay').shadowRoot.querySelector('#layer');
      layer.style.setProperty('display', 'none', 'important');
      if (getComputedStyle(layer).display !== 'none') throw Error('Viewport covers still visible');
    });
    try {
      for (const [label, offset, selector] of [
        ['top', 0, '#credential'], ['down', 130, '#credential'],
        ['bottom', 10000, '#scroll-secret'], ['back', 80, '#credential'],
      ]) {
        await page.evaluate(value => scrollTo(0, value), offset);
        evidence.push(await capture('scroll-source-' + label, { [selector]: true }));
      }
      return evidence;
    } finally {
      await page.evaluate(() => {
        document.querySelector('blurrr-overlay').shadowRoot.querySelector('#layer').style.removeProperty('display');
        scrollTo(0, 0);
      });
    }
  });

  await step('Resize and recalculate covers across a responsive breakpoint', async () => {
    await page.setViewportSize({ width: 720, height: 640 });
    await state();
    const narrow = await capture('09-resize', publicAndPrivate);
    await page.setViewportSize({ width: 1100, height: 760 });
    await state();
    return narrow;
  });

  async function menu(menuItemId) {
    const worker = context.serviceWorkers().find(worker => worker.url().startsWith(`chrome-extension://${id}/`));
    assert.ok(worker, 'Release extension service worker is missing');
    await worker.evaluate(async menuItemId => {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      await handleMenuClick({ menuItemId, frameId: 0 }, tab);
    }, menuItemId);
  }

  await step('Manually hide, temporarily reveal, expire, and return to automatic', async () => {
    await page.locator('#public').click({ button: 'right' });
    await menu('blurrr-hide');
    const hidden = await capture('10-manual-hide', { ...publicAndPrivate, '#public': true });
    const prompts = [];
    async function confirmReveal(accept) {
      const dialog = async item => {
        prompts.push({ message: item.message(), type: item.type(), accepted: accept });
        if (accept) await item.accept();
        else await item.dismiss();
      };
      page.on('dialog', dialog);
      try {
        await menu('blurrr-show');
      } finally {
        page.off('dialog', dialog);
      }
    }
    await confirmReveal(false);
    const canceled = await capture('11-manual-cancel', { ...publicAndPrivate, '#public': true });
    const promptedAt = Date.now();
    await confirmReveal(true);
    assert.deepEqual(prompts.map(prompt => [prompt.type, prompt.accepted]), [['confirm', false], ['confirm', true]]);
    const revealed = await capture('11-manual-show', publicAndPrivate);
    await until(() => page.evaluate(() =>
      [...document.querySelector('blurrr-overlay').shadowRoot.querySelectorAll('.mask[data-kind=manual]')]
        .some(mask => mask.getBoundingClientRect().width > 0)
    ), 7000);
    const elapsedMs = Date.now() - promptedAt;
    assert.ok(elapsedMs >= 4500, `Manual reveal expired after just ${elapsedMs} ms`);
    const expired = await capture('12-manual-expiry', { ...publicAndPrivate, '#public': true });
    await menu('blurrr-auto');
    return { hidden, canceled, revealed, expired, automatic: await capture('13-manual-auto', publicAndPrivate), elapsedMs, prompts };
  });

  await step('Emergency blackout covers public and sensitive content', async () => {
    await control('#emergency');
    await state('emergency');
    const black = await capture('14-emergency', { ...publicAndPrivate, '#public': true, '$viewport': true });
    await control('#emergency');
    await state();
    return { black, resumed: await capture('15-emergency-resume', publicAndPrivate) };
  });

  await step('Disable removes covers and restores visible content', async () => {
    await control('#toggle');
    await page.locator('blurrr-overlay').waitFor({ state: 'detached' });
    return capture('16-disabled', { '#public': false, '#email': false, '#credential': false, '#field': false, '#otp-field': false });
  });

  await step('Navigation clears activation and directory can start separately', async () => {
    await control('#toggle');
    await state();
    await page.goto([...fixtures.keys()][1]);
    assert.equal(await page.locator('blurrr-overlay').count(), 0);
    const baseline = await capture('17-directory-inactive', { '#admin-public': false, '#admin-email': false, '#admin-phone': false });
    await control('#toggle');
    await state();
    const expected = { '#admin-public': false, '#admin-email': true, '#admin-phone': true };
    const medium = await capture('18-directory-medium', expected);
    if (!models.includes('large')) return { baseline, medium };
    await choose('large');
    return { baseline, medium, large: await capture('19-directory-large', expected) };
  });
} catch (error) {
  stats.fatal = error.stack;
  console.error(error);
} finally {
  await context?.close();
  await rm(staging, { recursive: true, force: true });
  await writeFile(join(out, 'report.json'), JSON.stringify(stats, null, 2) + '\n');
}
if (stats.fatal || stats.checks.some(check => !check.pass)) process.exitCode = 1;
