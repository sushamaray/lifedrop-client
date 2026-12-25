"use client";

import { useEffect } from "react";
import AOS from "aos";
import "aos/dist/aos.css";

export default function HomeAnimation() {
  useEffect(() => {
    const preference = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );

    if (preference.matches) {
      return;
    }

    AOS.init({
      duration: 700,
      easing: "ease-out-cubic",
      once: true,
      mirror: false,
      offset: 40,
      anchorPlacement: "top-bottom",
      disable: false,
    });

    const frame = window.requestAnimationFrame(() => {
      AOS.refreshHard();
    });

    const timer = window.setTimeout(() => {
      AOS.refreshHard();
    }, 1000);

    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, []);

  return null;
}
