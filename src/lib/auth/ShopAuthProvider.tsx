"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import { logoutRequest, meRequest } from "./auth-api";
import type { ShopAuthStatus, ShopSessionUser } from "./types";

type ShopAuthValue = {
  status: ShopAuthStatus;
  user: ShopSessionUser | null;
  logout: () => Promise<void>;
};

const Ctx = createContext<ShopAuthValue | null>(null);

export function ShopAuthProvider({ children }: Readonly<{ children: React.ReactNode }>) {
  const [status, setStatus] = useState<ShopAuthStatus>("loading");
  const [user, setUser] = useState<ShopSessionUser | null>(null);

  useEffect(() => {
    let alive = true;
    meRequest()
      .then((me) => {
        if (!alive) return;
        setUser(me);
        setStatus("authenticated");
      })
      .catch(() => {
        if (!alive) return;
        setStatus("unauthenticated");
        window.location.href = "/admin/login";
      });
    return () => {
      alive = false;
    };
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutRequest();
    } finally {
      window.location.href = "/admin/login";
    }
  }, []);

  const value = useMemo(() => ({ status, user, logout }), [status, user, logout]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useShopAuth(): ShopAuthValue {
  const v = useContext(Ctx);
  if (!v) throw new Error("useShopAuth must be used inside ShopAuthProvider");
  return v;
}
