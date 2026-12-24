"use client";

import { useEffect, useState, useRef } from "react";

/**
 * useReducedMotion - Hook that detects the user's prefers-reduced-motion preference
 * 
 * Returns true if the user has expressed a preference for reduced motion.
 * Uses the MediaQueryList API to listen for changes dynamically.
 */
export function useReducedMotion(): boolean {
  const [reducedMotion, setReducedMotion] = useState(false);
  const ref = useRef<(e: MediaQueryListEvent) => void>(() => {});

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mediaQuery.matches);

    ref.current = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mediaQuery.addEventListener?.("change", ref.current);

    return () => {
      mediaQuery.removeEventListener?.("change", ref.current);
    };
  }, []);

  return reducedMotion;
}