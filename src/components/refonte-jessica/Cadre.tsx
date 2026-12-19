import type { ReactNode } from "react";
import { Inter, Libre_Caslon_Display } from "next/font/google";
import Entete from "./Entete";
import PiedDePage from "./PiedDePage";
import "./refonte-jessica.css";

const inter = Inter({ subsets: ["latin"], variable: "--jc-inter", display: "swap" });
const caslon = Libre_Caslon_Display({ subsets: ["latin"], weight: "400", variable: "--jc-caslon", display: "swap" });

export default function Cadre({ children }: { children: ReactNode }) {
  return (
    <div id="top" className={`jc-site ${inter.variable} ${caslon.variable}`}>
      <Entete />
      <main>{children}</main>
      <PiedDePage />
    </div>
  );
}
