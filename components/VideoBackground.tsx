"use client";

import { useRef, useEffect, useCallback, useState } from "react";

interface VideoBackgroundProps {
  videoSrc: string;
  /** Fraction of viewport height the video should cover (0-1) */
  coverage?: number;
}

export default function VideoBackground({
  videoSrc,
  coverage = 1,
}: VideoBackgroundProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const lastFractionRef = useRef<number>(0);
  const [isVisible, setIsVisible] = useState(false);

  const seekToFrame = useCallback((fraction: number) => {
    const video = videoRef.current;
    if (!video || !video.duration) return;

    const clamped = Math.max(0, Math.min(1, fraction));
    const targetTime = clamped * video.duration;
    const frameDuration = 1 / 30;
    const roundedTime =
      Math.round(targetTime / frameDuration) * frameDuration;

    video.currentTime = roundedTime;
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Observe when the component enters the viewport
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsVisible(entry.isIntersecting);
      },
      { threshold: 0 },
    );

    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!isVisible) return;

    const container = containerRef.current;
    if (!container) return;

    const handleScroll = () => {
      const rect = container.getBoundingClientRect();
      const windowHeight = window.innerHeight;

      // Fraction: 0 when container top reaches viewport bottom,
      // 1 when container bottom reaches viewport top
      const containerTop = rect.top;
      const containerBottom = rect.bottom;
      const totalDistance = containerBottom + windowHeight;
      const scrolled = Math.max(0, windowHeight - containerTop);
      const fraction = Math.min(1, scrolled / totalDistance);

      if (Math.abs(fraction - lastFractionRef.current) > 0.003) {
        lastFractionRef.current = fraction;
        seekToFrame(fraction);
      }
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [isVisible, seekToFrame]);

  return (
    <div
      ref={containerRef}
      style={{
        position: "absolute",
        inset: 0,
        overflow: "hidden",
        borderRadius: "inherit",
        zIndex: 0,
      }}
      aria-hidden="true"
    >
      {/* Video — covers the card area, advances frame by frame on scroll */}
      <video
        ref={videoRef}
        src={videoSrc}
        autoPlay
        muted
        playsInline
        loop
        preload="auto"
        style={{
          position: "absolute",
          top: "50%",
          left: "50%",
          transform: "translate(-50%, -50%)",
          width: "100%",
          height: "100%",
          objectFit: "cover",
          pointerEvents: "none",
        }}
      />

      {/* Subtle tint so text stays readable — hero has its own darker wash */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "linear-gradient(180deg, rgba(10,26,15,0.15) 0%, rgba(10,26,15,0.3) 100%)",
          pointerEvents: "none",
        }}
      />
    </div>
  );
}
