import type { MessageKey } from "@/i18n/messages";

/** Anything that carries a machine code (ApiError, ShopAuthError). */
type Coded = { code?: string; message?: string };

const BY_CODE: Record<string, MessageKey> = {
  NETWORK: "common.networkError",
  BAD_RESPONSE: "common.badResponse",
  server_error: "common.badResponse",
  UNAUTHORIZED: "common.notSignedIn",
};

/** Turns an error into text in the active language; server-supplied messages are shown as sent. */
export function describeError(e: unknown, t: (k: MessageKey) => string, fallback: MessageKey): string {
  const c = e as Coded | null;
  if (c?.code && BY_CODE[c.code]) return t(BY_CODE[c.code]!);
  if (c?.code && c.message) return c.message;
  return t(fallback);
}
