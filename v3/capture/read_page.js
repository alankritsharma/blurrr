// Returns the text a viewer can see in this tab. It runs only when you ask for a capture.
// A blur tool should reuse this file, so that the test set matches what the tool really reads.
(async () => {
  const SKIP = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE", "TITLE", "DESC", "CANVAS", "VIDEO", "AUDIO", "OBJECT"]);
  const NO_TEXT = new Set(["checkbox", "radio", "range", "color", "file", "image", "hidden"]);
  const STRENGTH = { "": 0, " ": 1, "\t": 2, "\n": 3 };
  const pieces = [];

  function gapFor(display) {
    if (display === "inline" || display === "contents" || display.startsWith("ruby")) return "";
    if (display.startsWith("inline")) return " ";
    return display === "table-cell" ? "\t" : "\n";
  }

  function controlText(node, style) {
    const tag = node.tagName;
    if (tag === "SELECT") return [...node.selectedOptions].map(option => option.text).join("\n");
    if (tag !== "INPUT" && tag !== "TEXTAREA") return null;
    if (NO_TEXT.has(node.type)) return "";
    // A masked field shows dots, so its real value is never read.
    const masked = node.type === "password" || style.webkitTextSecurity !== "none";
    return masked && node.value ? "•".repeat(node.value.length) : node.value || node.placeholder;
  }

  // Chrome opens closed shadow roots for extensions, but throws on SVG icons.
  function shadowOf(node) {
    if (node.shadowRoot) return node.shadowRoot;
    try { return globalThis.chrome?.dom?.openOrClosedShadowRoot(node); } catch { return null; }
  }

  function childrenOf(node) {
    if (node.tagName === "SLOT") {
      const assigned = node.assignedNodes({ flatten: true });
      if (assigned.length) return assigned;
    }
    return (shadowOf(node) ?? node).childNodes;
  }

  function visit(node, box) {
    if (node.nodeType === Node.TEXT_NODE) return void (box && pieces.push({ node, box }));
    if (node.nodeType !== Node.ELEMENT_NODE || SKIP.has(node.tagName.toUpperCase())) return;
    const style = getComputedStyle(node);
    if (style.display === "none") return;
    if (node.tagName === "BR") return void pieces.push({ gap: "\n" });
    const gap = gapFor(style.display);
    const inside = style.display === "contents" ? box : node;
    const control = controlText(node, style);
    pieces.push({ gap });
    if (control !== null) pieces.push({ box: node, control });
    else if (node.tagName === "IFRAME" || node.tagName === "FRAME") {
      const page = node.contentDocument;      // Null when the frame belongs to another site.
      if (page?.body) visit(page.body, null);
      else pieces.push({ box: node, frame: true });
    } else for (const child of childrenOf(node)) visit(child, inside);
    pieces.push({ gap });
  }
  visit(document.body, null);

  // The browser works out what is scrolled away or clipped by a parent.
  const boxes = await new Promise((resolve, reject) => {
    const targets = new Set(pieces.map(piece => piece.box).filter(Boolean));
    if (!targets.size) return resolve(new Map());
    const observer = new IntersectionObserver(entries => {
      observer.disconnect();
      resolve(new Map(entries.map(entry => [entry.target, entry])));
    });
    targets.forEach(target => observer.observe(target));
    setTimeout(() => reject(new Error("The page did not respond. Bring it to the front and try again.")), 4000);
  });
  const shown = box => {
    const entry = boxes.get(box);
    return entry?.isIntersecting && entry.intersectionRect.width > 1 && entry.intersectionRect.height > 1
      && box.checkVisibility({ opacityProperty: true, visibilityProperty: true, contentVisibilityAuto: true });
  };

  // Long text is often only partly on screen. Keep the words whose line is showing.
  function visibleWords(node, entry) {
    if (entry.intersectionRatio > 0.99 || !node.data.trim()) return node.data;
    const { top, bottom } = entry.intersectionRect, range = node.ownerDocument.createRange();
    let kept = "";
    for (const match of node.data.matchAll(/(\s*)(\S+)(\s*$)?/g)) {
      const start = match.index + match[1].length;
      range.setStart(node, start);
      range.setEnd(node, start + match[2].length);
      const middle = [...range.getClientRects()].map(rect => (rect.top + rect.bottom) / 2);
      if (middle.some(y => y >= top && y <= bottom)) kept += match[0];
    }
    return kept;
  }

  let text = "", gap = "", unreadFrames = 0;
  for (const piece of pieces) {
    if (!piece.box) {
      if (STRENGTH[piece.gap] > STRENGTH[gap]) gap = piece.gap;
      continue;
    }
    if (!shown(piece.box)) continue;
    if (piece.frame) {
      const { width, height } = boxes.get(piece.box).intersectionRect;
      unreadFrames += width > 40 && height > 20;
      continue;
    }
    const keepsSpaces = piece.control !== undefined || getComputedStyle(piece.box).whiteSpaceCollapse !== "collapse";
    let words = piece.control ?? visibleWords(piece.node, boxes.get(piece.box));
    if (!keepsSpaces) {
      words = words.replace(/[ \t\r\n\f]+/g, " ");
      if (gap || !text || /\s$/.test(text)) words = words.replace(/^ /, "");
    }
    if (!words) continue;
    if (gap && text) text = text.replace(/ +$/, "") + gap;
    gap = "";
    text += words;
  }
  return {
    text: text.replace(/\r\n?/g, "\n").replace(/[^\S\n]+$/gm, "").replace(/\n{3,}/g, "\n\n").trim(),
    host: location.hostname.replace(/^www\./, "") || "local file",
    lang: (document.documentElement.lang || "en").slice(0, 2).toLowerCase(),
    unreadFrames,
  };
})();
