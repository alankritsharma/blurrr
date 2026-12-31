(() => {
  if (globalThis.blurrrPageInstalled) return;
  globalThis.blurrrPageInstalled = true;

  const MODELS = ["small", "medium", "large"];
  const SKIP = new Set(["script", "style", "noscript", "template", "title", "option"]);
  const FIELD_TYPES = new Set(["text", "search", "url", "tel", "email", "password", "number", "date", "month", "week", "time", "datetime-local"]);
  const PRIVATE_TYPE = { password: "password", tel: "contact", email: "contact" };
  const CONTACT_PATTERNS = [
    /[A-Z0-9.!#$%&'*+/=?^_`{|}~-]+@(?:[A-Z0-9](?:[A-Z0-9-]*[A-Z0-9])?\.)+[A-Z]{2,63}\b/giu,
    /(?<![\p{L}\p{N}+])\+[1-9](?:[ .()\u00a0-]{0,3}\d){7,14}(?![\p{L}\p{N}])/gu,
  ];
  // Chrome paints custom highlights with the source text, including during
  // compositor scrolling when JavaScript has not received a scroll event.
  const MASK_COLOR = "#101113";
  const highlightName = "blurrr-redacted";
  const hiddenAttribute = "data-blurrr-element-cover";
  const maskSheet = new CSSStyleSheet();
  maskSheet.replaceSync(`
    ::highlight(${highlightName}) {
      color: ${MASK_COLOR} !important;
      background-color: ${MASK_COLOR} !important;
      text-shadow: none !important;
      text-decoration: none !important;
      -webkit-text-stroke-color: ${MASK_COLOR} !important;
      forced-color-adjust: none;
    }
    [${hiddenAttribute}] { opacity: 0 !important; }
  `);
  const styledRoots = new Set();
  let concealedElements = new Set();

  function installMaskSheet(root) {
    if (styledRoots.has(root)) return;
    root.adoptedStyleSheets = [...root.adoptedStyleSheets, maskSheet];
    styledRoots.add(root);
  }

  function clearSourceMasks() {
    CSS.highlights.delete(highlightName);
    for (const element of concealedElements) element.removeAttribute(hiddenAttribute);
    concealedElements.clear();
    for (const root of styledRoots) {
      root.adoptedStyleSheets = root.adoptedStyleSheets.filter(sheet => sheet !== maskSheet);
    }
    styledRoots.clear();
  }

  const MAX_RUN = 640;
  const BATCH_SIZE = 24;
  const SHOW_MS = 5_000;
  const ATTRIBUTES = [
    "class", "style", "hidden", "open", "popover", "type", "autocomplete", "name",
    "id", "value", "placeholder", "aria-label", "aria-labelledby", "contenteditable",
  ];

  let enabled = false;
  let emergency = false;
  let model = "medium";
  let host;
  let layer;
  let groups = [];
  let fields = [];
  let frames = [];
  let cache = new Map();
  let liveTexts = new Set();
  let activeScopes = [];
  let observer;
  let resizeObserver;
  let listeners;
  let observedShadows = new WeakSet();
  let poll;
  let repaintId;
  let rescanQueued = false;
  let target;
  let selectedRange;
  let warm = false;
  let error;
  let inFlight = false;
  let version = 0;
  let signature = "";
  let status = { enabled: false, emergency: false, model, phase: "off", count: 0, categories: {} };

  function shareStatus(categories = status.categories, pending = false) {
    status = {
      enabled, emergency, model,
      phase: emergency ? "emergency" : !enabled ? "off" : error ? "error" : !warm || pending ? "working" : "active",
      count: Object.values(categories).reduce((sum, count) => sum + count, 0),
      categories,
    };
    if (host) host.dataset.state = status.phase;
    const next = JSON.stringify(status);
    if (next === signature) return;
    signature = next;
    chrome.runtime.sendMessage({ target: "blurrr-popup", status }).catch(() => {});
  }

  function makeHost() {
    if (host) return;
    host = document.createElement("blurrr-overlay");
    host.setAttribute("aria-hidden", "true");
    host.setAttribute("popover", "manual");
    const shadow = host.attachShadow({ mode: "open" });
    const css = new CSSStyleSheet();
    css.replaceSync(`
      :host {
        all: initial !important;
        display: block !important;
        position: fixed !important;
        inset: 0 !important;
        width: 100% !important;
        height: 100% !important;
        max-width: none !important;
        max-height: none !important;
        margin: 0 !important;
        padding: 0 !important;
        border: 0 !important;
        background: transparent !important;
        pointer-events: none !important;
        overflow: hidden !important;
        z-index: 2147483647 !important;
        color-scheme: normal !important;
      }
      :host::backdrop { display: none !important; }
      #layer { position: absolute; inset: 0; pointer-events: none; }
      .mask { position: absolute; background: #101113; pointer-events: none; }
      .emergency { position: absolute; inset: 0; background: #090a0d; pointer-events: auto; }
    `);
    layer = document.createElement("div");
    layer.id = "layer";
    shadow.adoptedStyleSheets = [css];
    shadow.append(layer);
    mountHost();
  }

  function mountHost() {
    const parent = document.querySelector("dialog:modal") || document.fullscreenElement || document.documentElement;
    if (host.parentNode !== parent) parent.append(host);
    try {
      if (!host.matches(":popover-open")) host.showPopover();
    } catch {
      // Fixed positioning is also available on pages without an open popover.
    }
  }

  function listenOnPage() {
    if (listeners) return;
    listeners = new AbortController();
    const capture = { capture: true, passive: true, signal: listeners.signal };
    window.addEventListener("scroll", schedulePaint, capture);
    window.addEventListener("resize", schedulePaint, capture);
    window.visualViewport?.addEventListener("resize", schedulePaint, capture);
    window.visualViewport?.addEventListener("scroll", schedulePaint, capture);
    document.addEventListener("fullscreenchange", schedulePaint, capture);
    document.fonts?.addEventListener("loadingdone", schedulePaint, capture);
    document.addEventListener("load", schedulePaint, capture);
    document.addEventListener("transitionrun", schedulePaint, capture);
    document.addEventListener("animationstart", schedulePaint, capture);
    document.addEventListener("input", handleInput, capture);
    document.addEventListener("change", handleInput, capture);
    document.addEventListener("contextmenu", (event) => {
      target = event.composedPath().find((node) => node instanceof Element && node !== host);
      const selection = document.getSelection();
      selectedRange = selection && !selection.isCollapsed ? selection.getRangeAt(0).cloneRange() : undefined;
    }, capture);
    resizeObserver = new ResizeObserver(schedulePaint);
    resizeObserver.observe(document.documentElement);
    if (document.body) resizeObserver.observe(document.body);
    poll = setInterval(() => {
      if (enabled) {
        updateFields();
        schedulePaint();
      } else if (emergency && (!host?.isConnected || !host.matches(":popover-open"))) {
        schedulePaint();
      }
    }, 350);
  }

  function resetDetector() {
    version++;
    cache = new Map();
    error = undefined;
    warm = false;
    inFlight = false;
  }

  function turnOn(nextModel) {
    if (enabled && nextModel === model) return;
    if (MODELS.includes(nextModel)) model = nextModel;
    enabled = true;
    resetDetector();
    makeHost();
    listenOnPage();
    if (!observer) {
      observer = new MutationObserver((mutations) => {
        const pageChanges = mutations.filter(({ target }) => target !== host);
        if (pageChanges.some(({ type, attributeName }) => type !== "attributes" || attributeName === "value")) {
          clearReveals();
        }
        if (pageChanges.length) scheduleScan();
      });
    }
    scan();
  }

  function turnOff() {
    enabled = false;
    emergency = false;
    resetDetector();
    observer?.disconnect();
    observer = undefined;
    resizeObserver?.disconnect();
    resizeObserver = undefined;
    listeners?.abort();
    listeners = undefined;
    observedShadows = new WeakSet();
    clearInterval(poll);
    cancelAnimationFrame(repaintId);
    repaintId = undefined;
    clearSourceMasks();
    host?.remove();
    host = undefined;
    layer = undefined;
    groups = [];
    fields = [];
    frames = [];
    liveTexts.clear();
    activeScopes = [];
    selectedRange = undefined;
    target = undefined;
    shareStatus({});
  }

  function toggleEmergency() {
    emergency = !emergency;
    if (emergency) {
      makeHost();
      listenOnPage();
      paint();
    } else if (enabled) {
      paint();
    } else {
      turnOff();
    }
  }

  function scheduleScan() {
    if (!enabled || rescanQueued) return;
    rescanQueued = true;
    queueMicrotask(() => {
      rescanQueued = false;
      if (enabled) scan();
    });
  }

  function observe(root) {
    observer.observe(root, {
      childList: true, characterData: true, subtree: true, attributes: true,
      attributeFilter: ATTRIBUTES,
    });
  }

  function observeShadow(root) {
    observe(root);
    if (observedShadows.has(root)) return;
    observedShadows.add(root);
    const options = { capture: true, passive: true, signal: listeners.signal };
    root.addEventListener("scroll", schedulePaint, options);
    root.addEventListener("slotchange", scheduleScan, options);
  }

  function fieldType(element) {
    if (element instanceof HTMLInputElement && PRIVATE_TYPE[element.type]) return PRIVATE_TYPE[element.type];
    const labels = Array.from(element.labels || [], (label) => label.textContent);
    const labelledBy = (element.getAttribute("aria-labelledby") || "").split(/\s+/u)
      .map((id) => element.getRootNode().getElementById?.(id)?.textContent);
    const clue = [element.autocomplete, element.name, element.id, element.placeholder,
      element.getAttribute("aria-label"), ...labelledBy, ...labels].filter(Boolean).join(" ").toLowerCase();
    if (/password|passphrase|\bpin\b/u.test(clue)) return "password";
    if (/one-time-code|\botp\b|\b2fa\b|verification[\s_-]*code/u.test(clue)) return "otp";
    if (/cc-|ssn|social[\s_-]*security|credit[\s_-]*card|card[\s_-]*(?:number|expiry)|\bcvv\b|iban|account[\s_-]*number/u.test(clue)) return "number";
    if (/api[\s_-]*key|access[\s_-]*token|secret[\s_-]*key/u.test(clue)) return "key";
    if (/e[\s_-]*mail|\btel\b|phone|mobile[\s_-]*number/u.test(clue)) return "contact";
    if (/street-address|address-line|shipping[\s_-]*address|postal[\s_-]*code/u.test(clue)) return "address";
    if (/bday|\bdob\b|date[\s_-]*of[\s_-]*birth/u.test(clue)) return "birthdate";
    return undefined;
  }

  function scan() {
    groups = [];
    fields = [];
    frames = [];
    observer.disconnect();
    for (const root of styledRoots) {
      if (root !== document && !root.host.isConnected) {
        root.adoptedStyleSheets = root.adoptedStyleSheets.filter(sheet => sheet !== maskSheet);
        styledRoots.delete(root);
      }
    }
    observe(document.documentElement);
    if (!document.body) return;
    let group;
    const stack = [[document.body, document.body]];
    while (stack.length) {
      const [node, owner] = stack.pop();
      if (node.nodeType === Node.TEXT_NODE) {
        const value = node.data;
        if (!value) continue;
        if (!group || group.owner !== owner) {
          group = { owner, pieces: [], size: 0 };
          groups.push(group);
        }
        group.pieces.push({ node, value, start: group.size });
        group.size += value.length;
        continue;
      }
      if (!(node instanceof Element) || node === host || SKIP.has(node.localName)) continue;
      const display = getComputedStyle(node).display;
      if (display === "none") continue;
      if (node.localName === "iframe" || node.localName === "frame" || node.localName === "object" || node.localName === "embed") {
        frames.push(node);
        continue;
      }
      if (node instanceof HTMLTextAreaElement || node instanceof HTMLInputElement && FIELD_TYPES.has(node.type)) {
        const type = fieldType(node);
        const value = type ? "" : node.value;
        fields.push({ element: node, type, value: value.length <= MAX_RUN ? value : "", long: value.length > MAX_RUN });
        continue;
      }
      if (node.localName === "br") {
        group = undefined;
        continue;
      }
      const nextOwner = /^(inline|contents)/u.test(display) ? owner : node;
      const tree = node.shadowRoot || node;
      if (tree !== node) observeShadow(tree);
      const children = node.localName === "slot" && node.assignedNodes().length
        ? node.assignedNodes({ flatten: true }) : tree.childNodes;
      for (let index = children.length - 1; index >= 0; index--) {
        stack.push([children[index], nextOwner]);
      }
    }
    groups = groups.filter((item) => {
      const text = item.pieces.map(({ value }) => value).join("");
      if (!text.trim()) return false;
      item.runs = [];
      let start = 0;
      while (start < text.length) {
        let end = Math.min(start + MAX_RUN, text.length);
        if (end < text.length) {
          const boundary = text.lastIndexOf(" ", end);
          if (boundary > start + MAX_RUN * 0.75) end = boundary + 1;
        }
        const value = text.slice(start, end);
        if (value.trim()) item.runs.push({ start, end, value });
        start = end;
      }
      return true;
    });
    activeScopes = activeScopes.filter(connectedScope);
    reconcileCache();
    void infer();
    paint();
  }

  function clearReveals() {
    const count = activeScopes.length;
    activeScopes = activeScopes.filter(({ kind }) => kind !== "show");
    if (activeScopes.length !== count) schedulePaint();
  }

  function handleInput() {
    clearReveals();
    updateFields();
  }

  function updateFields() {
    if (!enabled) return;
    let changed = false;
    for (const field of fields) {
      if (field.type) continue;
      const { value } = field.element;
      const long = value.length > MAX_RUN;
      const candidate = long ? "" : value;
      if (candidate === field.value && long === field.long) continue;
      field.value = candidate;
      field.long = long;
      changed = true;
    }
    if (changed) {
      clearReveals();
      reconcileCache();
      void infer();
      paint();
    }
  }

  function reconcileCache() {
    const current = new Set();
    for (const { value } of fields) if (value.trim()) current.add(value);
    for (const { runs } of groups) for (const { value } of runs) current.add(value);
    for (const value of cache.keys()) if (!current.has(value)) cache.delete(value);
    liveTexts = current;
  }

  function supplementContacts(text, matches) {
    let spans = matches.filter(({ start, end, type }) => Number.isInteger(start) && Number.isInteger(end) &&
      start >= 0 && end <= text.length && end > start && typeof type === "string");
    for (const pattern of CONTACT_PATTERNS) {
      for (const match of text.matchAll(pattern)) {
        let start = match.index;
        let end = start + match[0].length;
        if (spans.some((span) => span.start <= start && span.end >= end)) continue;
        spans = spans.filter((span) => {
          if (span.type !== "contact" || span.end <= start || span.start >= end) return true;
          start = Math.min(start, span.start);
          end = Math.max(end, span.end);
          return false;
        });
        spans.push({ start, end, type: "contact" });
      }
    }
    return spans;
  }

  function unresolvedTexts() {
    const visible = new Set();
    const other = new Set();
    for (const field of fields) {
      if (field.value.trim() && !cache.has(field.value)) visible.add(field.value);
    }
    for (const item of groups) {
      const rect = item.owner.getBoundingClientRect();
      const candidates = rect.bottom > 0 && rect.top < innerHeight ? visible : other;
      for (const { value } of item.runs) {
        if (!cache.has(value)) candidates.add(value);
      }
    }
    return [...new Set([...visible, ...other])].slice(0, BATCH_SIZE);
  }

  async function infer() {
    if (inFlight || error || !enabled) return;
    const texts = unresolvedTexts();
    if (!texts.length && warm) return;
    const epoch = version;
    inFlight = true;
    try {
      const result = await chrome.runtime.sendMessage({ target: "blurrr-background", action: "infer", model, texts });
      if (epoch !== version) return;
      if (!Array.isArray(result?.results) || result.results.length !== texts.length) {
        throw new Error(result?.error);
      }
      for (const [index, value] of texts.entries()) {
        const spans = result.results[index];
        if (!Array.isArray(spans)) throw new Error("Invalid detector spans.");
        if (!liveTexts.has(value)) continue;
        cache.set(value, supplementContacts(value, spans));
      }
      warm = true;
    } catch {
      if (epoch === version) error = true;
    } finally {
      if (epoch === version) {
        inFlight = false;
        schedulePaint();
        if (!error) void infer();
      }
    }
  }

  function schedulePaint() {
    if (repaintId !== undefined || !host) return;
    repaintId = requestAnimationFrame(() => {
      repaintId = undefined;
      paint();
    });
  }

  function connectedScope(scope) {
    return scope.range ? scope.range.startContainer.isConnected && scope.range.endContainer.isConnected : scope.element?.isConnected;
  }

  function containsElement(parent, node) {
    for (let current = node; current; current = current.parentNode || current.host) {
      if (current === parent) return true;
    }
    return false;
  }

  function overlapsRange(one, two) {
    try {
      return one.compareBoundaryPoints(Range.END_TO_START, two) < 0 &&
        one.compareBoundaryPoints(Range.START_TO_END, two) > 0;
    } catch {
      return false;
    }
  }

  function scopeMatches(scope, element, range) {
    if (scope.element) return containsElement(scope.element, element);
    return range ? overlapsRange(scope.range, range) : scope.range.intersectsNode(element);
  }

  function currentScope(useSelection) {
    if (useSelection && selectedRange && !selectedRange.collapsed &&
        selectedRange.startContainer.isConnected && selectedRange.endContainer.isConnected) {
      return { range: selectedRange.cloneRange() };
    }
    if (target?.isConnected && target !== document.documentElement && target !== document.body) return { element: target };
    return undefined;
  }

  function manualAction(action, useSelection) {
    if (!enabled) return;
    const scope = currentScope(useSelection);
    if (!scope) return;
    if (action === "show" && !window.confirm("Reveal this area for 5 seconds? Anyone viewing the shared tab may see it.")) return;
    const pivot = scope.element || scope.range.commonAncestorContainer;
    activeScopes = activeScopes.filter((previous) => {
      if (action === "show" && previous.kind === "manual") return true;
      return !scopeMatches(previous, pivot, scope.range) &&
        !(previous.element && scope.element && containsElement(scope.element, previous.element));
    });
    if (action === "hide") activeScopes.push({ ...scope, kind: "manual" });
    if (action === "show") {
      const temporary = { ...scope, kind: "show", expires: Date.now() + SHOW_MS };
      activeScopes.push(temporary);
      setTimeout(() => {
        if (!activeScopes.includes(temporary)) return;
        activeScopes = activeScopes.filter((item) => item !== temporary);
        schedulePaint();
      }, SHOW_MS);
    }
    paint();
  }

  function rangeForPiece(piece, start, end) {
    if (piece.node.data !== piece.value) return undefined;
    const from = Math.max(start - piece.start, 0);
    const to = Math.min(end - piece.start, piece.value.length);
    if (to <= from) return undefined;
    const range = document.createRange();
    range.setStart(piece.node, from);
    range.setEnd(piece.node, to);
    return range;
  }

  function remainingRanges(range, element, reveals) {
    let parts = [range];
    for (const reveal of reveals) {
      let revealed = reveal.range;
      if (reveal.element) {
        if (containsElement(reveal.element, element)) return [];
        revealed = document.createRange();
        revealed.selectNodeContents(reveal.element);
      }
      parts = parts.flatMap((part) => {
        if (!overlapsRange(revealed, part)) return [part];
        const fragments = [];
        if (part.comparePoint(revealed.startContainer, revealed.startOffset) === 0) {
          const before = part.cloneRange();
          before.setEnd(revealed.startContainer, revealed.startOffset);
          if (!before.collapsed) fragments.push(before);
        }
        if (part.comparePoint(revealed.endContainer, revealed.endOffset) === 0) {
          const after = part.cloneRange();
          after.setStart(revealed.endContainer, revealed.endOffset);
          if (!after.collapsed) fragments.push(after);
        }
        return fragments;
      });
    }
    return parts;
  }

  function parentElement(node) {
    return node.parentElement || node.parentNode?.host;
  }

  function clippedBounds(element, boundsCache) {
    if (!element) return { left: 0, top: 0, right: innerWidth, bottom: innerHeight };
    if (boundsCache.has(element)) return boundsCache.get(element);
    const parent = parentElement(element);
    const bounds = { ...clippedBounds(parent, boundsCache) };
    const style = getComputedStyle(element);
    const clipsX = /hidden|auto|scroll|clip/u.test(style.overflowX);
    const clipsY = /hidden|auto|scroll|clip/u.test(style.overflowY);
    if ((clipsX || clipsY) && element !== document.body && element !== document.documentElement) {
      const box = element.getBoundingClientRect();
      if (clipsX) {
        bounds.left = Math.max(bounds.left, box.left);
        bounds.right = Math.min(bounds.right, box.right);
      }
      if (clipsY) {
        bounds.top = Math.max(bounds.top, box.top);
        bounds.bottom = Math.min(bounds.bottom, box.bottom);
      }
    }
    boundsCache.set(element, bounds);
    return bounds;
  }

  function paint() {
    if (!host) return;
    mountHost();
    const fragment = document.createDocumentFragment();
    if (emergency) {
      const cover = document.createElement("div");
      cover.className = "emergency";
      fragment.append(cover);
      layer.replaceChildren(fragment);
      shareStatus();
      return;
    }
    activeScopes = activeScopes.filter((scope) => connectedScope(scope) && (!scope.expires || scope.expires > Date.now()));
    const known = activeScopes.filter(({ kind }) => kind === "show");
    const categories = {};
    let pending = false;
    const boundsCache = new Map();
    const sourceHighlight = new Highlight();
    sourceHighlight.priority = 1000;
    const elementsToConceal = new Set();
    installMaskSheet(document);

    function addRange(range) {
      installMaskSheet(range.startContainer.getRootNode());
      sourceHighlight.add(range);
    }

    function appendMask(rects, element, kind, type) {
      const bounds = clippedBounds(parentElement(element), boundsCache);
      if (getComputedStyle(element).visibility !== "visible") return false;
      let painted = false;
      for (const rect of rects) {
        const left = Math.max(Math.floor(rect.left) - 1, bounds.left);
        const top = Math.max(Math.floor(rect.top) - 1, bounds.top);
        const right = Math.min(Math.ceil(rect.right) + 1, bounds.right);
        const bottom = Math.min(Math.ceil(rect.bottom) + 1, bounds.bottom);
        if (right <= left || bottom <= top || !rect.width || !rect.height) continue;
        const mask = document.createElement("div");
        mask.className = "mask";
        mask.dataset.kind = kind;
        if (type) mask.dataset.type = type;
        mask.style.left = `${left}px`;
        mask.style.top = `${top}px`;
        mask.style.width = `${right - left}px`;
        mask.style.height = `${bottom - top}px`;
        fragment.append(mask);
        painted = true;
      }
      return painted;
    }

    function addElement(element, kind, type) {
      if (!element.isConnected || known.some((scope) => scope.element && containsElement(scope.element, element))) return;
      installMaskSheet(element.getRootNode());
      elementsToConceal.add(element);
      const painted = appendMask(element.getClientRects(), element, kind, type);
      if (painted && type) categories[type] = (categories[type] || 0) + 1;
    }

    for (const field of fields) {
      if (field.type) {
        addElement(field.element, "field", field.type);
        continue;
      }
      if (field.long) {
        addElement(field.element, "field", "sensitive");
        continue;
      }
      if (!field.value.trim()) continue;
      const spans = cache.get(field.value);
      pending ||= !spans;
      if (spans?.length) addElement(field.element, "field", spans[0].type);
      else if (!spans) addElement(field.element, "pending");
    }
    for (const frame of frames) addElement(frame, "frame", "embedded");
    for (const group of groups) {
      if (!group.owner.isConnected) continue;
      for (const run of group.runs) {
        const matches = cache.get(run.value);
        pending ||= !matches;
        const spans = matches || [{ start: 0, end: run.value.length }];
        for (const span of spans) {
          let painted = false;
          for (const piece of group.pieces) {
            const element = parentElement(piece.node);
            const range = element && rangeForPiece(piece, run.start + span.start, run.start + span.end);
            if (!range) continue;
            for (const cover of remainingRanges(range, element, known)) {
              addRange(cover);
              painted = appendMask(cover.getClientRects(), element, matches ? "detected" : "pending", span.type) || painted;
            }
          }
          if (painted && span.type) categories[span.type] = (categories[span.type] || 0) + 1;
        }
      }
    }
    for (const scope of activeScopes) {
      if (scope.kind !== "manual") continue;
      if (scope.element) addElement(scope.element, "manual", "manual");
      if (scope.range) {
        const element = scope.range.commonAncestorContainer instanceof Element
          ? scope.range.commonAncestorContainer : parentElement(scope.range.commonAncestorContainer);
        const parts = element ? remainingRanges(scope.range, element, known) : [];
        const rects = parts.flatMap((range) => {
          addRange(range);
          return [...range.getClientRects()];
        });
        if (element && appendMask(rects, element, "manual", "manual")) {
          categories.manual = (categories.manual || 0) + 1;
        }
      }
    }
    CSS.highlights.set(highlightName, sourceHighlight);
    for (const element of elementsToConceal) element.setAttribute(hiddenAttribute, "");
    for (const element of concealedElements) {
      if (!elementsToConceal.has(element)) element.removeAttribute(hiddenAttribute);
    }
    concealedElements = elementsToConceal;
    layer.replaceChildren(fragment);
    shareStatus(categories, pending);
    if (document.getAnimations().some(({ playState }) => playState === "running")) schedulePaint();
  }

  chrome.runtime.onMessage.addListener((message, _sender, reply) => {
    if (message?.target !== "blurrr-page") return;
    if (message.action === "enable" || message.action === "set-model" && enabled) turnOn(message.model);
    else if (message.action === "disable") turnOff();
    else if (message.action === "emergency") toggleEmergency();
    else if (["hide", "show", "auto"].includes(message.action)) manualAction(message.action, message.selection);
    reply(status);
  });
})();
