"use client";

import { useI18n } from "@/i18n/I18nProvider";

/** Picks the English or Bengali string for the active language. Product screens only. */
export function useBi() {
  const { lang } = useI18n();
  return (en: string, bn: string) => (lang === "bn" ? bn : en);
}

/** Server message when there is one, otherwise a generic line. Messages from the API are shown as sent. */
export function errorText(e: unknown): string {
  const m = (e as { message?: string } | null)?.message;
  return m && m.length > 0 ? m : "Something went wrong. Please try again.";
}
