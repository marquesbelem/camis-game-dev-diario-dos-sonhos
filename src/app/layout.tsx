import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { MobileInstallPrompt } from "@/components/MobileInstallPrompt";
import { ProgressionProvider } from "@/components/ProgressionProvider";
import { ThemeProvider } from "@/components/ThemeProvider";
import { VisualProgressionLayer } from "@/components/VisualProgressionLayer";
import { SITE_CONFIG } from "@/config/site";
import { I18nProvider } from "@/i18n/I18nProvider";
import { Analytics } from "@vercel/analytics/next";

const raleway = localFont({
  src: "./fonts/Raleway-VariableFont_wght.ttf",
  variable: "--font-raleway",
  weight: "100 900",
  display: "swap",
});

const ubuntu = localFont({
  src: [
    { path: "./fonts/Ubuntu-Regular.ttf", weight: "400", style: "normal" },
    { path: "./fonts/Ubuntu-Medium.ttf", weight: "500", style: "normal" },
    { path: "./fonts/Ubuntu-Bold.ttf", weight: "700", style: "normal" },
  ],
  variable: "--font-ubuntu",
  display: "swap",
});

const bungee = localFont({
  src: "./fonts/Bungee-Regular.ttf",
  variable: "--font-bungee",
  weight: "400",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F8FAFC" },
    { media: "(prefers-color-scheme: dark)", color: "#020617" },
  ],
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_CONFIG.url),
  title: {
    default: "Diário dos Sonhos — Escala CEC | Umbanda & Autoconhecimento",
    template: "%s | Diário dos Sonhos — Escala CEC",
  },
  description: SITE_CONFIG.description,
  keywords: [
    "diário dos sonhos",
    "escala CEC",
    "sonhos e mediunidade na umbanda",
    "Rodrigo Queiroz",
    "sonho mediúnico",
    "registro de sonhos",
    "clareza emoção confirmação",
    "umbanda",
    "autoconhecimento espiritual",
  ],
  authors: [{ name: SITE_CONFIG.brand.name, url: SITE_CONFIG.brand.url }],
  creator: SITE_CONFIG.brand.name,
  alternates: {
    canonical: "/",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: SITE_CONFIG.shortName,
  },
  openGraph: {
    type: "website",
    locale: SITE_CONFIG.locale,
    url: SITE_CONFIG.url,
    siteName: SITE_CONFIG.shortName,
    title: "Diário dos Sonhos — Escala CEC (Clareza, Emoção e Confirmação)",
    description: SITE_CONFIG.description,
  },
  twitter: {
    card: "summary_large_image",
    title: "Diário dos Sonhos — Escala CEC",
    description: SITE_CONFIG.description,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-snippet": -1,
      "max-image-preview": "large",
      "max-video-preview": -1,
    },
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-BR"
      suppressHydrationWarning
      className={`${raleway.variable} ${ubuntu.variable} ${bungee.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[var(--background)] text-[var(--foreground)]">
        <script
          dangerouslySetInnerHTML={{
            __html:
              "window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.__deferredPwaPrompt=e;});",
          }}
        />
        <ThemeProvider>
          <I18nProvider>
            <ProgressionProvider>
              <VisualProgressionLayer />
              <div className="relative z-10 flex min-h-full flex-1 flex-col">
                {children}
                <MobileInstallPrompt />
              </div>
            </ProgressionProvider>
          </I18nProvider>
        </ThemeProvider>
        <Analytics />
      </body>
    </html>
  );
}
