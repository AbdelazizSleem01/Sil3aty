import "./globals.css";
import { Cairo } from "next/font/google";
import { cookies } from "next/headers";
import { getServerSession } from "next-auth";
import Providers from "../../components/Providers";
import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import ServiceWorker from "../../components/ServiceWorker";
import { authOptions } from "../../lib/authOptions";
import { ToastContainer } from "react-toastify";

export const dynamic = "force-dynamic";

const cairo = Cairo({
  subsets: ["arabic"],
  display: 'swap'
});

export const metadata = {
  title: {
    default: "Sil3aty - منصة تسوق إلكترونية حديثة",
    template: "%s | Sil3aty للتسوق الإلكتروني",
  },
  description:
    "اكتشف أفضل المنتجات بأفضل الأسعار! منصة Sil3aty توفر لك تجربة تسوق إلكترونية آمنة، شحن سريع، وخدمة عملاء مميزة.",
  keywords: [
    "تسوق إلكتروني",
    "منتجات",
    "إلكترونيات",
    "أزياء",
    "أدوات منزلية",
    "منتجات تجميل",
    "دفع آمن",
    "توصيل سريع",
  ].join(", "),
  authors: [{ name: "فريق Sil3aty", url: "https://sil3aty.vercel.app" }],
  creator: "Sil3aty للتسوق الإلكتروني",
  publisher: "Sil3aty Store",
  metadataBase: new URL("https://sil3aty.vercel.app"),
  openGraph: {
    title: "Sil3aty - منصة تسوق إلكترونية حديثة",
    description:
      "تسوّق أحدث الإلكترونيات، الأزياء، الأدوات المنزلية والمزيد عبر منصة Sil3aty بتجربة سريعة وآمنة.",
    url: "https://sil3aty.vercel.app",
    siteName: "Sil3aty للتسوق الإلكتروني",
    images: [
      {
        url: "/images/logo copy.png",
        width: 1200,
        height: 630,
        alt: "Sil3aty منصة تسوق إلكترونية",
      },
    ],
    locale: "ar_SA",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Sil3aty - منصة تسوق إلكترونية حديثة",
    description:
      "تسوّق كل ما تحتاجه عبر Sil3aty بأفضل الأسعار والتوصيل السريع والدفع الآمن.",
    creator: "@Sil3aty_store",
    images: ["/twitter-image.jpg"],
  },
};

export default async function RootLayout({ children }) {
  const cookieStore = await cookies();
  const initialLang = cookieStore.get("i18nextLng")?.value === "ar" ? "ar" : "en";
  let session = null;
  try {
    session = await getServerSession(authOptions);
  } catch (error) {
    console.error("Error getting server session:", error);
    session = null;
  }

  return (
    <html lang={initialLang} dir={initialLang === "ar" ? "rtl" : "ltr"} suppressHydrationWarning>
      <head>
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="manifest" href="/manifest.webmanifest" />
        <meta name="color-scheme" content="light" />
        <meta
          name="google-site-verification"
          content="XmY_2KMylvB5fL9pedfQYmV4Pqj1NmhwVvt07VIVzG4"
        />
        <meta name="msapplication-TileColor" content="#7C3AED" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="//res.cloudinary.com" />
        <link rel="dns-prefetch" href="//fonts.gstatic.com" />
        <link
          rel="preload"
          href="/images/banner3.png"
          as="image"
        />
      </head>
      <body className={cairo.className} data-theme="Sil3aty">
        <Providers session={session} initialLang={initialLang}>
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
