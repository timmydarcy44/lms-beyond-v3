const ROLE_FR: Record<string, string> = {
  admin: "administrateur",
  learner: "apprenant",
  tutor: "tuteur",
  tuteur: "tuteur",
  member: "membre",
};

const ACTION_FR: Record<string, string> = {
  account_created: "Compte créé",
  address_updated: "Adresse mise à jour",
  member_joined: "Quelqu’un a rejoint le compte",
  invite_sent: "Invitation envoyée",
  invite_collaborator: "Invitation d’un collaborateur",
  import_collaborators: "Import de collaborateurs",
  grant_lms_course: "Parcours LMS mis à disposition",
  assign_course: "Formation assignée",
  unassign_course: "Formation retirée du compte",
  note_updated: "Note interne mise à jour",
  assign_account_manager: "Chargé de compte assigné",
  account_manager_assigned: "Chargé de compte assigné",
  contact_updated: "Coordonnées du contact mises à jour",
  impersonation_start: "A consulté l’espace client (lecture seule)",
  impersonation_write: "A ouvert l’espace client pour le modifier",
  impersonation_end: "A quitté l’espace client",
  grant_tutor: "Rôle tuteur activé",
  revoke_tutor: "Rôle tuteur retiré",
  change_role: "Rôle d’un membre modifié",
  deactivate_member: "Membre désactivé",
  send_password_invite: "Lien de mot de passe envoyé",
  create_badge: "Badge créé",
  attach_participants: "Participants rattachés à un dossier",
  surmesure_proposed: "Formation sur-mesure proposée au client",
  surmesure_accepted: "Le client a accepté la formation sur-mesure",
  surmesure_change_requested: "Le client a demandé une modification de la formation sur-mesure",
  issue_invoice: "Facture émise",
  devis_change_request: "Demande de modification d’un devis",
  logo_updated: "Logo de l’entreprise mis à jour",
  logo_removed: "Logo de l’entreprise retiré",
};

function payloadString(payload: Record<string, unknown> | null | undefined, key: string) {
  const value = payload?.[key];
  if (typeof value === "string" && value.trim()) return value.trim();
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return "";
}

function titleFromPayload(payload: Record<string, unknown> | null | undefined) {
  return payloadString(payload, "title") || payloadString(payload, "name") || payloadString(payload, "object_label");
}

export function formatOrgActivityActor(
  actorType: string | null | undefined,
  accountName: string,
) {
  if (actorType === "byound_on_behalf") return "Byound";
  if (actorType === "system") return "Système";
  return accountName?.trim() ? `Le client (${accountName.trim()})` : "Le client";
}

export function orgActivityKind(actorType: string | null | undefined): "byound" | "client" | "system" {
  if (actorType === "byound_on_behalf") return "byound";
  if (actorType === "system") return "system";
  return "client";
}

export type OrgActivityRow = {
  id: string;
  actor_type?: string | null;
  action?: string | null;
  payload?: Record<string, unknown> | null;
  created_at: string;
};

export type OrgActivityEntry = {
  id: string;
  kind: "byound" | "client" | "system";
  actorLabel: string;
  label: string;
  createdAt: string;
  endedAt?: string;
};

const IMPERSONATION = new Set(["impersonation_start", "impersonation_write", "impersonation_end"]);
const SESSION_GAP_MS = 20 * 60 * 1000;

function isImpersonation(action: string) {
  return IMPERSONATION.has(action);
}

function sessionLabel(actions: string[]) {
  if (actions.includes("impersonation_write")) {
    return "A travaillé dans l’espace client (modifications possibles)";
  }
  if (actions.includes("impersonation_start") && !actions.includes("impersonation_end")) {
    return "A consulté l’espace client (lecture seule)";
  }
  if (actions.every((action) => action === "impersonation_end")) {
    return "A quitté l’espace client";
  }
  return "A consulté l’espace client";
}

function timeMs(value: string) {
  const ms = new Date(value).getTime();
  return Number.isFinite(ms) ? ms : 0;
}

