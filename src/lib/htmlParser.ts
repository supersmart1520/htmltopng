import type {
  EditableObject,
  ImageObject,
  ShapeObject,
  Slide,
  TextObject,
} from "./types";

// ============================================================================
// parseHtmlToSlide
//
// Strategy: render the uploaded HTML in a hidden offscreen iframe, let the
// browser do layout, then walk the DOM and classify each meaningful element
// into a flat list of editable objects with absolute coords.
//
// The source HTML's body `width`/`height` (e.g. 1080x1350 cards) becomes the
// slide dimensions. If not present we fall back to the iframe clientRect.
// ============================================================================

const uid = () =>
  `obj-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

const parseColor = (v: string): string => {
  // Normalize CSS colors to #rrggbb / rgba() passthrough.
  // Konva accepts both so we leave rgba() alone; we only strip "transparent"/empty.
  if (!v || v === "transparent" || v === "rgba(0, 0, 0, 0)") return "";
  return v;
};

const parsePx = (v: string): number => {
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : 0;
};

const hasMeaningfulBackground = (style: CSSStyleDeclaration): boolean => {
  const bg = style.backgroundColor;
  if (bg && bg !== "rgba(0, 0, 0, 0)" && bg !== "transparent") return true;
  const img = style.backgroundImage;
  if (img && img !== "none") return true;
  return false;
};

const hasBorder = (style: CSSStyleDeclaration): boolean => {
  const w = parsePx(style.borderTopWidth);
  return w > 0 && style.borderTopStyle !== "none";
};

const getDirectText = (el: Element): string => {
  let text = "";
  el.childNodes.forEach((n) => {
    if (n.nodeType === Node.TEXT_NODE) text += n.textContent ?? "";
  });
  return text.trim();
};

// Recursively extract text from an element, preserving <br> as newlines
// and keeping whitespace collapsed to single spaces (except newlines).
const extractTextWithBreaks = (el: Element): string => {
  let text = "";
  el.childNodes.forEach((node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      text += (node.textContent ?? "").replace(/[ \t\r\f]+/g, " ");
    } else if (node.nodeType === Node.ELEMENT_NODE) {
      const e = node as Element;
      const tag = e.tagName.toLowerCase();
      if (tag === "br") text += "\n";
      else if (tag === "style" || tag === "script") {
        // skip
      } else text += extractTextWithBreaks(e);
    }
  });
  // Collapse multiple spaces but preserve newlines
  return text.replace(/[ \t]+/g, " ").replace(/\n +/g, "\n").replace(/ +\n/g, "\n").trim();
};

const getAllText = (el: Element): string => (el.textContent ?? "").trim();

// Classify how an element should be emitted.
// - "text": has visible text content (may also be styled → emit shape beneath)
// - "shape": styled container without direct text but with rich children (recurse)
// - "shape-leaf": styled container with no text and no children (e.g., .tl-dot)
// - "skip": no styling, no text (just recurse)
type Classify = "text" | "shape" | "shape-leaf" | "skip";

const classify = (el: Element, style: CSSStyleDeclaration): Classify => {
  const tag = el.tagName.toLowerCase();

  if (tag === "br" || tag === "style" || tag === "script" || tag === "link" || tag === "meta")
    return "skip";
  if (tag === "img") return "skip"; // handled separately

  const children = Array.from(el.children);
  const hasRichChildren = children.some((c) => getAllText(c).length > 0);
  const directText = getDirectText(el);
  const styled = hasMeaningfulBackground(style) || hasBorder(style);

  // Element has its own direct text — treat it as a text element.
  // We include cases with child elements too (like <div>A<span>B</span>C</div>),
  // because Konva text can't render mixed inline styling anyway, so we flatten.
  if (directText.length > 0) {
    return "text";
  }

  // No direct text, but contains text-bearing children — this is a container.
  if (hasRichChildren) {
    return styled ? "shape" : "skip";
  }

  // Empty element — only interesting if it has a background (decorative dot, line, circle).
  if (styled) return "shape-leaf";

  return "skip";
};

const buildText = (
  el: Element,
  rect: DOMRect,
  style: CSSStyleDeclaration,
  root: DOMRect,
): TextObject => {
  const fontWeight = parseInt(style.fontWeight, 10) || 400;
  const fontSize = parsePx(style.fontSize) || 16;
  const lineHeightStr = style.lineHeight;
  const lineHeight =
    lineHeightStr === "normal"
      ? 1.2
      : parsePx(lineHeightStr) / fontSize || 1.2;

  const align = style.textAlign as TextObject["textAlign"];
  const textAlign = (["left", "center", "right"] as const).includes(
    align as TextObject["textAlign"],
  )
    ? align
    : "left";

  const text = extractTextWithBreaks(el);
  const displayKind = style.display;
  const isInline = displayKind.startsWith("inline");
  const isMultiLine = text.includes("\n");

  // Inline elements often report a tight rect. Pad the width generously so
  // Konva doesn't clip short labels when font metrics differ. We also bias
  // per-char width for CJK (fullwidth ~= 1em, latin ~= 0.6em).
  const cjkCount = (text.match(/[\u3040-\u30FF\u3400-\u9FFF\uAC00-\uD7AF]/g) || []).length;
  const latinCount = text.length - cjkCount;
  const estimatedTextWidth = cjkCount * fontSize + latinCount * fontSize * 0.62;

  const paddedWidth = isInline
    ? Math.max(Math.round(rect.width + fontSize * 2), Math.round(estimatedTextWidth + fontSize))
    : Math.max(10, Math.round(rect.width));

  // Single-line short labels: let Konva auto-size so bold font metrics don't clip.
  const isSingleLineLabel =
    !isMultiLine && text.length <= 24 && rect.height < fontSize * 2.2;

  return {
    id: uid(),
    type: "text",
    name: el.tagName.toLowerCase() + (el.className ? `.${String(el.className).split(" ")[0]}` : ""),
    visible: true,
    locked: false,
    x: Math.round(rect.left - root.left),
    y: Math.round(rect.top - root.top),
    width: paddedWidth,
    height: Math.max(fontSize, Math.round(rect.height)),
    rotation: 0,
    opacity: parseFloat(style.opacity) || 1,
    text,
    fontFamily: style.fontFamily.replace(/["']/g, "").split(",")[0].trim() || "sans-serif",
    fontSize,
    fontWeight,
    fontStyle: style.fontStyle === "italic" ? "italic" : "normal",
    color: parseColor(style.color) || "#ffffff",
    textAlign,
    letterSpacing:
      style.letterSpacing === "normal" ? 0 : parsePx(style.letterSpacing),
    lineHeight,
    autoWidth: isSingleLineLabel,
  };
};

const buildShape = (
  el: Element,
  rect: DOMRect,
  style: CSSStyleDeclaration,
  root: DOMRect,
): ShapeObject => {
  const br = parsePx(style.borderTopLeftRadius);
  const fillColor = parseColor(style.backgroundColor);
  const strokeColor = hasBorder(style) ? parseColor(style.borderTopColor) : "";
  const strokeWidth = hasBorder(style) ? parsePx(style.borderTopWidth) : 0;

  return {
    id: uid(),
    type: "shape",
    name: `${el.tagName.toLowerCase()} shape`,
    visible: true,
    locked: false,
    x: Math.round(rect.left - root.left),
    y: Math.round(rect.top - root.top),
    width: Math.round(rect.width),
    height: Math.round(rect.height),
    rotation: 0,
    opacity: parseFloat(style.opacity) || 1,
    fill: fillColor || "#1A2332",
    stroke: strokeColor,
    strokeWidth,
    cornerRadius: br,
    gradientCss: style.backgroundImage !== "none" ? style.backgroundImage : undefined,
  };
};

const buildImage = async (
  el: HTMLImageElement,
  rect: DOMRect,
  style: CSSStyleDeclaration,
  root: DOMRect,
): Promise<ImageObject> => {
  const src = await imageToDataURL(el.src);
  return {
    id: uid(),
    type: "image",
    name: el.alt || "image",
    visible: true,
    locked: false,
    x: Math.round(rect.left - root.left),
    y: Math.round(rect.top - root.top),
    width: Math.round(rect.width),
    height: Math.round(rect.height),
    rotation: 0,
    opacity: parseFloat(style.opacity) || 1,
    src,
  };
};

// Extract url(...) from CSS background-image. Returns null if it's a gradient or none.
const extractBgImageUrl = (bgImage: string): string | null => {
  if (!bgImage || bgImage === "none") return null;
  // Match url("...") or url('...') or url(...) but NOT gradient functions
  const m = bgImage.match(/url\(["']?([^"')]+)["']?\)/);
  if (!m) return null;
  const url = m[1];
  // Skip data: gradients encoded as SVG, or gradient-like patterns
  if (url.startsWith("data:image/svg+xml")) return null;
  return url;
};

// Build an ImageObject from a CSS background-image
const buildBgImage = async (
  el: Element,
  rect: DOMRect,
  style: CSSStyleDeclaration,
  root: DOMRect,
  bgUrl: string,
): Promise<ImageObject> => {
  const src = await imageToDataURL(bgUrl);
  const tag = el.tagName.toLowerCase();
  const cls = el.className ? `.${String(el.className).split(" ")[0]}` : "";
  return {
    id: uid(),
    type: "image",
    name: `${tag}${cls} bg`,
    visible: true,
    locked: false,
    x: Math.round(rect.left - root.left),
    y: Math.round(rect.top - root.top),
    width: Math.round(rect.width),
    height: Math.round(rect.height),
    rotation: 0,
    opacity: parseFloat(style.opacity) || 1,
    src,
  };
};

const imageToDataURL = async (src: string): Promise<string> => {
  // Best-effort convert to dataURL so our canvas export isn't blocked by CORS.
  // If the image is already a dataURL or local blob, return as-is.
  if (src.startsWith("data:") || src.startsWith("blob:")) return src;
  try {
    const res = await fetch(src, { mode: "cors" });
    const blob = await res.blob();
    return await new Promise<string>((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result as string);
      r.onerror = reject;
      r.readAsDataURL(blob);
    });
  } catch {
    return src; // fallback — may taint canvas
  }
};

// ============================================================================
// Main entry: parseHtmlToSlide
// ============================================================================

export async function parseHtmlToSlide(
  html: string,
  filename: string,
): Promise<Slide> {
  const iframe = document.createElement("iframe");
  iframe.style.position = "fixed";
  iframe.style.left = "-99999px";
  iframe.style.top = "0";
  iframe.style.width = "1080px";
  iframe.style.height = "1350px";
  iframe.style.border = "0";
  iframe.style.visibility = "hidden";
  iframe.srcdoc = html;
  document.body.appendChild(iframe);

  // Wait for iframe to load
  await new Promise<void>((resolve) => {
    iframe.addEventListener("load", () => resolve(), { once: true });
  });

  try {
    const doc = iframe.contentDocument!;

    // Give fonts + layout a tick to settle
    await new Promise((r) => setTimeout(r, 80));
    if (doc.fonts && (doc.fonts as FontFaceSet).ready) {
      try {
        await (doc.fonts as FontFaceSet).ready;
      } catch {
        /* ignore */
      }
    }
    await new Promise((r) => setTimeout(r, 40));

    const body = doc.body;
    const bodyStyle = iframe.contentWindow!.getComputedStyle(body);
    const rootRect = body.getBoundingClientRect();

    const width = Math.round(rootRect.width) || 1080;
    const height = Math.round(rootRect.height) || 1350;

    // Match iframe to body size so nothing gets clipped.
    iframe.style.width = `${width}px`;
    iframe.style.height = `${height}px`;

    const slideBg = parseColor(bodyStyle.backgroundColor) || "#0D1117";

    const objects: EditableObject[] = [];
    const pending: Promise<void>[] = [];

    // Body-level background image (e.g., full-bleed card background)
    const bodyBgUrl = extractBgImageUrl(bodyStyle.backgroundImage);
    if (bodyBgUrl) {
      pending.push(
        buildBgImage(body, rootRect, bodyStyle, rootRect, bodyBgUrl).then((o) => {
          o.name = "slide bg image";
          objects.unshift(o); // behind everything
        }),
      );
    }

    const walk = (el: Element) => {
      const win = iframe.contentWindow!;
      const style = win.getComputedStyle(el);

      if (style.display === "none" || style.visibility === "hidden") return;

      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const tag = el.tagName.toLowerCase();

      if (tag === "img") {
        pending.push(
          buildImage(el as HTMLImageElement, rect, style, rootRect).then((o) =>
            void objects.push(o),
          ),
        );
        return;
      }

      const kind = classify(el, style);
      const styled = hasMeaningfulBackground(style) || hasBorder(style);

      // Check for CSS background-image: url(...) on ANY element
      const bgUrl = extractBgImageUrl(style.backgroundImage);
      if (bgUrl) {
        pending.push(
          buildBgImage(el, rect, style, rootRect, bgUrl).then((o) =>
            void objects.push(o),
          ),
        );
      }

      if (kind === "text") {
        // If the element is also styled (bg, border), emit shape FIRST (below text)
        if (styled) {
          objects.push(buildShape(el, rect, style, rootRect));
        }
        objects.push(buildText(el, rect, style, rootRect));
        return; // don't recurse — text already covers all descendants
      }

      if (kind === "shape") {
        objects.push(buildShape(el, rect, style, rootRect));
        // Recurse into children to get nested elements
        for (const child of Array.from(el.children)) {
          walk(child);
        }
        return;
      }

      if (kind === "shape-leaf") {
        objects.push(buildShape(el, rect, style, rootRect));
        return; // no children to recurse
      }

      // "skip" — just recurse
      for (const child of Array.from(el.children)) {
        walk(child);
      }
    };

    walk(body);
    await Promise.all(pending);

    // Stable z-order: roughly DOM-order (top of stack = later in array)
    // objects[] already matches DOM traversal order.
    const slide: Slide = {
      id: `slide-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      name: filename.replace(/\.html?$/i, ""),
      width,
      height,
      background: slideBg,
      objects,
    };

    return slide;
  } finally {
    iframe.remove();
  }
}

// ============================================================================
// readFileAsText — small helper for the upload zone
// ============================================================================
export const readFileAsText = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = reject;
    r.readAsText(file);
  });
