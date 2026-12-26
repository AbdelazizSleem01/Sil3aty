"use client";
import CustomSelect from "./CustomSelect";
import Link from "next/link";
import {
  useSession,
  signOut } from "next-auth/react";
import { useEffect,
  useState } from "react";
import { useRouter,
  usePathname } from "next/navigation";
import { useTranslation } from "react-i18next";
import { useStoreSettings } from "./StoreSettingsContext";
import { useCurrency } from "./CurrencyContext";
import axios from "axios";
import "../i18n";
import Image from "next/image";
import CartIcon from "./CartIcon";
import SignOutButton from "./SignOutButton";
import NotificationBell from "./NotificationBell";
import useSWR from "swr";
import { useCart } from "./CartContext";
import { useWishlist } from "./WishlistContext";

import {
  FiHome,
  FiInfo,
  FiFileText,
  FiPhone,
  FiGrid,
  FiChevronDown,
  FiSearch,
  FiMenu,
  FiX,
  FiUser,
  FiPackage,
  FiBarChart2,
  FiShoppingCart,
  FiAward,
  FiLock,
  FiHeart,
  FiLogOut,
} from "react-icons/fi";

export default function Navbar() {
  const pathname = usePathname();
  const isAdminRoute = pathname?.startsWith("/admin");
  const { t, i18n } = useTranslation();
  const { data: session, status } = useSession();
  const { cartItemsCount } = useCart();
  const { wishlistCount } = useWishlist();

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const isRTL = i18n.language === "ar";
  const { settings } = useStoreSettings();
  const { currency, changeCurrency } = useCurrency();
  const storeName = isRTL ? settings.storeNameAr : settings.storeNameEn;

  const { data: categoriesData, isLoading: categoriesLoading } = useSWR("/api/category");
  const validSession = session?.user?.id ? session : null;
  const { data: profileData } = useSWR(validSession ? "/api/profile" : null);

  const categories = categoriesData || [];
  const user = {
    name: profileData?.name || validSession?.user?.name || "",
    email: profileData?.email || validSession?.user?.email || "",
    profilePicture: profileData?.profilePicture || validSession?.user?.image || "",
  };

  const changeLanguage = (lang) => {
    if (!["en", "ar"].includes(lang) || lang === i18n.language) return;
    localStorage.setItem("i18nextLng", lang);
    document.cookie = `i18nextLng=${lang}; path=/; max-age=31536000; SameSite=Lax`;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    document.documentElement.lang = lang;
    i18n.changeLanguage(lang);
  };

  useEffect(() => {
    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          setIsScrolled(window.scrollY > 20);
          ticking = false;
        });
        ticking = true;
      }
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const openMobileMenu = () => {
    setIsMenuOpen(true);
    document.body.style.overflow = "hidden";
  };

  const closeMobileMenu = () => {
    setIsMenuOpen(false);
    document.body.style.overflow = "unset";
  };

  if (isAdminRoute) return null;

  if (status === "loading") {
    return <NavbarSkeleton isScrolled={isScrolled} />;
  }

  return (
    <>
      <div className="h-14 md:h-16" data-navbar-spacer aria-hidden="true" />
      <nav
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 border-b border-gray-100 ${
          isScrolled
            ? "bg-white/95 backdrop-blur-lg shadow-sm h-14 md:h-15"
            : "bg-white/95 backdrop-blur-md h-14 md:h-16"
        }`}
      >
        <div className="max-w-[1400px] mx-auto px-3 sm:px-4 lg:px-6 h-full">
          <div className="flex items-center justify-between h-full">
            {/* Logo */}
            <Link href="/" className="flex items-center gap-1.5 group shrink-0">
              {settings.logoUrl ? (
                <Image
                  src={settings.logoUrl}
                  width={120}
                  height={40}
                  priority
                  alt={storeName}
                  className="h-7 sm:h-9 w-auto object-contain"
                />
              ) : (
                <span className="text-xl sm:text-2xl font-extrabold text-emerald-600 tracking-tight">
                  {storeName}
                </span>
              )}
              {settings.logoUrl && !isScrolled && (
                <span
                  className="hidden sm:block text-lg font-bold bg-gradient-to-r from-emerald-600 to-green-600 bg-clip-text text-transparent"
                  suppressHydrationWarning={true}
                >
                  {storeName}
                </span>
              )}
            </Link>

            {/* Search - Desktop */}
            <div className="hidden lg:flex flex-1 max-w-[240px] xl:max-w-[300px] mx-3">
              <button
                onClick={() => setIsSearchModalOpen(true)}
                className="w-full flex items-center justify-between px-3 py-2 bg-gray-50 hover:bg-gray-100 border border-gray-200 rounded-xl text-sm text-gray-600 transition-all group"
                suppressHydrationWarning={true}
              >
                <span suppressHydrationWarning={true}>
                  {t("searchForAnything")}
                </span>
                <FiSearch className="text-gray-400 group-hover:text-emerald-600" />
              </button>
            </div>

            <div className="hidden md:flex items-center gap-1 shrink-0">
              <NavLink href="/" icon={<FiHome size={16} />}>
                {t("home")}
              </NavLink>
              <NavLink href="/about-us" icon={<FiInfo size={16} />}>
                {t("about")}
              </NavLink>
              <NavLink href="/blogs" icon={<FiFileText size={16} />}>
                {t("blogs")}
              </NavLink>
              <NavLink href="/contact" icon={<FiPhone size={16} />}>
                {t("contact")}
              </NavLink>

              <div
                className={`dropdown dropdown-hover ${
                  isRTL ? "dropdown-start" : "dropdown-end"
                }`}
              >
                <label
                  tabIndex={0}
                  className="flex items-center gap-1 px-2 py-1.5 text-sm font-medium text-gray-700 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-all cursor-pointer whitespace-nowrap shrink-0"
                >
                  <FiGrid size={16} />
                  <span className="hidden md:inline">{t("categories")}</span>
                  <FiChevronDown
                    size={12}
                    className={`transition-transform ${
                      isRTL ? "rotate-90" : ""
                    }`}
                  />
                </label>
                <ul
                  tabIndex={0}
                  className="dropdown-content menu p-3 shadow-xl bg-white rounded-xl w-60 mt-2 border border-gray-100"
                >
                  <li className="menu-title text-xs font-bold text-gray-600 px-2 mb-1">
                    {t("browseCategories")}
                  </li>
                  {categories.length > 0 ? (
                    categories.map((cat) => (
                      <li key={cat._id}>
                        <Link
                          href={`/product?category=${cat.slug}`}
                          className="flex items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-emerald-50 hover:text-emerald-600 rounded-lg"
                        >
                          <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full"></div>
                          {cat.name}
                        </Link>
                      </li>
                    ))
                  ) : (
                    <li className="px-3 py-2 text-xs text-gray-500 italic">
                      {categoriesLoading ? (isRTL ? "جاري التحميل..." : "Loading...") : t("noCategoriesAvailable")}
                    </li>
                  )}
                </ul>
              </div>

              <div className="h-6 w-px bg-gray-300 mx-1"></div>

              <div className="flex items-center gap-1 ml-1">
                <button
                  onClick={() => changeLanguage("en")}
                  className={`p-1.5 rounded-lg text-xs font-medium transition-all ${
                    i18n.language === "en"
                      ? "bg-emerald-100 text-emerald-700"
                      : "text-gray-600 hover:bg-gray-100"
                  }`}
                >
                  EN
                </button>
                <button
                  onClick={() => changeLanguage("ar")}
                  className={`p-1.5 rounded-lg text-xs font-medium transition-all ${
                    i18n.language === "ar"
                      ? "bg-emerald-100 text-emerald-700"
                      : "text-gray-600 hover:bg-gray-100"
                  }`}
                >
                  العربية
                </button>
              </div>
              <CustomSelect
                value={currency}
                onChange={(val) => changeCurrency(val)}
                searchable={false}
                size="sm"
                className="!w-[74px] shrink-0"
                buttonClassName="h-8 px-2 text-xs font-semibold rounded-lg bg-gray-50 hover:bg-white"
                options={[
                  { value: "EGP", label: isRTL ? "ج.م" : "EGP" },
                  { value: "SAR", label: isRTL ? "ر.س" : "SAR" },
                  { value: "AED", label: isRTL ? "د.إ" : "AED" },
                ]}
              />

              <div className="h-6 w-px bg-gray-300 mx-1"></div>

              <div className="flex items-center gap-1 ml-1">
                {session?.user?.isAdmin && (
                  <NotificationBell session={session} />
                )}

                <Link
                  href="/wishlist"
                  className="relative p-1.5 text-gray-600 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-all"
                  title={t("yourWishlist") || "My Wishlist"}
                >
                  <FiHeart size={20} />
                  {wishlistCount > 0 && (
                    <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] font-bold rounded-full h-4 w-4 flex items-center justify-center">
                      {wishlistCount}
                    </span>
                  )}
                </Link>

                <Link
                  href="/cart"
                  className="relative p-1.5 text-gray-600 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-all"
                >
                  <CartIcon />
                  {cartItemsCount > 0 && (
                    <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full h-4 w-4 flex items-center justify-center">
                      {cartItemsCount > 99 ? "99+" : cartItemsCount}
                    </span>
                  )}
                </Link>

                {validSession ? (
                  <UserAuth user={user} session={validSession} t={t} isRTL={isRTL} />
                ) : (
                  <Link
                    href="/login"
                    className="btn btn-md btn-primary mx-2 text-white"
                  >
                    <FiLock
                      size={16}
                      className="mr-2 group-hover:scale-110 transition-transform"
                    />
                    <span className="hidden lg:inline">{t("login")}</span>
                  </Link>
                )}
              </div>
            </div>

            <div className="flex md:hidden items-center gap-1">
              <button
                type="button"
                onClick={() => setIsSearchModalOpen(true)}
                aria-label={t("searchForAnything")}
                className="p-2 text-gray-600 hover:text-emerald-600 hover:bg-emerald-50 rounded-xl transition-all"
              >
                <FiSearch size={19} />
              </button>
              <Link
                href="/cart"
                aria-label={t("shoppingCart")}
                className="relative p-2 text-gray-600 hover:text-emerald-600 hover:bg-emerald-50 rounded-xl transition-all"
              >
                <FiShoppingCart size={19} />
                {cartItemsCount > 0 && (
                  <span className="absolute top-0.5 right-0.5 bg-emerald-600 text-white text-[10px] font-bold rounded-full min-w-[16px] h-4 px-1 flex items-center justify-center">
                    {cartItemsCount > 99 ? "99+" : cartItemsCount}
                  </span>
                )}
              </Link>
              <button
                type="button"
                onClick={openMobileMenu}
                aria-label={t("menu")}
                className="p-2 text-gray-700 hover:text-emerald-600 hover:bg-emerald-50 rounded-xl transition-all"
              >
                <FiMenu size={21} />
              </button>
            </div>
          </div>
        </div>
      </nav>

      <MobileMenu
        isOpen={isMenuOpen}
        onClose={closeMobileMenu}
        setIsSearchModalOpen={setIsSearchModalOpen}
        user={user}
        session={validSession}
        categories={categories}
          categoriesLoading={categoriesLoading}
        cartItemsCount={cartItemsCount}
        isRTL={isRTL}
        t={t}
        i18n={i18n}
        changeLanguage={changeLanguage}
      />

      {isMenuOpen && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 md:hidden w-full"
          onClick={closeMobileMenu}
        />
      )}

      <SearchModal
        isOpen={isSearchModalOpen}
        onClose={() => setIsSearchModalOpen(false)}
        t={t}
        isRTL={isRTL}
      />
    </>
  );
}

function NavLink({ href, icon, children }) {
  return (
    <Link
      href={href}
      className="flex items-center gap-1 px-2 py-1.5 text-sm font-medium text-gray-700 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-all whitespace-nowrap shrink-0"
    >
      {icon}
      <span className="hidden md:inline">{children}</span>
    </Link>
  );
}

function NavbarSkeleton({ isScrolled }) {
  return (
    <nav
      className={`fixed top-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-md shadow-sm h-${
        isScrolled ? "12" : "14"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 flex items-center justify-between h-full">
        <div className="w-10 h-10 bg-gray-200 rounded-lg animate-pulse"></div>
        <div className="hidden md:flex gap-3">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="w-16 h-6 bg-gray-200 rounded animate-pulse"
            ></div>
          ))}
        </div>
        <div className="w-8 h-8 bg-gray-200 rounded animate-pulse"></div>
      </div>
    </nav>
  );
}

