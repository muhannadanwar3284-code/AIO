"use client";

import { useEffect, useRef, useCallback } from "react";

interface SecureVideoPlayerProps {
  /** The Whop-provided embed/iframe URL for the lesson video */
  embedUrl: string;
  /** Student's email — shown as a moving watermark */
  userEmail: string;
  /** Student's Whop user ID — used as secondary identifier */
  userId: string;
}

/**
 * SecureVideoPlayer
 *
 * Renders the Whop video inside an iframe and overlays a transparent
 * HTML5 canvas that continuously draws the student's email + user ID
 * at randomised positions. This makes it possible to trace any screen
 * recording back to the specific student.
 *
 * Security notes:
 * - The canvas is pointer-events:none so it doesn't block video controls.
 * - Right-click & dev-tool text selection are suppressed on the wrapper.
 * - The watermark position changes every 4 seconds to defeat static crops.
 * - Text opacity is low enough to be unobtrusive but high enough to be
 *   clearly visible in a screen recording / screenshot.
 */
export default function SecureVideoPlayer({
  embedUrl,
  userEmail,
  userId,
}: SecureVideoPlayerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Shorten the identifier displayed (last 4 chars of userId for subtlety)
  const shortId = userId.slice(-6).toUpperCase();
  const watermarkText = `${userEmail} · ${shortId}`;

  const drawWatermark = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Match canvas resolution to display size
    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // ── Style ──────────────────────────────────────────────────────────────
    ctx.font = "bold 13px monospace";
    ctx.fillStyle = "rgba(255, 255, 255, 0.22)";
    ctx.shadowColor = "rgba(0, 0, 0, 0.6)";
    ctx.shadowBlur = 4;
    ctx.textBaseline = "top";

    const textWidth = ctx.measureText(watermarkText).width;
    const textHeight = 16;
    const padding = 40;

    // Random position within safe bounds
    const maxX = Math.max(canvas.width - textWidth - padding, padding);
    const maxY = Math.max(canvas.height - textHeight - padding, padding);
    const x = padding + Math.random() * maxX;
    const y = padding + Math.random() * maxY;

    ctx.fillText(watermarkText, x, y);

    // ── Second watermark diagonally opposite ──────────────────────────────
    ctx.fillStyle = "rgba(255, 255, 255, 0.12)";
    const x2 = canvas.width - x - textWidth;
    const y2 = canvas.height - y - textHeight;
    ctx.fillText(watermarkText, Math.max(padding, x2), Math.max(padding, y2));
  }, [watermarkText]);

  useEffect(() => {
    // Initial draw
    drawWatermark();

    // Re-draw at a randomised interval between 3–7 seconds
    const scheduleNext = () => {
      const delay = 3000 + Math.random() * 4000;
      intervalRef.current = setTimeout(() => {
        drawWatermark();
        scheduleNext();
      }, delay);
    };

    scheduleNext();

    // Handle window resize
    const handleResize = () => drawWatermark();
    window.addEventListener("resize", handleResize);

    return () => {
      if (intervalRef.current) clearTimeout(intervalRef.current);
      window.removeEventListener("resize", handleResize);
    };
  }, [drawWatermark]);

  return (
    <div
      className="secure-player-wrapper"
      onContextMenu={(e) => e.preventDefault()} // Disable right-click
      style={{
        position: "relative",
        width: "100%",
        aspectRatio: "16 / 9",
        background: "#000",
        borderRadius: "8px",
        overflow: "hidden",
        userSelect: "none",
        WebkitUserSelect: "none",
      }}
    >
      {/* ── The actual Whop video ── */}
      <iframe
        src={embedUrl}
        title="Secure Lesson Video"
        allow="autoplay; fullscreen; picture-in-picture"
        allowFullScreen
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          border: "none",
        }}
      />

      {/* ── Watermark canvas — sits on top, doesn't block clicks ── */}
      <canvas
        ref={canvasRef}
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          pointerEvents: "none", // Clicks pass through to the iframe
          zIndex: 10,
        }}
        aria-hidden="true"
      />
    </div>
  );
}
