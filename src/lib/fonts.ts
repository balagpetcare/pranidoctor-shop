import { Play } from "next/font/google";
import localFont from "next/font/local";

/** Larkon's own UI font (Latin). */
export const fontPlay = Play({
  subsets: ["latin"],
  weight: ["400", "700"],
  display: "swap",
  variable: "--font-play",
});

/**
 * Bengali glyphs: Noto Sans Bengali, self-hosted (SIL OFL — src/fonts/noto-sans-bengali/OFL-LICENSE.txt).
 * Used automatically when the UI language is Bengali (see _shop.scss).
 */
export const fontBengali = localFont({
  src: "../fonts/noto-sans-bengali/noto-sans-bengali-bengali-wght-normal.woff2",
  weight: "100 900",
  style: "normal",
  variable: "--font-pd-bn",
  display: "swap",
});
