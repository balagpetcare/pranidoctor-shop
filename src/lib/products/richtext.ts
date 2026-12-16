/** Simple formatted text for product content: bold, italic, underline, lists, links. Stored as small HTML. */
const ALLOWED = new Set(["P", "BR", "B", "STRONG", "I", "EM", "U", "UL", "OL", "LI", "A"]);
const RENAME: Record<string, string> = { DIV: "P", H1: "P", H2: "P", H3: "P", H4: "P", H5: "P", H6: "P" };

const escapeHtml = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Older records are plain text with line breaks. Turns them into editor HTML; real HTML passes through cleaned. */
export function toEditorHtml(value: string | null | undefined): string {
  const v = (value ?? "").trim();
  if (!v) return "";
  if (/<\/?(p|br|b|strong|i|em|u|ul|ol|li|a)\b/i.test(v) || /&(lt|gt|amp);/.test(v)) return sanitizeHtml(v);
  return v
    .split(/\n{2,}/)
    .map((para) => `<p>${escapeHtml(para).replace(/\n/g, "<br>")}</p>`)
    .join("");
}

export function isEmptyHtml(html: string): boolean {
  return html.replace(/<(?!img)[^>]*>/gi, "").replace(/&nbsp;/g, " ").trim() === "";
}

function walk(node: Node, doc: Document): Node {
  const frag = doc.createDocumentFragment();
  node.childNodes.forEach((child) => {
    if (child.nodeType === Node.TEXT_NODE) {
      frag.appendChild(doc.createTextNode(child.textContent ?? ""));
      return;
    }
    if (child.nodeType !== Node.ELEMENT_NODE) return;
    const el = child as Element;
    const name = el.tagName.toUpperCase();
    if (name === "SCRIPT" || name === "STYLE") return;
    const tag = RENAME[name] ?? name;
    const inner = walk(el, doc);
    if (!ALLOWED.has(tag)) {
      frag.appendChild(inner); // unknown tag: keep its text only
      return;
    }
    const out = doc.createElement(tag.toLowerCase());
    if (tag === "A") {
      const href = el.getAttribute("href") ?? "";
      if (/^(https?:\/\/|mailto:)/i.test(href)) {
        out.setAttribute("href", href);
        out.setAttribute("target", "_blank");
        out.setAttribute("rel", "noopener noreferrer");
      }
    }
    if (tag !== "BR") out.appendChild(inner);
    frag.appendChild(out);
  });
  return frag;
}

/** Keeps only the formatting above; everything else (scripts, styles, event attributes) is dropped. */
export function sanitizeHtml(html: string): string {
  if (typeof DOMParser === "undefined") return html;
  const doc = new DOMParser().parseFromString(`<body>${html}</body>`, "text/html");
  const holder = doc.createElement("div");
  holder.appendChild(walk(doc.body, doc));
  const out = holder.innerHTML.trim();
  return isEmptyHtml(out) ? "" : out;
}
