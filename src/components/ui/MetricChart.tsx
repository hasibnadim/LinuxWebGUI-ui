import { useEffect, useRef } from "react";

interface MetricChartProps {
  values: number[];
  color?: string;
  fill?: string;
  height?: number;
  max?: number;
}

function cssVar(name: string, fallback: string) {
  if (typeof window === "undefined") return fallback;
  const v = getComputedStyle(document.documentElement)
    .getPropertyValue(name)
    .trim();
  return v || fallback;
}

export function MetricChart({
  values,
  color,
  fill,
  height = 160,
  max = 100,
}: MetricChartProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const width = rect.width || 600;
    const h = height;

    canvas.width = width * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const stroke = color || cssVar("--accent", "#0f766e");
    const area = fill || "color-mix(in srgb, var(--accent) 18%, transparent)";
    const grid = cssVar("--border", "#e2e6eb");
    const muted = cssVar("--muted", "#5c6b7a");

    ctx.clearRect(0, 0, width, h);

    ctx.strokeStyle = grid;
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = (h / 4) * i;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    if (values.length > 1) {
      const points = values.map((v, i) => {
        const x = (width / Math.max(values.length - 1, 1)) * i;
        const y = h - (Math.min(v, max) / max) * h;
        return { x, y };
      });

      ctx.beginPath();
      ctx.moveTo(points[0].x, h);
      points.forEach((p) => ctx.lineTo(p.x, p.y));
      ctx.lineTo(points[points.length - 1].x, h);
      ctx.closePath();
      ctx.fillStyle = area;
      ctx.fill();

      ctx.beginPath();
      points.forEach((p, i) => {
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2;
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      ctx.stroke();
    }

    ctx.fillStyle = muted;
    ctx.font = "11px Plus Jakarta Sans, sans-serif";
    ctx.fillText(`${max}%`, 6, 12);
    ctx.fillText("0%", 6, h - 6);
  }, [values, color, fill, height, max]);

  return (
    <canvas
      ref={canvasRef}
      className="w-full"
      style={{ height }}
      aria-hidden
    />
  );
}
