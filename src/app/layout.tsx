import type { Metadata } from "next";
import { IBM_Plex_Sans, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";
import "@/styles/game.css";
import GameMount from "@/game/react/GameMount";

const plex = IBM_Plex_Sans({ subsets: ["latin"], weight: ["400", "600", "700"], variable: "--font-plex" });
const mono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "600"], variable: "--font-mono" });

export const metadata: Metadata = {
  title: "CodePulse",
  description: "Un site propre, calme et parfaitement stable. À condition de ne pas toucher au bouton.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr" className={`${plex.variable} ${mono.variable}`}>
      <body>
        <div id="cs-shake-root">{children}</div>
        <GameMount />
      </body>
    </html>
  );
}