function MobileMenu({
  isOpen,
  onClose,
  setIsSearchModalOpen,
  user,
  session,
  categories,
  categoriesLoading,
  cartItemsCount,
  isRTL,
  t,
  i18n,
  changeLanguage,
}) {
  const { wishlistCount } = useWishlist();
  const { settings } = useStoreSettings();
  const { currency, changeCurrency } = useCurrency();
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const storeName = isRTL ? settings.storeNameAr : settings.storeNameEn;

  return (
    <>
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 bg-black/40 backdrop-blur-[2px] z-40 transition-opacity md:hidden"
        />
      )}
      <div
        dir={isRTL ? "rtl" : "ltr"}
        className={`fixed inset-y-0 ${
          isRTL ? "right-0 rounded-l-3xl" : "left-0 rounded-r-3xl"
        } w-[84vw] max-w-[320px] bg-white shadow-2xl transform transition-transform duration-300 ease-out z-50 md:hidden ${
          isOpen
            ? "translate-x-0"
            : isRTL
            ? "translate-x-full"
            : "-translate-x-full"
        }`}
      >
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3.5 border-b border-gray-100">
            <Link href="/" onClick={onClose} className="flex items-center gap-2 min-w-0">
              {settings.logoUrl ? (
                <Image
                  src={settings.logoUrl}
                  width={36}
                  height={36}
                  alt={storeName}
                  className="h-8 w-auto object-contain"
                />
              ) : null}
              <span className="font-extrabold text-base text-emerald-600 truncate">
                {storeName}
              </span>
            </Link>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close menu"
              className="w-8 h-8 rounded-full bg-gray-100 hover:bg-red-50 text-gray-600 hover:text-red-600 flex items-center justify-center transition-colors"
            >
              <FiX size={18} />
            </button>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-3">
            {/* Compact User Card */}
            {session ? (
              <div className="flex items-center gap-3 p-3 rounded-2xl bg-gray-50 border border-gray-100">
                <div className="relative w-10 h-10 shrink-0">
                  {user.profilePicture ? (
                    <Image
                      src={user.profilePicture}
                      alt="Profile"
                      width={40}
                      height={40}
                      className="w-10 h-10 rounded-full object-cover border border-emerald-200"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-emerald-600 flex items-center justify-center text-white font-bold text-sm">
                      {user.name?.[0] || user.email?.[0] || "U"}
                    </div>
                  )}
                  <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 border-2 border-white rounded-full" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-sm text-gray-900 truncate">{user.name}</p>
                  <p className="text-[11px] text-gray-500 truncate">{user.email}</p>
                </div>
                {session.user.isAdmin && (
                  <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold shrink-0">
                    {t("admin")}
                  </span>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  href="/login"
                  onClick={onClose}
                  className="btn btn-sm h-9 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white border-0 font-semibold"
                >
                  {t("login")}
                </Link>
                <Link
                  href="/register"
                  onClick={onClose}
                  className="btn btn-sm h-9 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-800 border-0 font-semibold"
                >
                  {isRTL ? "إنشاء حساب" : "Register"}
                </Link>
              </div>
            )}

            {/* Quick Language & Currency Pill */}
            <div className="flex items-center justify-between gap-2 p-2 rounded-xl bg-gray-50 border border-gray-100">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => changeLanguage("ar")}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                    i18n.language === "ar"
                      ? "bg-emerald-600 text-white shadow-xs"
                      : "text-gray-600 hover:bg-white"
                  }`}
                >
                  العربية
                </button>
                <button
                  type="button"
                  onClick={() => changeLanguage("en")}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                    i18n.language === "en"
                      ? "bg-emerald-600 text-white shadow-xs"
                      : "text-gray-600 hover:bg-white"
                  }`}
                >
                  EN
                </button>
              </div>
              <CustomSelect
                value={currency}
                onChange={(val) => changeCurrency(val)}
                searchable={false}
                size="sm"
                className="!w-[74px] shrink-0"
                buttonClassName="h-8 px-2 text-xs font-semibold rounded-lg bg-white"
                options={[
                  { value: "EGP", label: isRTL ? "ج.م" : "EGP" },
                  { value: "SAR", label: isRTL ? "ر.س" : "SAR" },
                  { value: "AED", label: isRTL ? "د.إ" : "AED" },
                ]}
              />
            </div>

            {/* Main Links */}
            <div className="space-y-0.5">
              <MobileNavLink href="/" icon={<FiHome size={17} />} onClick={onClose}>
                {t("home")}
              </MobileNavLink>
              <MobileNavLink href="/product" icon={<FiPackage size={17} />} onClick={onClose}>
                {t("products")}
              </MobileNavLink>

              {/* Collapsible Categories Accordion */}
              <div>
                <button
                  type="button"
                  onClick={() => setCategoriesOpen((prev) => !prev)}
                  className="w-full flex items-center justify-between px-3 py-2.5 text-gray-700 hover:bg-emerald-50 hover:text-emerald-600 rounded-xl transition-all"
                >
                  <span className="flex items-center gap-2.5 font-medium text-sm">
                    <FiGrid size={17} />
                    <span>{t("categories")}</span>
                    {categories.length > 0 && (
                      <span className="text-[11px] px-1.5 py-0.5 rounded-full bg-gray-100 text-gray-500 font-semibold">
                        {categories.length}
                      </span>
                    )}
                  </span>
                  <FiChevronDown
                    size={16}
                    className={`text-gray-400 transition-transform duration-200 ${
                      categoriesOpen ? "rotate-180 text-emerald-600" : ""
                    }`}
                  />
                </button>

                {categoriesOpen && (
                  <div className="mt-1 ms-4 ps-3 border-s border-gray-200 space-y-0.5">
                    {categories.length > 0 ? (
                      categories.map((cat) => (
                        <Link
                          key={cat._id}
                          href={`/category?cat=${cat.slug}`}
                          onClick={onClose}
                          className="flex items-center gap-2 px-2.5 py-2 text-sm text-gray-600 hover:text-emerald-600 hover:bg-emerald-50/70 rounded-lg transition-colors"
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                          <span className="truncate">{(isRTL && cat.nameAr) || cat.name}</span>
                        </Link>
                      ))
                    ) : (
                      <p className="px-2.5 py-2 text-xs text-gray-400">
                        {categoriesLoading ? (isRTL ? "جاري التحميل..." : "Loading...") : t("noCategoriesAvailable")}
                      </p>
                    )}
                  </div>
                )}
              </div>

              <MobileNavLink href="/blogs" icon={<FiFileText size={17} />} onClick={onClose}>
                {t("blogs")}
              </MobileNavLink>
              <MobileNavLink href="/about-us" icon={<FiInfo size={17} />} onClick={onClose}>
                {t("about")}
              </MobileNavLink>
              <MobileNavLink href="/contact" icon={<FiPhone size={17} />} onClick={onClose}>
                {t("contact")}
              </MobileNavLink>
            </div>

            {/* Account & Shortcuts */}
            <div className="pt-2 border-t border-gray-100 space-y-0.5">
              <Link
                href="/wishlist"
                onClick={onClose}
                className="flex items-center justify-between px-3 py-2.5 text-sm font-medium text-gray-700 hover:bg-emerald-50 hover:text-emerald-600 rounded-xl transition-colors"
              >
                <span className="flex items-center gap-2.5">
                  <FiHeart size={17} />
                  <span>{t("yourWishlist") || (isRTL ? "المفضلة" : "Wishlist")}</span>
                </span>
                {wishlistCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-red-500 text-white text-[10px] font-bold">
                    {wishlistCount}
                  </span>
                )}
              </Link>

              {session && (
                <>
                  <MobileNavLink href="/profile" icon={<FiUser size={17} />} onClick={onClose}>
                    {t("myProfile")}
                  </MobileNavLink>
                  <MobileNavLink href="/orders" icon={<FiPackage size={17} />} onClick={onClose}>
                    {t("myOrders")}
                  </MobileNavLink>
                  {session.user.isAdmin && (
                    <MobileNavLink href="/admin/dashboard" icon={<FiBarChart2 size={17} />} onClick={onClose}>
                      {t("adminDashboard")}
                    </MobileNavLink>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Footer Sign Out */}
          {session && (
            <div className="p-3 border-t border-gray-100">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  signOut({ callbackUrl: "/" });
                }}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 font-semibold text-sm transition-colors"
              >
                <FiLogOut size={16} />
                <span>{t("signOut") || (isRTL ? "تسجيل الخروج" : "Sign Out")}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

function MobileNavLink({ href, icon, children, onClick }) {
  return (
    <Link
      href={href}
      className="flex items-center gap-2 px-3 py-2 text-gray-700 hover:bg-emerald-50 hover:text-emerald-600 rounded-lg transition-all"
      onClick={onClick}
    >
      {icon}
      <span className="font-medium">{children}</span>
    </Link>
  );
}

function UserAuth({ user, session, isRTL, t }) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="relative shrink-0">
      {/* Trigger Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-1.5 focus:outline-none group p-1 rounded-full hover:bg-emerald-50/60 transition-all duration-300"
      >
        <div className="relative w-9 h-9 shrink-0">
          {user.profilePicture ? (
            <Image
              src={user.profilePicture}
              width={38}
              height={38}
              alt="Profile"
              className="w-9 h-9 rounded-full object-cover border-2 border-emerald-500/80 group-hover:border-emerald-600 transition-all shadow-sm"
            />
          ) : (
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-emerald-500 to-green-600 flex items-center justify-center text-white font-extrabold text-sm border-2 border-emerald-500/80 group-hover:border-emerald-600 transition-all shadow-sm">
              {user.name?.[0] || user.email?.[0] || "U"}
            </div>
          )}
          <span className="absolute bottom-0 right-0 block h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-white animate-pulse"></span>
        </div>
        <FiChevronDown className={`w-4 h-4 text-gray-500 group-hover:text-gray-800 transition-transform duration-300 ${isOpen ? "rotate-180" : ""}`} />
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <>
          {/* Backdrop to close dropdown on outer click */}
          <div className="fixed inset-0 z-30" onClick={() => setIsOpen(false)}></div>
          
          <div className={`absolute ${isRTL ? "left-0" : "right-0"} mt-2 w-72 origin-top-right rounded-2xl bg-white/98 backdrop-blur-md border border-gray-100 shadow-2xl ring-1 ring-black/5 focus:outline-none z-40 transform transition-all duration-300 animate-scale-in p-2`}>
            {/* Header info */}
            <div className="p-3 mb-2 bg-gradient-to-br from-emerald-50/50 to-green-50/50 border border-emerald-100/30 rounded-xl flex items-center gap-3">
              <div className="relative flex-shrink-0">
                {user.profilePicture ? (
                  <Image src={user.profilePicture} alt="Profile" width={44} height={44} className="w-11 h-11 rounded-full object-cover border border-emerald-200" />
                ) : (
                  <div className="w-11 h-11 rounded-full bg-gradient-to-br from-emerald-500 to-green-600 flex items-center justify-center text-white font-bold text-sm">
                    {user.name?.[0] || user.email?.[0] || "U"}
                  </div>
                )}
                <span className="absolute bottom-0 right-0 block h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-white"></span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-extrabold text-gray-900 truncate">
                  {user.name || "User"}
                </p>
                <p className="text-xs text-gray-500 truncate">{user.email}</p>
                {session.user.isAdmin && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 mt-1.5 rounded-full text-[10px] font-bold bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-sm">
                    <FiAward size={10} className="animate-bounce" />
                    {t("administrator") || "Admin"}
                  </span>
                )}
              </div>
            </div>

            {/* Menu Links */}
            <div className="space-y-0.5">
              <Link
                href="/profile"
                onClick={() => setIsOpen(false)}
                className="flex items-center gap-3 px-3 py-2.5 text-sm text-gray-700 hover:text-emerald-700 hover:bg-emerald-50/60 rounded-xl transition-all font-medium group"
              >
                <div className="p-1.5 bg-gray-50 group-hover:bg-emerald-100/50 rounded-lg text-gray-500 group-hover:text-emerald-600 transition-colors">
                  <FiUser className="w-4 h-4" />
                </div>
                {t("myProfile")}
              </Link>
              
              <Link
                href="/orders"
                onClick={() => setIsOpen(false)}
                className="flex items-center gap-3 px-3 py-2.5 text-sm text-gray-700 hover:text-emerald-700 hover:bg-emerald-50/60 rounded-xl transition-all font-medium group"
              >
                <div className="p-1.5 bg-gray-50 group-hover:bg-emerald-100/50 rounded-lg text-gray-500 group-hover:text-emerald-600 transition-colors">
                  <FiPackage className="w-4 h-4" />
                </div>
                {t("myOrders")}
              </Link>

              {session.user.isAdmin && (
                <Link
                  href="/admin/dashboard"
                  onClick={() => setIsOpen(false)}
                  className="flex items-center gap-3 px-3 py-2.5 text-sm text-gray-700 hover:text-emerald-700 hover:bg-emerald-50/60 rounded-xl transition-all font-medium group"
                >
                  <div className="p-1.5 bg-gray-50 group-hover:bg-emerald-100/50 rounded-lg text-gray-500 group-hover:text-emerald-600 transition-colors">
                    <FiBarChart2 className="w-4 h-4" />
                  </div>
                  {t("adminDashboard")}
                </Link>
              )}
            </div>

            {/* Sign Out Button */}
            <div className="border-t border-gray-100 mt-2 pt-2">
              <button
                onClick={() => {
                  setIsOpen(false);
                  signOut({ callbackUrl: "/login" });
                }}
                className="w-full flex items-center justify-center gap-2 py-2.5 hover:bg-red-50 text-red-600 rounded-xl transition-all font-semibold text-sm group"
              >
                <span>{t("signOut")}</span>
                <FiLock className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function SearchModal({ isOpen, onClose, t, isRTL }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);

  const searchProducts = async (q) => {
    if (!q.trim()) {
      setResults([]);
      return;
    }
    setLoading(true);
    try {
      const { data } = await axios.get(
        `/api/search?query=${encodeURIComponent(q)}`
      );
      setResults(data.results || []);
    } catch (error) {
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const id = setTimeout(() => searchProducts(query), 300);
    return () => clearTimeout(id);
  }, [query]);

  const goToProduct = (id) => {
    router.push(`/product/${id}`);
    onClose();
  };

  const goToSearch = () => {
    if (query.trim()) router.push(`/search?query=${encodeURIComponent(query)}`);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-md z-50 flex items-start justify-center pt-16 md:pt-28 animate-fadeIn"
      onClick={onClose}
      dir={isRTL ? "rtl" : "ltr"}
    >
      <div
        className="bg-white border border-gray-100 rounded-2xl sm:rounded-3xl shadow-2xl w-[92vw] max-w-lg sm:max-w-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 border-b border-gray-100">
          <h2 className="text-base sm:text-lg font-bold text-gray-900 flex items-center gap-2">
            <FiSearch className="text-emerald-600 shrink-0" size={18} />
            <span>{isRTL ? "البحث في المنتجات" : "Search Products"}</span>
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100/80 rounded-full text-gray-400 hover:text-gray-600 transition-colors"
          >
            <FiX size={20} />
          </button>
        </div>

        <div className="p-4 sm:p-5">
          <div className="relative">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && goToSearch()}
              placeholder={isRTL ? "ابحث عن منتج أو فئة..." : "Search products or categories..."}
              className={`w-full h-12 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 placeholder-gray-400 focus:outline-none focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/10 transition-all duration-300 text-base ${
                isRTL ? "pr-12 pl-4 text-right" : "pl-12 pr-4 text-left"
              }`}
              autoFocus
            />
            <FiSearch
              className={`absolute top-1/2 -translate-y-1/2 text-gray-400 ${
                isRTL ? "right-4" : "left-4"
              }`}
              size={20}
            />
          </div>
        </div>

        <div className="max-h-96 overflow-y-auto px-6 pb-6 custom-scrollbar">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-12 gap-3">
              <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-emerald-600"></div>
              <span className="text-sm text-gray-400">{t("common.loading")}</span>
            </div>
          ) : query && results.length > 0 ? (
            <div className="space-y-2">
              {results.slice(0, 6).map((p) => (
                <div
                  key={p._id}
                  onClick={() => goToProduct(p._id)}
                  className={`flex items-center gap-4 p-3 rounded-2xl border border-transparent hover:border-emerald-100 hover:bg-emerald-50/30 cursor-pointer transition-all duration-300 hover:scale-[1.01] hover:shadow-sm ${
                    isRTL ? "text-right" : "text-left"
                  }`}
                >
                  <div className="w-12 h-12 bg-gray-50 rounded-xl overflow-hidden flex-shrink-0 border border-gray-100 shadow-inner">
                    <Image src={p.images?.[0] || "/placeholder.png"} alt={p.name || "Product"} width={48} height={48} className="w-full h-full object-cover transform hover:scale-110 transition-transform duration-500" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-gray-900 truncate hover:text-emerald-600 transition-colors">
                      {p.name}
                    </h3>
                    <span className="inline-block mt-0.5 px-2 py-0.5 text-[10px] font-bold tracking-wider text-emerald-700 bg-emerald-50 rounded-md">
                      {p.category?.name}
                    </span>
                  </div>
                  <div className={`flex flex-col ${isRTL ? "items-start" : "items-end"}`}>
                    <p className="font-extrabold text-gray-900 text-lg">
                      ${p.discountPrice || p.price}
                    </p>
                    {p.discountPrice && (
                      <p className="text-xs text-gray-400 line-through">
                        ${p.price}
                      </p>
                    )}
                  </div>
                </div>
              ))}
              {results.length > 6 && (
                <div className="pt-4 text-center border-t border-gray-50">
                  <button
                    onClick={goToSearch}
                    className="btn btn-ghost hover:bg-emerald-50/50 text-emerald-600 hover:text-emerald-700 text-sm font-semibold gap-2"
                  >
                    {t("viewAll")} {results.length} {t("results")}
                  </button>
                </div>
              )}
            </div>
          ) : query ? (
            <div className="flex flex-col items-center justify-center py-12 text-gray-400 gap-2">
              <FiSearch size={40} className="opacity-30 animate-pulse" />
              <span className="text-sm font-medium">{t("noResults")}</span>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-gray-400 gap-2">
              <FiSearch size={40} className="opacity-30" />
              <span className="text-sm font-medium">{t("startTyping")}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
