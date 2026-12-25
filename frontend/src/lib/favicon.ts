/**
 * Smoothly animated Canvas favicon rendering BOP's RareUI #FC4C01 5-petal
 * emblem rotating inside a matte #121212 squircle tile.
 *
 * Automatically pauses when the browser tab is hidden or when
 * `prefers-reduced-motion: reduce` is enabled.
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

  let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
  if (!link) {
    link = document.createElement("link");
    link.rel = "icon";
    document.head.appendChild(link);
  }
  link.type = "image/png";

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

    // Matte #121212 squircle tile
    drawRoundedRect(ctx, 2, 2, size - 4, size - 4, 16);
    ctx.fillStyle = "#121212";
    ctx.fill();

    // Subtle metallic bevel rim
    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
    ctx.stroke();

    // Subtle breathing warm glow behind petals
    const pulse = 0.88 + 0.12 * Math.sin(angle * 2);
    const glow = ctx.createRadialGradient(32, 32, 4, 32, 32, 24);
    glow.addColorStop(0, `rgba(252, 76, 1, ${0.42 * pulse})`);
    glow.addColorStop(1, "rgba(252, 76, 1, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(32, 32, 24, 0, Math.PI * 2);
    ctx.fill();

    // Rotating 5-petal RareUI mark
    ctx.save();
    ctx.translate(32, 32);
    ctx.rotate(angle);
    ctx.fillStyle = "#FC4C01";

    for (let i = 0; i < 5; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI * 2) / 5);
      ctx.beginPath();
      ctx.ellipse(0, -11.5, 5.4, 8.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Center core
    ctx.beginPath();
    ctx.arc(0, 0, 4.4, 0, Math.PI * 2);
    ctx.fillStyle = "#FF7A3D";
    ctx.fill();
    ctx.restore();

    link!.href = canvas.toDataURL("image/png");
  };

  // Render immediately
  renderFrame();
  if (reduced) {
    return () => {};
  }

  const tick = () => {
    if (!document.hidden) {
      angle = (angle + 0.085) % (Math.PI * 2);
      renderFrame();
    }
  };

  timer = window.setInterval(tick, 80); // ~12.5 FPS: ultra-smooth rotation, negligible CPU

  const onVisibility = () => {
    if (!document.hidden) renderFrame();
  };
  document.addEventListener("visibilitychange", onVisibility);

  return () => {
    if (timer !== null) window.clearInterval(timer);
    document.removeEventListener("visibilitychange", onVisibility);
  };
}
