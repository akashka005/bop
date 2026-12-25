import React, { useEffect, useRef } from "react";

interface FluidOrbProps {
  size?: number;
  color?: string;
  active?: boolean;
  className?: string;
}

function hexToRgb01(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const num = parseInt(clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean, 16);
  return [((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255];
}

const VERT_SRC = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

const FRAG_SRC = `
precision highp float;
varying vec2 v_uv;
uniform float u_time;
uniform vec3 u_color;
uniform float u_speed;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = p * 2.05 + vec2(1.7, 9.2);
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 p = v_uv * 2.0 - 1.0;
  float r = length(p);
  if (r > 1.0) discard;

  float t = u_time * u_speed;
  vec2 q = vec2(fbm(p * 1.8 + vec2(t * 0.4, -t * 0.3)), fbm(p * 1.8 + vec2(-t * 0.35, t * 0.45)));
  float f = fbm(p * 2.2 + 1.6 * q + vec2(t * 0.2, t * 0.15));

  // Sphere shading + rim specular
  float z = sqrt(max(0.0, 1.0 - r * r));
  vec3 normal = normalize(vec3(p, z));
  vec3 lightDir = normalize(vec3(-0.45, 0.55, 0.72));
  float diff = max(dot(normal, lightDir), 0.0);
  float rim = pow(1.0 - z, 2.4);

  vec3 deep = u_color * 0.18;
  vec3 mid = u_color;
  vec3 bright = mix(u_color, vec3(1.0, 0.96, 0.92), 0.72);

  vec3 col = mix(deep, mid, smoothstep(0.18, 0.72, f));
  col = mix(col, bright, smoothstep(0.58, 0.95, f) * 0.85);
  col += bright * pow(diff, 4.0) * 0.38;
  col += mix(u_color, vec3(1.0), 0.5) * rim * 0.55;

  float alpha = smoothstep(1.0, 0.94, r);
  gl_FragColor = vec4(col, alpha);
}
`;

export const FluidOrb: React.FC<FluidOrbProps> = ({
  size = 220,
  color = "#FC4C01",
  active = false,
  className = "",
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl", { alpha: true, antialias: true });
    if (!gl) return;

    const compile = (type: number, src: string) => {
      const sh = gl.createShader(type);
      if (!sh) return null;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      return sh;
    };

    const vs = compile(gl.VERTEX_SHADER, VERT_SRC);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) return;

    const prog = gl.createProgram();
    if (!prog) return;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const posLoc = gl.getAttribLocation(prog, "a_pos");
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const uTime = gl.getUniformLocation(prog, "u_time");
    const uColor = gl.getUniformLocation(prog, "u_color");
    const uSpeed = gl.getUniformLocation(prog, "u_speed");

    const rgb = hexToRgb01(color);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    const start = performance.now();

    const render = (now: number) => {
      const elapsed = reduced ? 1.5 : (now - start) / 1000;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(uTime, elapsed);
      gl.uniform3f(uColor, rgb[0], rgb[1], rgb[2]);
      gl.uniform1f(uSpeed, active ? 1.65 : 0.72);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (!reduced) {
        raf = requestAnimationFrame(render);
      }
    };

    raf = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(raf);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      gl.deleteBuffer(buf);
    };
  }, [color, active]);

  return (
    <div
      className={`relative inline-flex items-center justify-center select-none ${className}`}
      style={{ width: size, height: size }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-2 rounded-full blur-2xl opacity-45"
        style={{ background: color }}
      />
      <canvas
        ref={canvasRef}
        width={size * 2}
        height={size * 2}
        style={{ width: size, height: size }}
        className="relative z-10 rounded-full"
      />
    </div>
  );
};