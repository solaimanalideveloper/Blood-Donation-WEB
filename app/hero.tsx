"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useReducedMotion } from "@/hooks/useReducedMotion";

export function Hero() {
  const reducedMotion = useReducedMotion();
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth <= 768);
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // respect reduced-motion: disable 3D effect
  const show3D = !isMobile && !reducedMotion;

  const heroClass =
    show3D
      ? "min-h-[500px] bg-white/90 backdrop-blur-md border-t border-border/50 crimson-50 overflow-hidden"
      : "min-h-[400px] bg-white/90 backdrop-blur-md border-t border-border/50";

  const textClass =
    show3D
      ? "absolute inset-0 flex items-center justify-center pointer-events-none"
      : "max-w-2xl mx-auto text-center";

  const ctaClass =
    show3D
      ? "flex flex-col sm:flex-row gap-4 justify-center"
      : "flex flex-col items-center gap-4";

  return (
    <section className={heroClass}>
      {show3D ? (
        // 3D placeholder - will be rendered by React Three Fiber
        <div
          className="relative w-full h-[400px] bg-gradient-to-b from-crimson-50 to-white crimson-100"
        />
      ) : null}
      <div className={textClass}>
        <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold crimson-600 tracking-tight mb-4">
          Save a Life
        </h1>
        <p className="text-lg md:text-xl text-slate-600 leading-relafter mb-8 max-w-2xl mx-auto">
          Join thousands of donors in giving the gift of life. Your single donation
          can save up to three lives.
        </p>
        <div className={ctaClass}>
          <Link
            href="/donation-requests"
            className="
              group bg-crimson-600 text-white font-medium py-3 px-6 rounded-md
              hover:bg-crimson-500 transition-colors
              focus-visible:outline-none
              focus-visible:ring-2
              focus-visible:ring-crimson-500
              focus-visible:ring-offset-2
              aria-label: Donate Blood
            "
          >
            Donate Blood
          </Link>
          <Link
            href="/search-donors"
            className="
              group bg-white text-crimson-600 font-medium py-3 px-6 rounded-md
              border-2 border-crimson-600
              hover:bg-crimson-50 hover:text-crimson-700
              transition-colors
              focus-visible:outline-none
              focus-visible:ring-2
              focus-visible:ring-crimson-500
              focus-visible:ring-offset-2
            "
          >
            Learn More
          </Link>
        </div>
      </div>
    </section>
  );
}