"use client";

import { useSyncExternalStore } from "react";

const MOBILE_QUERY = "(max-width: 1023px)";

function subscribe(onChange: () => void): () => void {
  const media = typeof window === "undefined" ? null : window.matchMedia?.(MOBILE_QUERY);
  if (!media) return () => undefined;
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

function getSnapshot(): boolean {
  return typeof window === "undefined" ? true : Boolean(window.matchMedia?.(MOBILE_QUERY).matches);
}

function getServerSnapshot(): boolean {
  return true;
}

export function useIsMobile(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
