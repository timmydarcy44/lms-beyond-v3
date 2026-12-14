"use client";

import { usePathname } from "next/navigation";
import { ByoundBusinessQualiopiSection } from "@/components/edge-site/premium/byound-business-qualiopi-section";
import { EdgePremiumConfigProvider } from "@/components/edge-site/premium/edge-premium-config-context";
import { EdgePremiumFixedHeader } from "@/components/edge-site/premium/edge-premium-fixed-header";
import { EdgePremiumFooter } from "@/components/edge-site/premium/edge-premium-footer";
import { PageEnter } from "@/components/ui/page-enter";
import { shouldInjectQualiopiInPremiumShell } from "@/lib/edge-site/byound-business-qualiopi";
import type { EdgePremiumConfig } from "@/lib/edge-site/premium-constants";

type Props = {
  children: React.ReactNode;
  config: EdgePremiumConfig;
  overlayNav?: boolean;
  navChrome?: "dark" | "light";
  showTopBar?: boolean;
  showFooter?: boolean;
};

export function EdgePremiumShellClient({
  children,
  config,
  overlayNav = true,
  navChrome = "dark",
  showTopBar = true,
  showFooter = true,
}: Props) {
  const pathname = usePathname() ?? "";
  const showQualiopi = shouldInjectQualiopiInPremiumShell(pathname);

  return (
    <EdgePremiumConfigProvider config={config}>
      <div
        className={
          navChrome === "light"
            ? "min-h-screen bg-white font-sans antialiased"
            : "min-h-screen bg-[#070C1C] font-sans antialiased"
        }
      >
        <EdgePremiumFixedHeader
          overlayNav={overlayNav}
          navChrome={navChrome}
          showTopBar={showTopBar}
        />
        <main
          className={
            overlayNav
              ? undefined
              : showTopBar
                ? "pt-16 lg:pt-[100px]"
                : "pt-[76px]"
          }
        >
          <PageEnter>{children}</PageEnter>
        </main>
        {showQualiopi ? <ByoundBusinessQualiopiSection /> : null}
        {showFooter ? <EdgePremiumFooter /> : null}
      </div>
    </EdgePremiumConfigProvider>
  );
}
