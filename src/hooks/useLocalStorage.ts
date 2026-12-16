"use client";

import { useState } from "react";

export default function useLocalStorage<T>(key: string, initialValue: T) {
  const [storedValue, setStoredValue] = useState<T>(() => {
    try {
      const item = window.localStorage.getItem(key);
      if (!item) window.localStorage.setItem(key, JSON.stringify(initialValue));
      return item ? { ...initialValue, ...(JSON.parse(item) as T) } : initialValue;
    } catch {
      return initialValue;
    }
  });

  const setValue = (value: T) => {
    setStoredValue(value);
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* storage unavailable: the setting just won't persist */
    }
  };

  return [storedValue, setValue] as const;
}
