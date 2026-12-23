import type { Metadata, Viewport } from "next";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { getMessages, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { fontDisplay, fontSans } from "@/lib/fonts";
import "../globals.css";

export const metadata: Metadata = {
  title: "Nikolaj Hvitfeldt Portfolio",
  description: "Personal portfolio website",
};

export const viewport: Viewport = {
  themeColor: "#05071a",
  colorScheme: "dark",
};

/**
 * Runs before first paint. `data-intro` plays the entrance once per visitor;
 * `data-deep-link` hides the pre-rendered home cards while a `#section` link
 * hydrates, so they never flash. Both are safe no-ops if the script fails.
 */
const PRE_PAINT_SCRIPT = `(function(){try{
var r=document.documentElement;
if(/^#(about|projects(\\/[a-z]+)?|experience|contact)$/i.test(location.hash)){r.dataset.deepLink="";setTimeout(function(){delete r.dataset.deepLink},3000)}
if(matchMedia("(prefers-reduced-motion: reduce)").matches||localStorage.getItem("intro-seen"))return;
localStorage.setItem("intro-seen","1");r.dataset.intro="";
setTimeout(function(){delete r.dataset.intro},1400);
}catch(e){}})()`;

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}>) {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);
  const messages = await getMessages();

  return (
    <html
      lang={locale}
      suppressHydrationWarning
      className={`dark scroll-smooth ${fontSans.variable} ${fontDisplay.variable}`}
      style={{ colorScheme: "dark", backgroundColor: "#05071a" }}
    >
      <body className={`${fontSans.className} antialiased`}>
        <script dangerouslySetInnerHTML={{ __html: PRE_PAINT_SCRIPT }} />
        <NextIntlClientProvider messages={messages}>
          {children}
        </NextIntlClientProvider>
      </body>
    </html>
  );
}

