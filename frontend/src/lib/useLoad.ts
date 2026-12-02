"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ApiResponse } from "@/types";

interface LoadState<T> {
  data: T | null;
  error: string | null;
  loading: boolean;
}

/**
 * Tiny data loader for pages: calls an API function when the page opens
 * (and again whenever `key` changes or `reload()` is called).
 */
export function useLoad<T>(loader: () => Promise<ApiResponse<T>>, key = "") {
  const loaderRef = useRef(loader);
  useEffect(() => {
    loaderRef.current = loader;
  });

  const [state, setState] = useState<LoadState<T>>({ data: null, error: null, loading: true });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let active = true;
    loaderRef
      .current()
      .then((res) => {
        if (!active) return;
        if (res.success) setState({ data: (res.data ?? null) as T | null, error: null, loading: false });
        else setState({ data: null, error: res.message ?? "Something went wrong", loading: false });
      })
      .catch(() => {
        if (active) setState({ data: null, error: "Could not reach the server", loading: false });
      });
    return () => {
      active = false;
    };
  }, [key, tick]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { ...state, reload };
}
