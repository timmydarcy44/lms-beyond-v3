"use client";

import type { ReactNode } from "react";
import type { JadeDemoSpace } from "@/lib/demo/jade-account";

export function JadeDemoGate({ children }: { space?: JadeDemoSpace; children: ReactNode }) {
  return children;
}
