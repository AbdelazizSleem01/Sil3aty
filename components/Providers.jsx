'use client';
import { SessionProvider } from 'next-auth/react';
import { CartProvider } from './CartContext';
import { CompareProvider } from './CompareContext';
import { WishlistProvider } from './WishlistContext';
import CompareBar from './CompareBar';
import LanguageSync from './LanguageSync';
import I18nProvider from './I18nProvider';
import { CurrencyProvider } from './CurrencyContext';
import { StoreSettingsProvider } from './StoreSettingsContext';
import { SWRConfig } from 'swr';

const defaultFetcher = async (url) => {
  const res = await fetch(url);
  if (!res.ok) {
    const error = new Error('An error occurred while fetching the data.');
    error.info = await res.json().catch(() => ({}));
    error.status = res.status;
    throw error;
  }
  return res.json();
};

export default function Providers({ children, session, initialLang = "ar", initialSettings }) {
  return (
    <SessionProvider session={session} refetchOnWindowFocus={false}>
      <StoreSettingsProvider initialSettings={initialSettings}>
        <I18nProvider initialLang={initialLang}>
          <CurrencyProvider>
            <SWRConfig value={{
              fetcher: defaultFetcher,
              revalidateOnFocus: false,
              dedupingInterval: 5000,
            }}>
              <CartProvider>
                <WishlistProvider>
                  <CompareProvider>
                    <LanguageSync />
                    {children}
                    <CompareBar />
                  </CompareProvider>
                </WishlistProvider>
              </CartProvider>
            </SWRConfig>
          </CurrencyProvider>
        </I18nProvider>
      </StoreSettingsProvider>
    </SessionProvider>
  );
}
