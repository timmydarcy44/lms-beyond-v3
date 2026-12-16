"use client";

import { useEffect, useState } from "react";

function toWhiteMark(image: HTMLImageElement): string | null {
  const width = image.naturalWidth;
  const height = image.naturalHeight;
  if (!width || !height) return null;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.drawImage(image, 0, 0);
  const frame = ctx.getImageData(0, 0, width, height);
  const data = frame.data;
  const sample = (x: number, y: number) => {
    const i = (y * width + x) * 4;
    return [data[i] ?? 0, data[i + 1] ?? 0, data[i + 2] ?? 0, data[i + 3] ?? 0] as const;
  };
  const isNearWhite = (r: number, g: number, b: number, a: number) =>
    a > 20 && r > 232 && g > 232 && b > 232;
  const corners = [sample(0, 0), sample(width - 1, 0), sample(0, height - 1), sample(width - 1, height - 1)];
  const bakedWhiteBg = corners.filter(([r, g, b, a]) => isNearWhite(r, g, b, a)).length >= 3;

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i] ?? 0;
    const g = data[i + 1] ?? 0;
    const b = data[i + 2] ?? 0;
    const a = data[i + 3] ?? 0;
    if (a < 16 || (bakedWhiteBg && isNearWhite(r, g, b, a))) {
      data[i + 3] = 0;
      continue;
    }
    data[i] = 255;
    data[i + 1] = 255;
    data[i + 2] = 255;
  }
  ctx.putImageData(frame, 0, 0);
  return canvas.toDataURL("image/png");
}

export function WelcomeWhiteLogo({ src }: { src: string }) {
  const [mark, setMark] = useState<string | null>(null);

  useEffect(() => {
    if (src.startsWith("/brand/logo-byound") || src.includes("logo-byound-blanc")) {
      setMark(src);
      return;
    }
    let cancelled = false;
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => {
      if (cancelled) return;
      try {
        setMark(toWhiteMark(image) || src);
      } catch {
        setMark(src);
      }
    };
    image.onerror = () => {
      if (!cancelled) setMark(src);
    };
    image.src = src;
    return () => {
      cancelled = true;
    };
  }, [src]);

  if (!mark) {
    return <div className="h-[72px] w-[200px]" aria-hidden />;
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={mark} alt="" className="h-[72px] w-auto max-w-[280px] object-contain" />
  );
}
