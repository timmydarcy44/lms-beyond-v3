import { getServiceRoleClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const metadata = { title: "Demandes d’intervention | Super" };

export default async function SuperInterventionRequestsPage() {
  const db = getServiceRoleClient();
  const query = db
    ? await db
        .from("expert_intervention_requests")
        .select("id,company,contact_name,contact_email,need,status,created_at,formation_title,expert_id")
        .order("created_at", { ascending: false })
        .limit(100)
    : { data: [] as Array<Record<string, unknown>>, error: null };
  const data = query.error ? [] : query.data ?? [];
  const expertIds = [...new Set(data.map((row) => String(row.expert_id ?? "")).filter(Boolean))];
  const names = new Map<string, string>();
  if (db && expertIds.length) {
    const experts = await db.from("experts").select("id,first_name,last_name").in("id", expertIds);
    for (const expert of experts.data ?? []) {
      names.set(String(expert.id), [expert.first_name, expert.last_name].filter(Boolean).join(" "));
    }
  }

  return (
    <div className="p-6 lg:p-8">
      <h1 className="text-2xl font-extrabold text-white">Demandes d’intervention</h1>
      <p className="mt-2 text-sm text-[#9AA3BD]">Boîte Super — jamais transmise à l’expert.</p>
      <ul className="mt-6 space-y-3">
        {data.map((row) => {
          const name = names.get(String(row.expert_id ?? "")) || "";
          return (
            <li key={row.id} className="rounded-2xl border border-[#1A2340] bg-[#111831] px-5 py-4">
              <p className="text-sm font-extrabold text-white">
                {row.company} · {name || "Expert"}
              </p>
              <p className="mt-1 text-xs text-[#9AA3BD]">
                {row.contact_name} · {row.contact_email} · {row.status}
              </p>
              {row.formation_title ? <p className="mt-1 text-xs text-[#9AA3BD]">{row.formation_title}</p> : null}
              <p className="mt-2 text-sm text-[#E7EAF5]">{row.need}</p>
            </li>
          );
        })}
      </ul>
      {!(data ?? []).length ? <p className="mt-6 text-sm text-[#9AA3BD]">Aucune demande pour le moment.</p> : null}
    </div>
  );
}
