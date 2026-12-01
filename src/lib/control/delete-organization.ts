import type { SupabaseClient } from "@supabase/supabase-js";

function ignorableMissing(message: string): boolean {
  return /schema cache|does not exist|Could not find the table|Could not find the function/i.test(
    message,
  );
}

export async function deleteClientOrganization(
  service: SupabaseClient,
  organizationId: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { error: rpcError } = await service.rpc("staff_delete_organization", {
    p_org_id: organizationId,
  });
  if (!rpcError) return { ok: true };
  if (!ignorableMissing(rpcError.message)) {
    // La fonction existe mais a échoué : retomber sur le chemin manuel.
    console.error("[control] staff_delete_organization:", rpcError.message);
  }

  const { data: dossiers, error: listError } = await service
    .from("formation_dossiers")
    .select("id")
    .eq("organization_id", organizationId);
  if (listError && !ignorableMissing(listError.message)) {
    return { ok: false, error: listError.message };
  }

  const dossierIds = (dossiers ?? []).map((row) => String(row.id));
  if (dossierIds.length) {
    const childTables = [
      "formation_events",
      "formation_assignments",
      "formation_documents",
      "formation_participants",
      "formation_relances",
      "formation_assessments",
      "backstage_mails",
    ] as const;
    for (const table of childTables) {
      const { error } = await service.from(table).delete().in("dossier_id", dossierIds);
      if (error && !ignorableMissing(error.message)) {
        return { ok: false, error: `${table}: ${error.message}` };
      }
    }

    const { error: dossierDeleteError } = await service
      .from("formation_dossiers")
      .delete()
      .in("id", dossierIds);
    if (dossierDeleteError) {
      return {
        ok: false,
        error:
          dossierDeleteError.message || "Impossible de supprimer les dossiers de formation liés",
      };
    }
  }

  const extraDeletes: Array<{ table: string; column: string }> = [
    { table: "training_courses", column: "organization_id" },
    { table: "organization_need_analyses", column: "organization_id" },
    { table: "org_outbound_emails", column: "org_id" },
    { table: "org_activity", column: "org_id" },
  ];
  for (const { table, column } of extraDeletes) {
    const { error } = await service.from(table).delete().eq(column, organizationId);
    if (error && !ignorableMissing(error.message)) {
      return { ok: false, error: `${table}: ${error.message}` };
    }
  }

  const { error } = await service.from("organizations").delete().eq("id", organizationId);
  if (error) {
    return { ok: false, error: error.message || "Erreur lors de la suppression" };
  }
  return { ok: true };
}
