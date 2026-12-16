"use client";

import IconifyIcon from "@/components/wrappers/IconifyIcon";
import { FORM_ICON, formKind } from "@/lib/medicines/dosage-form";

/** Icon + text for a dosage form. `size` is the icon-circle diameter in px. */
export default function DosageFormBadge({ form, empty, size = 32 }: { form: string | null | undefined; empty: string; size?: number }) {
  if (!form) return <span className="text-muted">{empty}</span>;
  const { icon, tone } = FORM_ICON[formKind(form)];
  return (
    <span className="d-inline-flex align-items-center gap-2">
      <span
        className={`d-inline-flex align-items-center justify-content-center rounded-circle bg-${tone}-subtle text-${tone} flex-shrink-0`}
        style={{ width: size, height: size }}
        title={form}
      >
        <IconifyIcon icon={icon} width={Math.round(size * 0.62)} height={Math.round(size * 0.62)} />
      </span>
      <span className="fs-13">{form}</span>
    </span>
  );
}
