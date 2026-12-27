import type { ReactNode } from "react";
import { JadeInternalFill } from "@/components/demo/jade-internal-fill";
import { ExpertAccessProvider } from "@/components/expert/expert-access-provider";
import { ExpertRouteGuard } from "@/components/expert/expert-route-guard";
import { ExpertShell } from "@/components/expert/expert-shell";
import { isEdgeCertified } from "@/lib/expert/expert-certification";
import type { ExpertAccessRow } from "@/lib/expert/expert-access";
import { isExpertApproved } from "@/lib/expert/expert-access";
import type { ExpertMembership, ExpertPole } from "@/lib/expert/poles";

export function ExpertFrame({
  expert,
  emailConfirmed,
  pole,
  memberships,
  managerPoles,
  children,
  variant = "expert",
}: {
  expert: ExpertAccessRow;
  emailConfirmed: boolean;
  pole: ExpertPole;
  memberships: ExpertMembership[];
  managerPoles: ExpertPole[];
  children: ReactNode;
  variant?: "expert" | "praticien";
}) {
  const name =
    [expert.first_name, expert.last_name].filter(Boolean).join(" ").trim() ||
    (variant === "praticien" ? "Praticien" : "Expert");
  return (
    <ExpertAccessProvider expert={expert} emailConfirmed={emailConfirmed}>
      <div className={variant === "praticien" ? "expert-theme praticien-theme" : "expert-theme"}>
        <ExpertRouteGuard>
          <ExpertShell
            name={name}
            certified={isEdgeCertified(expert)}
            restricted={variant === "praticien" ? false : !isExpertApproved(expert)}
            photoUrl={expert.photo_url || expert.avatar_url}
            pole={pole}
            memberships={memberships}
            managerPoles={managerPoles}
            variant={variant}
          >
            <JadeInternalFill>{children}</JadeInternalFill>
          </ExpertShell>
        </ExpertRouteGuard>
      </div>
    </ExpertAccessProvider>
  );
}
