"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";

type FeatureRow = { feature_key: string; is_enabled: boolean | null };

type Props = {
  orgId: string;
  initialFeatures: FeatureRow[];
};

const FEATURE_LIST = [
  {
    key: "beyond_rh",
    label: "Dashboard RH",
    description: "Ouvre ou ferme le tableau de bord RH, même si le client n’est pas facturé sur la plateforme.",
  },
  {
    key: "beyond_lms",
    label: "LMS",
    description: "Formations internes, parcours et Byound Online.",
  },
  {
    key: "beyond_connect",
    label: "Recrutement",
    description: "Offres, ATS et matching. À activer ou couper à tout moment (prélèvement, SEPA, etc.).",
  },
  {
    key: "beyond_care",
    label: "Byound Care",
    description: "Suivi RH / accompagnement et indicateurs care.",
  },
];

export function OrganizationFeaturesPanel({ orgId, initialFeatures }: Props) {
  const initialMap = useMemo(() => {
    const map = new Map<string, boolean>();
    initialFeatures.forEach((feature) => {
      map.set(feature.feature_key, Boolean(feature.is_enabled));
    });
    return map;
  }, [initialFeatures]);

  const [featureState, setFeatureState] = useState<Record<string, boolean>>(() =>
    FEATURE_LIST.reduce<Record<string, boolean>>((acc, feature) => {
      acc[feature.key] = initialMap.get(feature.key) ?? false;
      return acc;
    }, {})
  );

  const handleToggle = async (featureKey: string, value: boolean) => {
    setFeatureState((prev) => ({ ...prev, [featureKey]: value }));
    try {
      const response = await fetch(`/api/super/organisations/${orgId}/features`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ feature_key: featureKey, is_enabled: value }),
      });
      const payload = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        throw new Error(payload?.error || "Erreur lors de la mise à jour du produit");
      }
      const label = FEATURE_LIST.find((item) => item.key === featureKey)?.label ?? "Produit";
      toast.success(`Accès ${label} ${value ? "activé" : "désactivé"}`);
    } catch (error) {
      console.error("Error updating feature:", error);
      setFeatureState((prev) => ({ ...prev, [featureKey]: !value }));
      toast.error(error instanceof Error ? error.message : "Erreur lors de la mise à jour");
    }
  };

  return (
    <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
      {FEATURE_LIST.map((feature) => (
        <div
          key={feature.key}
          className="flex items-start justify-between gap-4 rounded-lg border border-gray-200 bg-white p-4"
        >
          <div>
            <p className="text-sm font-semibold text-gray-900">{feature.label}</p>
            <p className="text-xs text-gray-600 mt-1">{feature.description}</p>
          </div>
          <input
            type="checkbox"
            className="h-4 w-4 mt-1"
            checked={featureState[feature.key]}
            onChange={(e) => handleToggle(feature.key, e.target.checked)}
          />
        </div>
      ))}
    </div>
  );
}
