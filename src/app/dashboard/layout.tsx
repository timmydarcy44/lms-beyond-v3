import type { Metadata } from "next";
import type { ReactNode } from "react";
import { LastSpaceTracker } from "@/components/auth/last-space-tracker";
import { QueryProvider } from "@/components/providers/query-provider";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function DashboardLayout({ children }: { children: ReactNode }) {
  // Provides React Query for dashboard surfaces (Sidebar uses useUserRole → useQuery).
  // RootLayout already provides SupabaseProvider.
  return (
    <QueryProvider>
      <LastSpaceTracker />
      {children}
    </QueryProvider>
  );
}
