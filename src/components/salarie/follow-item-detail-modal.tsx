"use client";

import { createPortal } from "react-dom";
import type { LeanFollowContext } from "@/lib/entreprise/follow-lean-context";
import {
  FollowItemWorkspace,
  type FollowDetailItem,
} from "@/components/salarie/follow-item-workspace";

export type { FollowDetailItem };

export function FollowItemDetailModal({
  item,
  lean,
  mode,
  employeeId,
  onClose,
  onUpdated,
}: {
  item: FollowDetailItem;
  lean?: LeanFollowContext | null;
  mode: "employee" | "rh";
  employeeId?: string;
  onClose: () => void;
  onUpdated?: (item: FollowDetailItem) => void;
}) {
  if (typeof document === "undefined") return null;
  return createPortal(
    <div className="fixed inset-0 z-[200] overflow-y-auto bg-[#07080B]/70 p-4 lg:pl-[248px]">
      <div className="mx-auto my-6 max-w-5xl rounded-[32px] bg-[#F7F4EE] p-5 sm:p-8">
        <FollowItemWorkspace
          item={item}
          lean={lean ?? null}
          mode={mode}
          employeeId={employeeId}
          tone="light"
          onClose={onClose}
          onUpdated={onUpdated}
        />
      </div>
    </div>,
    document.body,
  );
}
