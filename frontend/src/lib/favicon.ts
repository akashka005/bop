/**
 * Smoothly animated Canvas favicon rendering BOP's geometric "b." monogram
 * on a matte #121212 squircle tile with a softly bouncing, glowing #FC4C01 dot.
 *
 * Automatically pauses when the tab is hidden or `prefers-reduced-motion` is on.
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
  let phase = 0;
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

    // Gentle bounce & glow pulse on the orange "."
    const bounce = Math.sin(phase) * 3.0;
    const pulse = 0.78 + 0.22 * Math.sin(phase);
    const dotX = 48.5;
    const dotY = 46.5 - Math.abs(bounce);

    // Soft orange aura around the dot
    const glow = ctx.createRadialGradient(dotX, dotY, 2, dotX, dotY, 15);
    glow.addColorStop(0, `rgba(252, 76, 1, ${0.65 * pulse})`);
    glow.addColorStop(1, "rgba(252, 76, 1, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(dotX, dotY, 15, 0, Math.PI * 2);
    ctx.fill();

    // Crisp geometric white "b"
    ctx.fillStyle = "#FFFFFF";
    ctx.font = '800 44px "Plus Jakarta Sans", "Inter", system-ui, sans-serif';
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillText("b", 13, 49);

    // Signature #FC4C01 dot
    ctx.beginPath();
    ctx.arc(dotX, dotY, 5.2, 0, Math.PI * 2);
    ctx.fillStyle = "#FC4C01";
    ctx.fill();

    // Tiny specular highlight on dot
    ctx.beginPath();
    ctx.arc(dotX - 1.5, dotY - 1.5, 1.4, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255, 255, 255, 0.65)";
    ctx.fill();

    link!.href = canvas.toDataURL("image/png");
  };

  renderFrame();
  if (reduced) {
    return () => {};
  }

  const tick = () => {
    if (!document.hidden) {
      phase = (phase + 0.16) % (Math.PI * 2);
      renderFrame();
    }
  };

  timer = window.setInterval(tick, 80);

  const onVisibility = () => {
    if (!document.hidden) renderFrame();
  };
  document.addEventListener("visibilitychange", onVisibility);

  return () => {
    if (timer !== null) window.clearInterval(timer);
    document.removeEventListener("visibilitychange", onVisibility);
  };
}
