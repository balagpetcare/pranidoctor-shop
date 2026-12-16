"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import IconifyIcon from "@/components/wrappers/IconifyIcon";
import { useI18n } from "@/i18n/I18nProvider";
import { suggestProducts } from "@/lib/products/api";
import { useBi } from "@/lib/products/text";
import type { SuggestResult } from "@/lib/products/types";

import { ProductThumb, imageSrc } from "./ProductThumb";

type Row =
  | { kind: "product"; id: string }
  | { kind: "brand"; id: string }
  | { kind: "category"; id: string }
  | { kind: "all" };

/**
 * Search box with a live pop-up: products (with picture), brands and categories that match while typing.
 * Enter or "see all" filters the table; picking a row opens the product or filters by that brand / category.
 */
export function ProductSearchBox({
  value,
  onChange,
  onSubmit,
  onPickProduct,
  onPickBrand,
  onPickCategory,
}: Readonly<{
  value: string;
  onChange: (v: string) => void;
  onSubmit: (v: string) => void;
  onPickProduct: (id: string) => void;
  onPickBrand: (id: string, name: string) => void;
  onPickCategory: (id: string, name: string) => void;
}>) {
  const bi = useBi();
  const { money, n } = useI18n();
  const [open, setOpen] = useState(false);
  const query = value.trim();
  // the latest answer, tagged with the query it was fetched for
  const [answer, setAnswer] = useState<{ query: string; res: SuggestResult | null } | null>(null);
  const [active, setActive] = useState(-1);
  const box = useRef<HTMLDivElement>(null);
  const res = query ? (answer?.res ?? null) : null;
  const loading = query !== "" && answer?.query !== query;

  // fetch suggestions shortly after typing stops; ignore answers that arrive late
  useEffect(() => {
    if (!query) return;
    const ctl = new AbortController();
    const t = setTimeout(() => {
      suggestProducts(query, ctl.signal)
        .then((r) => {
          setAnswer({ query, res: r });
          setActive(-1);
        })
        .catch(() => {
          if (!ctl.signal.aborted) setAnswer((a) => ({ query, res: a?.res ?? null }));
        });
    }, 200);
    return () => {
      clearTimeout(t);
      ctl.abort();
    };
  }, [query]);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const rows: Row[] = useMemo(() => {
    if (!res) return [];
    return [
      ...res.products.map((p): Row => ({ kind: "product", id: p.id })),
      ...res.brands.map((b): Row => ({ kind: "brand", id: b.id })),
      ...res.categories.map((c): Row => ({ kind: "category", id: c.id })),
      { kind: "all" },
    ];
  }, [res]);

  const choose = (r: Row | undefined) => {
    if (!r || !res) return onSubmit(value.trim());
    setOpen(false);
    if (r.kind === "all") return onSubmit(value.trim());
    if (r.kind === "product") return onPickProduct(r.id);
    if (r.kind === "brand") return onPickBrand(r.id, res.brands.find((b) => b.id === r.id)?.name ?? "");
    return onPickCategory(r.id, res.categories.find((c) => c.id === r.id)?.nameEn ?? "");
  };

  const onKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((a) => Math.min(rows.length - 1, a + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(-1, a - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      // plain Enter filters the table; after arrowing to a row, Enter opens that row
      choose(open && active >= 0 ? rows[active] : { kind: "all" });
      setOpen(false);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  const idx = (r: Row) => rows.findIndex((x) => x.kind === r.kind && (x.kind === "all" || (r.kind !== "all" && x.id === r.id)));
  const item = (r: Row) => `dropdown-item d-flex align-items-center gap-2 py-2 ${idx(r) === active ? "active" : ""}`;
  const q = value.trim();
  const show = open && q.length > 0;

  return (
    <div ref={box} className="position-relative">
      <div className="position-relative">
        <input
          className="form-control ps-5"
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKey}
          placeholder={bi("Search products, brands, categories, code or SKU…", "প্রোডাক্ট, ব্র্যান্ড, ক্যাটেগরি, কোড বা SKU খুঁজুন…")}
          role="combobox"
          aria-expanded={show}
          aria-autocomplete="list"
          autoComplete="off"
        />
        <IconifyIcon icon="solar:magnifier-linear" className="position-absolute top-50 translate-middle-y text-muted" style={{ left: 14, fontSize: 18 }} />
        {q && (
          <button
            type="button"
            className="btn btn-link position-absolute top-50 translate-middle-y p-0 text-muted"
            style={{ right: 12 }}
            aria-label={bi("Clear search", "সার্চ মুছুন")}
            onClick={() => {
              onChange("");
              onSubmit("");
              setOpen(false);
            }}
          >
            <IconifyIcon icon="solar:close-circle-linear" style={{ fontSize: 18 }} />
          </button>
        )}
      </div>

      {show && (
        <div className="dropdown-menu show w-100 shadow p-0 mt-1" style={{ maxHeight: 460, overflowY: "auto", zIndex: 1050 }} role="listbox">
          {loading && !res && <div className="px-3 py-3 text-muted fs-13">{bi("Searching…", "খোঁজা হচ্ছে…")}</div>}
          {res && res.products.length === 0 && res.brands.length === 0 && res.categories.length === 0 && (
            <div className="px-3 py-3 text-muted fs-13">{bi(`Nothing found for "${q}".`, `"${q}" পাওয়া যায়নি।`)}</div>
          )}

          {res && res.products.length > 0 && (
            <>
              <div className="px-3 pt-2 pb-1 text-muted fs-12 text-uppercase">{bi("Products", "প্রোডাক্ট")}</div>
              {res.products.map((p) => (
                <button key={p.id} type="button" className={`${item({ kind: "product", id: p.id })} w-100 border-0 text-start`} onMouseEnter={() => setActive(idx({ kind: "product", id: p.id }))} onClick={() => choose({ kind: "product", id: p.id })}>
                  <ProductThumb src={imageSrc(p.image)} size={40} />
                  <span className="flex-grow-1 min-w-0">
                    <span className="d-block text-truncate fw-semibold fs-14">{p.nameEn}</span>
                    <span className="d-block text-truncate fs-12 opacity-75">
                      {p.code}
                      {p.brand ? ` · ${p.brand}` : ""}
                      {p.category ? ` · ${p.category.nameEn}` : ""}
                      {!p.isActive ? ` · ${bi("Blocked", "ব্লকড")}` : ""}
                    </span>
                  </span>
                  {p.priceMin !== null && <span className="fs-13 flex-shrink-0">{money(p.priceMin)}</span>}
                </button>
              ))}
            </>
          )}

          {res && res.brands.length > 0 && (
            <>
              <div className="px-3 pt-2 pb-1 text-muted fs-12 text-uppercase">{bi("Brands", "ব্র্যান্ড")}</div>
              {res.brands.map((b) => (
                <button key={b.id} type="button" className={`${item({ kind: "brand", id: b.id })} w-100 border-0 text-start`} onMouseEnter={() => setActive(idx({ kind: "brand", id: b.id }))} onClick={() => choose({ kind: "brand", id: b.id })}>
                  <IconifyIcon icon="solar:tag-bold-duotone" />
                  <span className="flex-grow-1 text-truncate">{b.name}</span>
                  <span className="fs-12 opacity-75">{bi(`${n(b._count.products)} products`, `${n(b._count.products)}টি`)}</span>
                </button>
              ))}
            </>
          )}

          {res && res.categories.length > 0 && (
            <>
              <div className="px-3 pt-2 pb-1 text-muted fs-12 text-uppercase">{bi("Categories", "ক্যাটেগরি")}</div>
              {res.categories.map((c) => (
                <button key={c.id} type="button" className={`${item({ kind: "category", id: c.id })} w-100 border-0 text-start`} onMouseEnter={() => setActive(idx({ kind: "category", id: c.id }))} onClick={() => choose({ kind: "category", id: c.id })}>
                  <IconifyIcon icon="solar:clipboard-list-bold-duotone" />
                  <span className="flex-grow-1 text-truncate">{c.nameEn}</span>
                  <span className="fs-12 opacity-75">{bi(`${n(c._count.productLinks)} products`, `${n(c._count.productLinks)}টি`)}</span>
                </button>
              ))}
            </>
          )}

          {res && (
            <button type="button" className={`${item({ kind: "all" })} w-100 border-0 border-top text-start text-primary fw-semibold`} onMouseEnter={() => setActive(rows.length - 1)} onClick={() => choose({ kind: "all" })}>
              <IconifyIcon icon="solar:magnifier-linear" />
              {bi(`Show all ${n(res.productTotal)} matching products`, `মিল থাকা সব ${n(res.productTotal)}টি প্রোডাক্ট দেখুন`)}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
