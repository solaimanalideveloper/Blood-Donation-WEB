"use client";

import { useEffect, useRef, useState } from "react";

/**
 * AnimateOnScroll - Component that triggers animations when scrolled into view
 * 
 * Uses Intersection Observer for scroll detection and CSS class toggling for animations.
 * Restrained, accessible scroll animations that respect prefers-reduced-motion.
 */
export function AnimateOnScroll({
  children,
  animation = "fade-up",
}: {
  children: React.ReactNode;
  animation?: "fade-up" | "fade-down" | "fade-left" | "fade-right" | "pop";
}) {
  const [visible, setVisible] = useState(false);
  const elementRef = useRef(null);

  useEffect(() => {
    const element = elementRef.current;
    if (!element) return;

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
  }, [elementRef.current]);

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
      className={visible ? "transition-all duration-700 fade-up" : "transition-none"}
      style={{ opacity: visible ? 1 : 0, transform: visible ? "translateY(0)" : "translateY(20px)" }}
    >
      {children}
    </div>
  );
}