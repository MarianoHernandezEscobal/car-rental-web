"use client";

import { useEffect, useState } from "react";

/** Devuelve el valor después de que deja de cambiar por `ms` (para buscadores). */
export function useDebounced<T>(value: T, ms = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return debounced;
}
