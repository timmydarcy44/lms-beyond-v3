import type { Metadata } from "next";
import { AppleStyleLogin } from "@/components/auth/apple-style-login";

export const metadata: Metadata = {
  title: "Connexion",
  robots: { index: false, follow: false },
};

export default function LoginPage() {
  return <AppleStyleLogin />;
}
