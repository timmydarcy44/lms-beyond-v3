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
  impersonation_start: "Ouverture de l’espace client (lecture)",
  impersonation_write: "Ouverture de l’espace client (écriture)",
  impersonation_end: "Fermeture de l’espace client",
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
  if (actorType === "byound_on_behalf") return `Byound, pour ${accountName}`;
  if (actorType === "system") return "Système";
  return "Le client";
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
