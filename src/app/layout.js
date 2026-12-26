import "./globals.css";
import { Cairo } from "next/font/google";
import { cookies } from "next/headers";
import { getServerSession } from "next-auth";
import Providers from "../../components/Providers";
import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import ServiceWorker from "../../components/ServiceWorker";
import { authOptions } from "../../lib/authOptions";
import { getStoreSettings } from "../../lib/storeSettings";
import { getBrandCssVarMap } from "../../lib/storeSettingsShared";
import { ToastContainer } from "@/lib/toast";

export const dynamic = "force-dynamic";

const cairo = Cairo({
  subsets: ["arabic"],
  display: "swap",
});

export async function generateMetadata() {
  const settings = await getStoreSettings();
  const cookieStore = await cookies();
  const cookieLang = cookieStore.get("i18nextLng")?.value;
  const lang = cookieLang === "en" || cookieLang === "ar" ? cookieLang : settings.defaultLanguage || "ar";
  const storeName = lang === "ar" ? settings.storeNameAr : settings.storeNameEn;

  return {
    title: {
      default: lang === "ar" ? `${storeName} - متجر إلكتروني` : `${storeName} - Online Store`,
      template: `%s | ${storeName}`,
    },
    description:
      lang === "ar"
        ? `تسوق أحدث المنتجات بأفضل الأسعار من ${storeName} مع الدفع عند الاستلام والتوصيل السريع.`
        : `Shop the latest products at great prices from ${storeName} with fast delivery and cash on delivery.`,
    metadataBase: new URL("https://sil3aty.vercel.app"),
    openGraph: {
      title: storeName,
      siteName: storeName,
      images: settings.logoUrl ? [{ url: settings.logoUrl, alt: storeName }] : [],
      locale: lang === "ar" ? "ar_EG" : "en_US",
      type: "website",
    },
  };
}

export default async function RootLayout({ children }) {
  const [cookieStore, settings] = await Promise.all([cookies(), getStoreSettings()]);
  const cookieLang = cookieStore.get("i18nextLng")?.value;
  const initialLang =
    cookieLang === "en" || cookieLang === "ar"
      ? cookieLang
      : settings.defaultLanguage || "ar";

  let session = null;
  try {
    session = await getServerSession(authOptions);
    if (!session?.user?.id) session = null;
  } catch (error) {
    console.error("Error getting server session:", error);
    session = null;
  }

  const brandVars = getBrandCssVarMap(settings.primaryColor);

  return (
    <html lang={initialLang} dir={initialLang === "ar" ? "rtl" : "ltr"} style={brandVars} suppressHydrationWarning>
      <head>
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="manifest" href="/manifest.webmanifest" />
        <meta name="color-scheme" content="light" />
        <meta name="theme-color" content={settings.primaryColor} />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="//res.cloudinary.com" />
        <link rel="dns-prefetch" href="//fonts.gstatic.com" />
      </head>
      <body className={cairo.className} data-theme="Sil3aty" style={brandVars} suppressHydrationWarning>
        <Providers session={session} initialLang={initialLang} initialSettings={settings}>
          <div className="min-h-screen flex flex-col">
            <Navbar />
            <main className="flex-grow">{children}</main>
            <Footer />
          </div>
          <ToastContainer />
          <ServiceWorker />
        </Providers>
      </body>
    </html>
  );
}
