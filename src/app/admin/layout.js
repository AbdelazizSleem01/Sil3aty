"use client";
import Image from "next/image";
import { useSession } from "next-auth/react";
import { useRouter, usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import useSWR from "swr";
import Link from "next/link";
import {
  LayoutDashboard,
  Users,
  UserCog,
  Package,
  Tags,
  ListChecks,
  Factory,
  Mail,
  Star,
  MessageSquare,
  Bell,
  Ticket,
  BarChart3,
  Info,
  Menu,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Globe,
  Home,
  Settings
} from "lucide-react";
import { signOut } from "next-auth/react";
import { useStoreSettings } from "../../../components/StoreSettingsContext";
import PageLoader from "../../../components/PageLoader";

export default function AdminLayout({ children }) {
  const { data: session, status } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const { t, i18n } = useTranslation();
  const isRTL = i18n.language === "ar";
  const { settings } = useStoreSettings();
  const storeName = isRTL ? settings.storeNameAr : settings.storeNameEn;

  const { data: profileData } = useSWR(session?.user ? "/api/profile" : null);
  const user = {
    name: profileData?.name || session?.user?.name || "",
    email: profileData?.email || session?.user?.email || "",
    profilePicture: profileData?.profilePicture || session?.user?.image || "",
  };

  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  useEffect(() => {
    if (status === "loading") return;

    if (status === "unauthenticated" || !session) {
      router.push("/login");
      return;
    }
    if (!session.user.isAdmin) {
      router.push("/unauthorized");
      return;
    }
  }, [session, status, router]);

  if (status === "loading" || !session || !session.user.isAdmin) {
    return (
      <div className="min-h-screen bg-[#fafaf9] flex items-center justify-center">
        <PageLoader variant="page" label={t("common.loading") || (isRTL ? "جاري التحميل..." : "Loading...")} />
      </div>
    );
  }

  const menuItems = [
    {
      group: t("sidebar.navigation"),
      items: [
        { title: t("sidebar.dashboard"), href: "/admin/dashboard", icon: LayoutDashboard },
        { title: t("sidebar.statistics"), href: "/admin/statistics", icon: BarChart3 },
      ]
    },
    {
      group: t("sidebar.storeManagement"),
      items: [
        { title: t("sidebar.products"), href: "/admin/products", icon: Package },
        { title: t("sidebar.categories"), href: "/admin/categories", icon: Tags },
        { title: t("sidebar.brands"), href: "/admin/brands", icon: Factory },
        { title: isRTL ? "إعدادات المتجر" : "Store Settings", href: "/admin/settings", icon: Settings },
      ]
    },
    {
      group: t("sidebar.sales"),
      items: [
        { title: t("sidebar.orders"), href: "/admin/orders", icon: ListChecks },
        { title: t("sidebar.coupons"), href: "/admin/coupons", icon: Ticket },
      ]
    },
    {
      group: t("sidebar.customersTeam"),
      items: [
        { title: t("sidebar.users"), href: "/admin/users", icon: Users },
        { title: t("sidebar.team"), href: "/admin/ourTeams", icon: UserCog },
      ]
    },
    {
      group: t("sidebar.communications"),
      items: [
        { title: t("sidebar.subscribers"), href: "/admin/subscribers", icon: Mail },
        { title: t("sidebar.reviews"), href: "/admin/reviews", icon: Star },
        { title: t("sidebar.contacts"), href: "/admin/contacts", icon: MessageSquare },
        { title: t("sidebar.feedback"), href: "/admin/feedback", icon: MessageSquare },
        { title: t("sidebar.notifications"), href: "/admin/notifications", icon: Bell },
      ]
    },
    {
      group: t("sidebar.pages"),
      items: [
        { title: t("sidebar.aboutUs"), href: "/admin/about-us", icon: Info },
      ]
    }
  ];

  // Helper to find the current active section metadata (group, title, icon)
  const getActiveMeta = () => {
    for (const group of menuItems) {
      for (const item of group.items) {
        if (pathname === item.href || pathname?.startsWith(item.href + "/")) {
          return { group: group.group, title: item.title, Icon: item.icon };
        }
      }
    }
    if (pathname?.startsWith("/admin/create-category")) {
      return { group: t("sidebar.storeManagement"), title: t("sidebar.categories"), Icon: Tags };
    }
    if (pathname?.startsWith("/admin/create-brands")) {
      return { group: t("sidebar.storeManagement"), title: t("sidebar.brands"), Icon: Factory };
    }
    if (pathname?.startsWith("/admin/create-employee")) {
      return { group: t("sidebar.customersTeam"), title: t("sidebar.team"), Icon: UserCog };
    }
    if (pathname?.startsWith("/admin/user-orders")) {
      return { group: t("sidebar.sales"), title: t("sidebar.orders"), Icon: ListChecks };
    }
    return {
      group: t("sidebar.navigation"),
      title: t("adminDashboard") || "Dashboard",
      Icon: LayoutDashboard,
    };
  };

  const toggleLanguage = () => {
    const nextLang = isRTL ? "en" : "ar";
    try {
      localStorage.setItem("i18nextLng", nextLang);
    } catch {}
    document.cookie = `i18nextLng=${nextLang}; path=/; max-age=31536000; SameSite=Lax`;
    document.documentElement.lang = nextLang;
    document.documentElement.dir = nextLang === "ar" ? "rtl" : "ltr";
    i18n.changeLanguage(nextLang);
  };

  const activeMeta = getActiveMeta();
  const ActiveIcon = activeMeta.Icon;

  const renderSidebarContent = (collapsedState) => (
    <div className="flex flex-col h-full bg-base-100 overflow-x-hidden">
      {/* Brand Header */}
      <div className="h-16 flex items-center justify-center px-4 border-b border-base-300">
        {!collapsedState ? (
          <Link href="/admin/dashboard" className="flex items-center gap-2.5 font-bold text-lg text-primary w-full">
            {settings.logoUrl && (
              <Image src={settings.logoUrl} width={36} height={36} className="w-9 h-9 object-contain" alt={storeName} />
            )}
            <span className="truncate">{storeName}</span>
            <span className="badge badge-xs badge-secondary font-mono">ADMIN</span>
          </Link>
        ) : (
          <Link href="/admin/dashboard" className="flex items-center justify-center w-full">
            {settings.logoUrl ? (
              <Image src={settings.logoUrl} width={40} height={40} className="w-10 h-10 object-contain" alt={storeName} />
            ) : (
              <span className="font-extrabold text-primary text-base">{storeName.slice(0, 2)}</span>
            )}
          </Link>
        )}
      </div>

      {/* Nav Items */}
      <div className="relative flex-1 min-h-0 flex flex-col">
      <nav className="flex-1 overflow-y-auto overflow-x-hidden py-4 pb-8 space-y-4 admin-sidebar-scroll">
        {menuItems.map((group, groupIdx) => (
          <div key={groupIdx} className="space-y-1">
            {!collapsedState && (
              <div className="px-4 text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
                {group.group}
              </div>
            )}
            {group.items.map((item, itemIdx) => {
              const Icon = item.icon;
              const isActive = pathname === item.href || pathname?.startsWith(item.href + "/");
              return (
                <Link
                  key={itemIdx}
                  href={item.href}
                  className={`flex items-center gap-3 px-4 py-2.5 mx-2 rounded-xl transition-all ${
                    isActive
                      ? "bg-primary text-white font-medium shadow-md shadow-primary/20"
                      : "text-gray-600 hover:bg-base-200 hover:text-gray-900"
                  } ${collapsedState ? "justify-center tooltip " + (isRTL ? "tooltip-left" : "tooltip-right") : ""}`}
                  data-tip={collapsedState ? item.title : undefined}
                >
                  <Icon className="w-5 h-5 flex-shrink-0" />
                  {!collapsedState && <span className="text-sm truncate">{item.title}</span>}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-base-100 via-base-100/80 to-transparent" />
      </div>

      {/* Admin Profile Footer */}
      <div className="p-4 border-t border-base-300 bg-base-50 flex items-center gap-3">
        <div className="flex-shrink-0">
          {user.profilePicture ? (
            <img
              src={user.profilePicture}
              alt="Profile"
              className="w-10 h-10 rounded-xl object-cover border border-base-300"
            />
          ) : (
            <div className="bg-primary/20 text-primary rounded-xl w-10 h-10 flex items-center justify-center font-bold">
              {user.name?.[0]?.toUpperCase() || "A"}
            </div>
          )}
        </div>
        {!collapsedState && (
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold truncate text-gray-800">{user.name}</p>
            <p className="text-xs text-gray-500 truncate">{user.email}</p>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div dir={isRTL ? "rtl" : "ltr"} className="flex h-screen overflow-hidden bg-gray-50">
      {/* Desktop Sidebar */}
      <aside className={`hidden lg:flex flex-col border-r border-l border-base-300 h-screen sticky top-0 transition-all duration-300 z-30 ${isCollapsed ? "w-20" : "w-64"}`}>
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          className={`flex items-center justify-center w-7 h-7 rounded-full bg-white border border-base-300 shadow-md text-gray-500 hover:text-primary hover:border-primary transition-all absolute top-4 z-40 cursor-pointer ${
            isRTL ? "-left-3.5" : "-right-3.5"
          }`}
        >
          {isCollapsed
            ? (isRTL ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />)
            : (isRTL ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />)}
        </button>
        {renderSidebarContent(isCollapsed)}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {isMobileOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden" 
          onClick={() => setIsMobileOpen(false)}
        >
          <aside 
            className={`fixed top-0 bottom-0 ${isRTL ? "right-0" : "left-0"} w-64 bg-base-100 z-50 flex flex-col shadow-2xl animate-fade-in`}
            onClick={(e) => e.stopPropagation()}
          >
            {renderSidebarContent(false)}
          </aside>
        </div>
      )}

      {/* Main Content Workspace */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        {/* Unified Admin Header (Desktop + Mobile) */}
        <header className="h-16 bg-white/90 backdrop-blur-md border-b border-gray-200/80 flex items-center justify-between px-4 sm:px-6 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setIsMobileOpen(true)}
              aria-label="Open menu"
              className="lg:hidden btn btn-ghost btn-circle btn-sm text-gray-600 hover:bg-emerald-50 hover:text-emerald-600"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
              <ActiveIcon className="w-4.5 h-4.5" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-gray-400 truncate leading-tight">
                {activeMeta.group}
              </p>
              <h1 className="text-base sm:text-lg font-bold text-gray-800 truncate leading-snug">
                {activeMeta.title}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={toggleLanguage}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border border-gray-200 bg-gray-50/80 hover:bg-emerald-50 hover:border-emerald-200 text-xs font-semibold text-gray-700 hover:text-emerald-700 transition-colors cursor-pointer"
              title={isRTL ? "Switch to English" : "التبديل للعربية"}
            >
              <Globe className="w-3.5 h-3.5 text-emerald-600" />
              <span>{isRTL ? "EN" : "العربية"}</span>
            </button>

            <Link
              href="/admin/notifications"
              className="inline-flex items-center justify-center w-9 h-9 rounded-xl border border-gray-200 bg-gray-50/80 hover:bg-emerald-50 hover:border-emerald-200 text-gray-600 hover:text-emerald-700 transition-colors"
              title={t("sidebar.notifications")}
            >
              <Bell className="w-4 h-4" />
            </Link>

            <Link
              href="/"
              className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm transition-colors"
            >
              <Home className="w-3.5 h-3.5" />
              <span>{isRTL ? "المتجر" : "Store"}</span>
            </Link>
          </div>
        </header>

        {/* Workspace views content */}
        <main className="flex-1 overflow-y-auto overflow-x-hidden">
          {children}
        </main>
      </div>
    </div>
  );
}
