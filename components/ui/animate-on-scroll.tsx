"use client";

import { useEffect, useRef, useState } from "react";

/**
 * AnimateOnScroll - Component that triggers animations when scrolled into view
 * 
 * Uses Intersection Observer for scroll detection and CSS class toggling for animations.
 * Respects prefers-reduced-motion system preference.
 */
export function AnimateOnScroll({
  children,
  animation = "fade-up",
}: {
  children: React.ReactNode;
  animation?: "fade-up" | "fade-down" | "fade-left" | "fade-right" | "pop";
}) {
  const [visible, setVisible] = useState(false);
  const elementRef = useRef<HTMLDivElement>(null);
  const [reducedMotion, setReducedMotion] = useState(false);

  // Check for reduced-motion preference on mount and via media query listener
  useEffect(() => {
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(prefersReducedMotion.matches);
    
    const handleChange = (e: MediaQueryListEvent) => {
      setReducedMotion(e.matches);
    };
    
    prefersReducedMotion.addEventListener?.("change", handleChange);
    return () => prefersReducedMotion.removeEventListener?.("change", handleChange);
  }, []);

  useEffect(() => {
    const element = elementRef.current;
    if (!element) return;

    // If reduced motion is preferred, show immediately without animation
    if (reducedMotion) {
      setVisible(true);
      return;
    }

    const handleIntersect = (entries: IntersectionObserverEntry[]) => {
      const isIntersecting = entries[0]?.isIntersecting;
      if (isIntersecting) {
        setVisible(true);
      }
    };

    const observer = new IntersectionObserver(
      handleIntersect,
      {
        threshold: 0.2,
        rootMargin: "0px 0px -50px 0px",
      }
    );

    if (element) {
      observer.observe(element);
    }

    return () => observer.disconnect();
  }, [reducedMotion]);

  const animationClass = {
    "fade-up": "animate-fade-up",
    "fade-down": "animate-fade-down",
    "fade-left": "animate-fade-left",
    "fade-right": "animate-fade-right",
    "pop": "animate-pop",
  }[animation] || "animate-fade-up";

  return (
    <div
      ref={elementRef}
      className={visible ? `transition-${reducedMotion ? "none" : "all"} duration-700 ${animationClass}` : "transition-none"}
      style={{ opacity: reducedMotion ? 1 : (visible ? 1 : 0), transform: reducedMotion ? "translateY(0)" : (visible ? "translateY(0)" : "translateY(20px)") }}
    >
      {children}
    </div>
  );
}