/** Regroupe les allers-retours « voir comme le client » et trie du plus récent au plus ancien. */
export function presentOrgActivityFeed(items: OrgActivityRow[], accountName: string): OrgActivityEntry[] {
  const sorted = [...items].sort((a, b) => timeMs(a.created_at) - timeMs(b.created_at));
  const entries: OrgActivityEntry[] = [];
  let i = 0;
  while (i < sorted.length) {
    const row = sorted[i]!;
    const action = String(row.action ?? "");
    if (!isImpersonation(action)) {
      entries.push({
        id: row.id,
        kind: orgActivityKind(row.actor_type),
        actorLabel: formatOrgActivityActor(row.actor_type, accountName),
        label: formatOrgActivityLabel(action, row.payload),
        createdAt: row.created_at,
      });
      i += 1;
      continue;
    }
    const session = [row];
    const actions = [action];
    i += 1;
    while (i < sorted.length) {
      const next = sorted[i]!;
      const nextAction = String(next.action ?? "");
      if (!isImpersonation(nextAction)) break;
      if (next.actor_type !== row.actor_type) break;
      if (timeMs(next.created_at) - timeMs(session[session.length - 1]!.created_at) > SESSION_GAP_MS) break;
      session.push(next);
      actions.push(nextAction);
      i += 1;
    }
    const start = session[0]!;
    const end = session[session.length - 1]!;
    entries.push({
      id: start.id,
      kind: orgActivityKind(row.actor_type),
      actorLabel: formatOrgActivityActor(row.actor_type, accountName),
      label: session.length === 1 ? formatOrgActivityLabel(action, row.payload) : sessionLabel(actions),
      createdAt: start.created_at,
      endedAt: session.length > 1 ? end.created_at : undefined,
    });
  }
  return entries.reverse();
}

export function formatOrgActivityLabel(
  action: string | null | undefined,
  payload?: Record<string, unknown> | null,
) {
  const key = String(action ?? "").trim();
  if (!key) return "Événement enregistré";

  const mapped = ACTION_FR[key];
  const title = titleFromPayload(payload);
  const email = payloadString(payload, "email");
  const created = payloadString(payload, "created");
  const attached = payloadString(payload, "attached");
  const role = ROLE_FR[payloadString(payload, "role")] || payloadString(payload, "role");
  const number = payloadString(payload, "number");

  if (mapped) {
    if (key === "invite_collaborator" && email) return `Invitation envoyée à ${email}`;
    if (key === "send_password_invite" && email) return `Lien de mot de passe envoyé à ${email}`;
    if (key === "import_collaborators" && created) {
      return `${created} collaborateur${created === "1" ? "" : "s"} importé${created === "1" ? "" : "s"}`;
    }
    if (key === "assign_course") {
      if (title && created) {
        return `${mapped} : ${title} (${created} participant${created === "1" ? "" : "s"})`;
      }
      if (title) return `${mapped} : ${title}`;
      if (created) return `${mapped} (${created} participant${created === "1" ? "" : "s"})`;
    }
    if ((key === "grant_lms_course" || key === "unassign_course") && title) {
      return `${mapped} : ${title}`;
    }
    if (key === "change_role" && role) return `Rôle modifié : ${role}`;
    if (key === "create_badge" && title) return `Badge créé : ${title}`;
    if (key === "attach_participants" && attached) {
      return `${attached} participant${attached === "1" ? "" : "s"} rattaché${attached === "1" ? "" : "s"} à un dossier`;
    }
    if (
      (key === "surmesure_proposed" || key === "surmesure_accepted" || key === "surmesure_change_requested") &&
      title
    ) {
      return `${mapped} : ${title}`;
    }
    if (key === "issue_invoice") {
      if (number && title) return `Facture ${number} émise — ${title}`;
      if (number) return `Facture ${number} émise`;
      if (title) return `Facture émise — ${title}`;
    }
    return mapped;
  }

  if (/[àâäéèêëïîôùûüç]| /.test(key) || key.includes("—") || key.includes("’")) {
    return key;
  }

  return "Événement enregistré";
}
