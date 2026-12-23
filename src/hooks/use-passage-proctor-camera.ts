"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type ProctorCameraStatus = "idle" | "requesting" | "live" | "denied" | "lost";

function cameraHelp() {
  const agent = typeof navigator === "undefined" ? "" : navigator.userAgent;
  if (/Safari/.test(agent) && !/Chrome/.test(agent)) {
    return "Safari : Réglages du site, puis Caméra, Autoriser. Revenez ici et réessayez.";
  }
  if (/Firefox/.test(agent)) {
    return "Firefox : l'icône à gauche de l'adresse, autoriser la caméra, puis réessayez.";
  }
  return "Chrome : l'icône à gauche de l'adresse, autoriser la caméra, puis réessayez.";
}

export function usePassageProctorCamera({
  enabled,
  onLost,
}: {
  enabled: boolean;
  onLost: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const lostRef = useRef(false);
  const onLostRef = useRef(onLost);
  onLostRef.current = onLost;
  const [status, setStatus] = useState<ProctorCameraStatus>("idle");
  const [help, setHelp] = useState("");

  const stopStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);

  const handleLost = useCallback(() => {
    if (lostRef.current) return;
    lostRef.current = true;
    stopStream();
    setStatus("lost");
    onLostRef.current();
  }, [stopStream]);

  const start = useCallback(async () => {
    if (!enabled || typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setHelp("Ce navigateur ne permet pas d'allumer la caméra.");
      setStatus("denied");
      return;
    }
    setStatus("requesting");
    setHelp("");
    lostRef.current = false;
    try {
      stopStream();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      streamRef.current = stream;
      const track = stream.getVideoTracks()[0];
      if (!track) {
        stopStream();
        setHelp("Aucune caméra n'a été détectée.");
        setStatus("denied");
        return;
      }
      track.addEventListener("ended", handleLost);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.muted = true;
        await videoRef.current.play().catch(() => undefined);
      }
      setStatus("live");
    } catch {
      setHelp(cameraHelp());
      setStatus("denied");
    }
  }, [enabled, handleLost, stopStream]);

  useEffect(() => {
    if (!enabled) {
      stopStream();
      setStatus("idle");
      return;
    }
    const tick = window.setInterval(() => {
      const track = streamRef.current?.getVideoTracks()[0];
      if (!track) return;
      if (track.readyState === "ended") handleLost();
    }, 1000);
    return () => {
      window.clearInterval(tick);
      stopStream();
    };
  }, [enabled, handleLost, stopStream]);

  return { videoRef, status, help, start };
}
