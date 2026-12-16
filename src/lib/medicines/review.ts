import type { MessageKey } from "@/i18n/messages";

import type { ReviewStatus } from "./types";

export const REVIEW_STATUSES: ReviewStatus[] = ["ACTIVE", "DRAFT", "POSTPONED"];

/** Bootstrap badge colour per publishing state. */
export const REVIEW_BADGE: Record<ReviewStatus, string> = {
  ACTIVE: "success",
  DRAFT: "secondary",
  POSTPONED: "warning",
};

export const reviewKey = (s: ReviewStatus): MessageKey => `med.status.${s}`;
export const reviewHintKey = (s: ReviewStatus): MessageKey => `med.form.statusHint.${s}`;

/** Local date (yyyy-mm-dd) to an ISO datetime at local midnight, as the API expects. */
export function dateToIso(date: string): string | null {
  if (!date) return null;
  const d = new Date(`${date}T00:00:00`);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

/** ISO datetime to a yyyy-mm-dd string for a date input. */
export function isoToDate(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (v: number) => String(v).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
