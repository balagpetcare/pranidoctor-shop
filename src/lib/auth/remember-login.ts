const STORAGE_KEY = "__PD_SHOP_LOGIN_ID__";

/** The last email or phone the admin asked to be remembered. Never a password or a token. */
export function readRememberedIdentifier(): string {
  try {
    return window.localStorage.getItem(STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

export function rememberIdentifier(identifier: string | null): void {
  try {
    if (identifier) window.localStorage.setItem(STORAGE_KEY, identifier);
    else window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* private mode: it just won't be remembered */
  }
}
