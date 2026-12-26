// Fonts are stored here so builds never depend on Google's servers.
// Next.js uses each constant's name as the CSS font-family, and the stylesheets
// refer to 'Inter' and 'Outfit' directly, so don't rename those two.
import localFont from "next/font/local";

export const Inter = localFont({ src: "./Inter.woff2", weight: "100 900", variable: "--font-inter" });
export const Outfit = localFont({ src: "./Outfit.woff2", weight: "100 900", variable: "--font-outfit" });
export const PlusJakartaSans = localFont({ src: "./PlusJakartaSans.woff2", weight: "200 800", variable: "--font-jakarta" });
export const SpaceGrotesk = localFont({ src: "./SpaceGrotesk.woff2", weight: "300 700" });
export const SpaceGroteskBold = localFont({ src: "./SpaceGrotesk-Bold.woff2", weight: "700" });
