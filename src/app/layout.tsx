import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "TestGuard - Online Proctored Testing Platform",
  description: "Create, administer, and monitor academic assessments with built-in anti-cheating mechanisms. AI-powered proctoring, real-time monitoring, and smart analytics.",
  keywords: ["TestGuard", "online testing", "proctored exams", "academic integrity", "education", "assessment"],
  authors: [{ name: "TestGuard Team" }],
  icons: {
    icon: "/logo.svg",
  },
  openGraph: {
    title: "TestGuard - Online Proctored Testing Platform",
    description: "Secure online proctored testing with AI-powered monitoring and smart analytics.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "TestGuard",
    description: "Secure online proctored testing platform",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        {children}
        <Toaster />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                if (localStorage.getItem('testguard_user')) {
                  document.documentElement.classList.add('dark');
                }
              } catch(e) {}
            `,
          }}
        />
      </body>
    </html>
  );
}
