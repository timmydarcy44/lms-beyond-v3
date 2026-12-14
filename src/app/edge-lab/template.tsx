import { PageEnter } from "@/components/ui/page-enter";

export default function PublicSiteTemplate({ children }: { children: React.ReactNode }) {
  return <PageEnter>{children}</PageEnter>;
}
