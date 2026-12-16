"use client";

import { useEffect, useRef } from "react";

import { isEmptyHtml, sanitizeHtml, toEditorHtml } from "@/lib/products/richtext";
import { useBi } from "@/lib/products/text";

type Cmd = { cmd: string; label: string; title: [string, string]; style?: React.CSSProperties };

const BUTTONS: Cmd[] = [
  { cmd: "bold", label: "B", title: ["Bold", "মোটা"], style: { fontWeight: 700 } },
  { cmd: "italic", label: "I", title: ["Italic", "বাঁকা"], style: { fontStyle: "italic" } },
  { cmd: "underline", label: "U", title: ["Underline", "আন্ডারলাইন"], style: { textDecoration: "underline" } },
  { cmd: "insertUnorderedList", label: "•≡", title: ["Bulleted list", "বুলেট তালিকা"] },
  { cmd: "insertOrderedList", label: "1.≡", title: ["Numbered list", "নম্বর তালিকা"] },
];

/**
 * A small formatted-text box (bold, italic, underline, lists, links). Works with plain text from older records.
 * Pasted text is inserted as plain text, so no foreign styles come in.
 */
export function RichTextEditor({
  value,
  onChange,
  minHeight = 120,
  placeholder,
}: Readonly<{ value: string; onChange: (html: string) => void; minHeight?: number; placeholder?: string }>) {
  const bi = useBi();
  const ref = useRef<HTMLDivElement>(null);
  const lastEmitted = useRef<string | null>(null);

  // Load the value (and reload it when the parent changes it from outside, e.g. after a save)
  useEffect(() => {
    const el = ref.current;
    if (!el || value === lastEmitted.current) return;
    const html = toEditorHtml(value);
    if (el.innerHTML !== html) el.innerHTML = html;
  }, [value]);

  const emit = () => {
    const el = ref.current;
    if (!el) return;
    const html = isEmptyHtml(el.innerHTML) ? "" : sanitizeHtml(el.innerHTML);
    lastEmitted.current = html;
    onChange(html);
  };

  const run = (cmd: string, arg?: string) => {
    ref.current?.focus();
    document.execCommand(cmd, false, arg);
    emit();
  };

  const link = () => {
    const url = window.prompt(bi("Link address (https://…)", "লিংকের ঠিকানা (https://…)"), "https://");
    if (url && /^(https?:\/\/|mailto:)/i.test(url.trim())) run("createLink", url.trim());
  };

  return (
    <div className="border rounded bg-white">
      <style>{`.pd-rte:empty:before{content:attr(data-placeholder);color:#9aa0ab}.pd-rte ul,.pd-rte ol{padding-left:1.5rem;margin-bottom:.5rem}.pd-rte p{margin-bottom:.5rem}.pd-rte:focus{outline:none}`}</style>
      <div className="d-flex gap-1 flex-wrap p-1 border-bottom bg-light rounded-top" role="toolbar">
        {BUTTONS.map((b) => (
          <button
            key={b.cmd}
            type="button"
            className="btn btn-sm btn-light border-0 px-2"
            style={b.style}
            title={bi(b.title[0], b.title[1])}
            aria-label={bi(b.title[0], b.title[1])}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => run(b.cmd)}
          >
            {b.label}
          </button>
        ))}
        <button type="button" className="btn btn-sm btn-light border-0 px-2" title={bi("Add link", "লিংক দিন")} onMouseDown={(e) => e.preventDefault()} onClick={link}>
          {bi("Link", "লিংক")}
        </button>
        <button type="button" className="btn btn-sm btn-light border-0 px-2" title={bi("Remove formatting", "ফরম্যাট সরান")} onMouseDown={(e) => e.preventDefault()} onClick={() => run("removeFormat")}>
          {bi("Clear", "পরিষ্কার")}
        </button>
      </div>
      <div
        ref={ref}
        className="pd-rte p-2"
        style={{ minHeight, maxHeight: 420, overflowY: "auto" }}
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-multiline="true"
        data-placeholder={placeholder ?? ""}
        onInput={emit}
        onBlur={emit}
        onPaste={(e) => {
          e.preventDefault();
          const text = e.clipboardData.getData("text/plain");
          document.execCommand("insertText", false, text);
        }}
      />
    </div>
  );
}
