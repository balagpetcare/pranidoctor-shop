import type { ShopSessionUser } from "./types";

type Envelope<T> = { ok: true; data: T } | { ok: false; error: { code: string; message: string } };

export class ShopAuthError extends Error {
  constructor(
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "ShopAuthError";
  }
}

async function readEnvelope<T>(res: Response): Promise<T> {
  let body: Envelope<T>;
  try {
    body = (await res.json()) as Envelope<T>;
  } catch {
    throw new ShopAuthError("server_error", "Unexpected server response");
  }
  if (!body || typeof body !== "object" || !("ok" in body)) {
    throw new ShopAuthError("server_error", "Unexpected server response");
  }
  if (!body.ok) throw new ShopAuthError(body.error.code, body.error.message);
  return body.data;
}

export async function loginRequest(payload: { identifier: string; password: string }): Promise<ShopSessionUser> {
  const res = await fetch("/api/admin/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    body: JSON.stringify(payload),
  });
  const data = await readEnvelope<{ user: ShopSessionUser }>(res);
  return data.user;
}

export async function meRequest(): Promise<ShopSessionUser> {
  const res = await fetch("/api/admin/auth/me", { credentials: "same-origin", cache: "no-store" });
  if (res.status === 401) throw new ShopAuthError("UNAUTHORIZED", "Not signed in");
  const data = await readEnvelope<{ user: ShopSessionUser }>(res);
  return data.user;
}

export async function logoutRequest(): Promise<void> {
  await fetch("/api/admin/auth/logout", { method: "POST", credentials: "same-origin" });
}
