"use client";

import { useEffect, useState } from "react";
import { openQuestionOf, type BadgeMethodConfig } from "@/lib/openbadges/badge-method-config";
import { useBadgeAssessmentIntegrity } from "@/hooks/use-badge-assessment-integrity";
import { usePassageProctorCamera } from "@/hooks/use-passage-proctor-camera";
import {
  isWrittenBadgeExam,
  type BadgeIntegrityMetrics,
} from "@/lib/openbadges/badge-assessment-integrity";
import { PassageCase } from "@/components/open-badges/passage/passage-case";
import { PassageOral, PassageVideo } from "@/components/open-badges/passage/passage-media";
import { PassageQuiz } from "@/components/open-badges/passage/passage-quiz";
import { PassageSituation } from "@/components/open-badges/passage/passage-situation";
import { PassageStopped } from "@/components/open-badges/passage/passage-chrome";
import { PassageCameraGate, PassageCameraPip } from "@/components/open-badges/passage/passage-proctor-camera";
import { addBusinessDays, formatFrenchDate, type PassageMeta } from "@/components/open-badges/passage/passage-meta";

const MINUTES: Record<string, number> = {
  qcm: 20,
  case_study: 45,
  playground: 20,
  video: 10,
  dictation: 5,
  pdf_upload: 15,
};

export function examMinutes(methodId: string) {
  return MINUTES[methodId] ?? 15;
}

export function PassageExamHost({
  badgeClassId,
  userId,
  method,
  meta,
  preview,
  accommodation,
  seed,
  onSubmit,
  onLeave,
  onTick,
}: {
  badgeClassId: string;
  userId: string;
  method: BadgeMethodConfig;
  meta: PassageMeta;
  preview: boolean;
  accommodation: boolean;
  seed: string;
  onSubmit: (text: string, metrics: BadgeIntegrityMetrics) => void;
  onLeave: () => void;
  onTick?: (secondsLeft: number) => void;
}) {
  const written = isWrittenBadgeExam(method.methodId);
  const integrity = useBadgeAssessmentIntegrity({
    badgeClassId,
    methodId: method.methodId,
    userId,
    enabled: true,
    enforce: written && meta.integrityCheck,
    preview,
    block: meta.integrityConsequence === "attempt",
    toleranceMs: meta.integrityToleranceSec * 1000,
    toleratedLeaves: meta.integrityToleratedLeaves,
  });
  const camera = usePassageProctorCamera({
    enabled: written,
    onLost: integrity.failCamera,
  });
  const examReady = !written || camera.status === "live";
  const total = Math.round(examMinutes(method.methodId) * 60 * (accommodation ? 4 / 3 : 1));
  const [left, setLeft] = useState(total);
  const [dismissedStop, setDismissedStop] = useState(false);

  useEffect(() => {
    if (!examReady) return;
    integrity.arm();
  }, [examReady, integrity.arm]);

  useEffect(() => {
    if (!examReady) return;
    const timer = window.setInterval(() => setLeft((value) => (value > 0 ? value - 1 : 0)), 1000);
    return () => window.clearInterval(timer);
  }, [examReady]);

  useEffect(() => {
    onTick?.(left);
  }, [left, onTick]);

  const retry = addBusinessDays(new Date(), meta.retryDelayDays);
  useEffect(() => {
    if (!integrity.stopped || preview) return;
    window.localStorage.setItem(
      `badge-passage-lock:${userId}:${badgeClassId}:${method.methodId}`,
      retry.toISOString(),
    );
  }, [badgeClassId, integrity.stopped, meta.retryDelayDays, method.methodId, preview, userId]);

  if (integrity.stopped && !(preview && dismissedStop)) {
    return (
      <PassageStopped
        reason={integrity.stopReason === "camera" ? "camera" : "leave"}
        attemptsLeft={Math.max(0, meta.attempts - 1)}
        retryDate={formatFrenchDate(retry)}
        onLeave={onLeave}
        onContinue={preview ? () => setDismissedStop(true) : undefined}
      />
    );
  }

  const send = (text: string) => onSubmit(text, integrity.getMetricsSnapshot());
  const prompt = openQuestionOf(method);
  const cameraLive = camera.status === "live";

  let exam = null;
  if (written && !cameraLive) {
    exam = <PassageCameraGate status={camera.status} help={camera.help} onStart={() => void camera.start()} />;
  } else if (method.methodId === "qcm") {
    exam = <PassageQuiz method={method} seed={seed} secondsLeft={left} warning={integrity.warning} onSubmit={send} />;
  } else if (method.methodId === "case_study") {
    exam = <PassageCase method={method} warning={integrity.warning} secondsLeft={left} onSubmit={send} />;
  } else if (method.methodId === "playground") {
    exam = <PassageSituation method={method} onSubmit={send} />;
  } else if (method.methodId === "video") {
    exam = (
      <PassageVideo
        prompt={prompt}
        preview={preview}
        uploadUrl={`/api/earner/badges/${badgeClassId}/media`}
        onSubmit={send}
      />
    );
  } else if (method.methodId === "dictation") {
    exam = (
      <PassageOral
        prompt={prompt}
        preview={preview}
        uploadUrl={`/api/earner/badges/${badgeClassId}/media`}
        onSubmit={send}
      />
    );
  } else {
    exam = (
      <div className="mx-auto max-w-xl px-6 py-10">
        <p className="text-sm text-[#B4B8C8]">{prompt || "Déposez votre document."}</p>
        <textarea
          className="mt-4 w-full rounded-2xl border border-[#1E2130] bg-[#15171E] p-3 text-sm"
          rows={8}
          placeholder="Lien ou texte du document"
          onBlur={(event) => {
            if (event.target.value.trim()) send(event.target.value);
          }}
        />
      </div>
    );
  }

  return (
    <>
      {written ? <PassageCameraPip videoRef={camera.videoRef} live={cameraLive} /> : null}
      {exam}
    </>
  );
}
