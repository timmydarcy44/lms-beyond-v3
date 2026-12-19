"use client";

import { useEffect, useRef } from "react";

// La vidéo du cabinet, déjà hébergée pour le site actuel.
const VIDEO_CABINET =
  "https://zmcefidiiqqppowymoqb.supabase.co/storage/v1/object/public/jessica%20contentin/video%20hero%20v4.mp4";

export default function VideoCabinet({ className }: { className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);

  // Lecture automatique fiable (iPhone compris), sauf si la personne a demandé moins d'animations.
  useEffect(() => {
    const video = ref.current;
    if (!video || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    video.muted = true;
    video.play().catch(() => {});
  }, []);

  return (
    <video
      ref={ref}
      className={className}
      src={VIDEO_CABINET}
      poster="/refonte-jessica/cabinet-video-attente.jpg"
      muted
      loop
      playsInline
      preload="metadata"
      aria-label="Visite du cabinet, du bureau jusqu’à l’espace enfant"
    />
  );
}
