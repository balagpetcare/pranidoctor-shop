"use client";

import IconifyIcon from "@/components/wrappers/IconifyIcon";

/** Column header that toggles sorting; shows the active direction. */
export default function SortHeader<K extends string>({
  label,
  column,
  sort,
  dir,
  onSort,
  className,
}: Readonly<{ label: string; column: K; sort: K; dir: "asc" | "desc"; onSort: (c: K) => void; className?: string }>) {
  const active = sort === column;
  return (
    <th className={className} aria-sort={active ? (dir === "asc" ? "ascending" : "descending") : "none"}>
      <button type="button" className="btn btn-link p-0 text-reset text-decoration-none fw-semibold d-inline-flex align-items-center gap-1" onClick={() => onSort(column)}>
        {label}
        <IconifyIcon icon={active && dir === "desc" ? "solar:alt-arrow-down-linear" : "solar:alt-arrow-up-linear"} className={`fs-14 ${active ? "text-primary" : "text-muted opacity-50"}`} />
      </button>
    </th>
  );
}
