"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { RevolutAssessment } from "@/components/formation-assessments/revolut-assessment";
import type { AssessmentQuestion } from "@/lib/formation-assessments/types";

type Payload = {
  title: string;
  status: string;
  questions: AssessmentQuestion[];
  answers: Record<string, unknown>;
};

export default function CfaPositionnementPage() {
  const params = useParams();
  const token = String(params.token ?? "");
  const [data, setData] = useState<Payload | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch(`/api/cfa/positionnement/${encodeURIComponent(token)}`);
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || "Lien invalide");
      return;
    }
    setData(json as Payload);
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  if (error && !data) {
    return <main className="min-h-screen bg-[#0A0618] px-4 py-10 text-red-300">{error}</main>;
  }
  if (!data) {
    return <main className="min-h-screen bg-[#0A0618] px-4 py-10 text-[#B7A9D9]">Chargement…</main>;
  }

  return (
    <RevolutAssessment
      key={token}
      title={data.title}
      kind="positionnement"
      questions={data.questions}
      initialAnswers={data.answers || {}}
      alreadyDone={data.status === "completed"}
      onPersist={async (answers, complete) => {
        const res = await fetch(`/api/cfa/positionnement/${encodeURIComponent(token)}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ answers, complete }),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(json.error || "Enregistrement impossible");
      }}
    />
  );
}
