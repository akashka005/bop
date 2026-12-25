/**
 * High-contrast, unmistakably visible animated Canvas favicon for BOP ("b.").
 * Features a rotating #FC4C01 glowing border sweep around the #121212 squircle
 * and a rhythmic pulsing vermilion dot so the animation reads crisply even at
 * 16x16 browser tab scale.
 */

export function startAnimatedFavicon(): () => void {
  if (typeof document === "undefined" || typeof window === "undefined") {
    return () => {};
  }

  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return () => {};

  // Replace any existing static SVG icon links so Chromium never caches the old icon
  document.querySelectorAll('link[rel*="icon"]').forEach((el) => el.remove());
  const link = document.createElement("link");
  link.rel = "icon";
  link.type = "image/png";
  document.head.appendChild(link);

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let angle = 0;
  let timer: number | null = null;

  const drawRoundedRect = (
    c: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number
  ) => {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  };

  const renderFrame = () => {
    ctx.clearRect(0, 0, size, size);

    // 1. Matte #121212 squircle background
    drawRoundedRect(ctx, 3, 3, size - 6, size - 6, 16);
    ctx.fillStyle = "#121212";
    ctx.fill();

    // 2. Rotating #FC4C01 glowing perimeter sweep (clearly visible at 16x16!)
    ctx.save();
    drawRoundedRect(ctx, 3, 3, size - 6, size - 6, 16);
    ctx.clip();

    const gradX = 32 + Math.cos(angle) * 32;
    const gradY = 32 + Math.sin(angle) * 32;
    const sweep = ctx.createRadialGradient(gradX, gradY, 2, gradX, gradY, 46);
    sweep.addColorStop(0, "#FC4C01");
    sweep.addColorStop(0.45, "rgba(252, 76, 1, 0.45)");
    sweep.addColorStop(1, "rgba(252, 76, 1, 0.04)");

    drawRoundedRect(ctx, 3, 3, size - 6, size - 6, 16);
    ctx.lineWidth = 8;
    ctx.strokeStyle = sweep;
    ctx.stroke();
    ctx.restore();

    // 3. Crisp bold white "b"
    ctx.fillStyle = "#FFFFFF";
    ctx.font = '800 42px "Plus Jakarta Sans", "Inter", system-ui, sans-serif';
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillText("b", 12, 48);

    // 4. Rhythmic pulsing & bouncing #FC4C01 dot
    const wave = (Math.sin(angle * 2) + 1) / 2; // 0..1
    const dotX = 48;
    const dotY = 46 - wave * 10; // 10px travel = clearly visible even at 16x16!
    const dotR = 5.5 + wave * 3.0;

    // Bright orange bloom behind dot
    const glow = ctx.createRadialGradient(dotX, dotY, 1, dotX, dotY, 18);
    glow.addColorStop(0, `rgba(252, 76, 1, ${0.85})`);
    glow.addColorStop(1, "rgba(252, 76, 1, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(dotX, dotY, 18, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(dotX, dotY, dotR, 0, Math.PI * 2);
    ctx.fillStyle = wave > 0.6 ? "#FF6A2B" : "#FC4C01";
    ctx.fill();

    link.href = canvas.toDataURL("image/png");
  };

  renderFrame();
  if (reduced) {
    return () => {};
  }

  timer = window.setInterval(() => {
    if (!document.hidden) {
      angle = (angle + 0.22) % (Math.PI * 2);
      renderFrame();
    }
  }, 65); // ~15 FPS smooth animation

  const onVisibility = () => {
    if (!document.hidden) renderFrame();
  };
  document.addEventListener("visibilitychange", onVisibility);

  return () => {
    if (timer !== null) window.clearInterval(timer);
    document.removeEventListener("visibilitychange", onVisibility);
  };
}
