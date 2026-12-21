"use client";

import { useEffect, useRef, useState } from "react";

type RuntimeStore = Record<string, string>;

function map2004(key: string): string {
  if (key === "cmi.completion_status") return "cmi.core.lesson_status";
  if (key === "cmi.success_status") return "cmi.core.lesson_status";
  if (key === "cmi.location") return "cmi.core.lesson_location";
  if (key === "cmi.session_time") return "cmi.core.session_time";
  if (key === "cmi.score.raw") return "cmi.core.score.raw";
  if (key === "cmi.learner_id") return "cmi.core.student_id";
  if (key === "cmi.learner_name") return "cmi.core.student_name";
  return key;
}

function createApi(store: RuntimeStore) {
  const get = (key: string) => store[key] ?? store[map2004(key)] ?? "";
  const set = (key: string, value: string) => {
    store[key] = value;
    store[map2004(key)] = value;
    return "true";
  };
  const api12 = {
    LMSInitialize: () => "true",
    LMSFinish: () => "true",
    LMSGetValue: (key: string) => get(key),
    LMSSetValue: (key: string, value: string) => set(key, value),
    LMSCommit: () => "true",
    LMSGetLastError: () => "0",
    LMSGetErrorString: () => "No error",
    LMSGetDiagnostic: () => "",
  };
  const api2004 = {
    Initialize: () => "true",
    Terminate: () => "true",
    GetValue: (key: string) => get(key),
    SetValue: (key: string, value: string) => set(key, value),
    Commit: () => "true",
    GetLastError: () => "0",
    GetErrorString: () => "No error",
    GetDiagnostic: () => "",
  };
  return { api12, api2004, store };
}

export function ScormPlayer({
  courseId,
  title,
  launchPath,
}: {
  courseId: string;
  title: string;
  launchPath?: string | null;
}) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [src, setSrc] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const store: RuntimeStore = {
      "cmi.core.lesson_status": "incomplete",
      "cmi.core.lesson_location": "",
      "cmi.core.student_name": "",
      "cmi.core.student_id": "",
      "cmi.core.score.raw": "",
    };
    const { api12, api2004 } = createApi(store);
    const w = window as unknown as { API?: typeof api12; API_1484_11?: typeof api2004 };
    w.API = api12;
    w.API_1484_11 = api2004;
    const query = launchPath ? `?path=${encodeURIComponent(launchPath)}` : "";
    void fetch(`/api/lms/scorm/${courseId}/meta${query}`)
      .then(async (res) => {
        const json = (await res.json()) as { src?: string; error?: string };
        if (!res.ok) throw new Error(json.error || "Package SCORM illisible.");
        if (!cancelled) setSrc(json.src ?? null);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Lecture impossible");
      });
    return () => {
      cancelled = true;
    };
  }, [courseId, launchPath]);

  if (error) {
    return <p className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{error}</p>;
  }
  if (!src) {
    return <p className="text-sm text-slate-500">Chargement du module SCORM…</p>;
  }
  return (
    <iframe
      ref={frameRef}
      src={src}
      title={title}
      className="h-[70vh] w-full rounded-2xl border border-slate-200 bg-white"
      allow="fullscreen"
    />
  );
}
