"use client";

import type { RefObject } from "react";
import { PassageButton } from "@/components/open-badges/passage/passage-chrome";
import type { ProctorCameraStatus } from "@/hooks/use-passage-proctor-camera";

export function PassageCameraGate({
  status,
  help,
  onStart,
}: {
  status: ProctorCameraStatus;
  help: string;
  onStart: () => void;
}) {
  const busy = status === "requesting";
  return (
    <div className="mx-auto max-w-lg px-6 py-16 text-center">
      <h1 className="text-2xl font-semibold">Allumez la caméra</h1>
      <p className="mt-3 text-sm text-[#B4B8C8]">
        Pendant le questionnaire et l&apos;étude de cas, la caméra reste allumée. Elle n&apos;est pas
        enregistrée. Si vous l&apos;éteignez, l&apos;épreuve s&apos;arrête et la tentative est perdue.
      </p>
      {help ? <p className="mt-4 text-sm text-[#F2C15A]">{help}</p> : null}
      <PassageButton disabled={busy} onClick={onStart} className="mt-6">
        {busy ? "Activation…" : status === "denied" ? "Réessayer" : "Allumer la caméra"}
      </PassageButton>
    </div>
  );
}

export function PassageCameraPip({
  videoRef,
  live,
}: {
  videoRef: RefObject<HTMLVideoElement | null>;
  live: boolean;
}) {
  return (
    <div
      className={
        live
          ? "pointer-events-none fixed bottom-4 right-4 z-30 w-36 overflow-hidden rounded-2xl bg-black shadow-lg sm:bottom-6 sm:right-6 sm:w-44"
          : "pointer-events-none fixed h-px w-px overflow-hidden opacity-0"
      }
    >
      <video
        ref={videoRef}
        muted
        playsInline
        autoPlay
        disablePictureInPicture
        className="aspect-[4/3] w-full object-cover [transform:scaleX(-1)]"
      />
      {live ? (
        <p className="absolute bottom-1.5 left-1.5 rounded-full bg-black/70 px-2 py-0.5 text-[10px] text-[#2FD08A]">
          Caméra allumée
        </p>
      ) : null}
    </div>
  );
}
