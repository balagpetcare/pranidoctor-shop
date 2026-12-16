import type { Metadata } from "next";

import "react-toastify/dist/ReactToastify.css";
import "@/assets/scss/app.scss";

import AppProvidersWrapper from "@/components/wrappers/AppProvidersWrapper";
import { fontBengali, fontPlay } from "@/lib/fonts";

export const metadata: Metadata = {
  title: { default: "Prani Doctor Shop Admin", template: "%s | Prani Doctor Shop Admin" },
  description: "Catalogue administration for the Prani Doctor shop",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning>
      <body className={`${fontPlay.className} ${fontPlay.variable} ${fontBengali.variable}`}>
        <AppProvidersWrapper>{children}</AppProvidersWrapper>
      </body>
    </html>
  );
}
