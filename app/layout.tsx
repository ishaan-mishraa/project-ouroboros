import type { Metadata, Viewport } from "next";
import { Literata, Schibsted_Grotesk } from "next/font/google";
import Link from "next/link";
import "./globals.css";

// The grotesk is the site speaking. The serif is only ever a government speaking.
const sans = Schibsted_Grotesk({ subsets: ["latin", "latin-ext"], variable: "--font-sans" });
const serif = Literata({ subsets: ["latin", "latin-ext"], variable: "--font-serif" });

const description = "A daily record of what governments say and do, checked for places where it conflicts.";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://ouroboros.ishaanm.dev"),
  title: { default: "Ouroboros: where governments contradict themselves", template: "%s | Ouroboros" },
  description,
  alternates: { types: { "application/rss+xml": "/feed.xml" } },
  openGraph: { title: "Ouroboros", description, type: "website" },
};

export const viewport: Viewport = { themeColor: "#dbe6de" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${serif.variable}`}>
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <header className="top">
          <Link href="/" className="wordmark">
            <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M19 4.6A11.8 11.8 0 1 1 11.6 5" /><path d="M17 .8 26 6.4 18.4 9.4Z" /></svg>
            Ouroboros
          </Link>
          <nav aria-label="Main">
            <Link href="/vote">Vote</Link>
            <Link href="/then-and-now">Then and now</Link>
            <Link href="/record">Record</Link>
            <Link href="/check">Check<span> a statement</span></Link>
            <Link href="/how-it-works">How it works</Link>
          </nav>
        </header>
        <main id="main">{children}</main>
        <footer className="foot">
          <p>An AI reads the news to build this record, and it can get things wrong. Open the source before you rely on a claim.</p>
          <p>Built by <a href="https://ishaanm.dev">Ishaan Mishra</a>. <a href="https://github.com/ishaan-mishraa/project-ouroboros">Source code</a></p>
        </footer>
      </body>
    </html>
  );
}
