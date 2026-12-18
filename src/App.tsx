import React, { useEffect, useState } from 'react';
import { FloatingWhatsApp } from './components/FloatingWhatsApp';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { AboutPage } from './pages/AboutPage';
import { AdminPage } from './pages/AdminPage';
import { BookingPage } from './pages/BookingPage';
import { ContactPage } from './pages/ContactPage';
import { HomePage } from './pages/HomePage';
import { NotFoundPage } from './pages/NotFoundPage';
import { PolicyPage } from './pages/PolicyPage';
import { ServiceDetailPage } from './pages/ServiceDetailPage';
import { ServicesPage } from './pages/ServicesPage';
import type { PriceTable, ServiceKey } from './types/booking';
import { fetchPrices } from './utils/api';
import { DEFAULT_PRICES, SERVICE_KEYS } from './utils/pricing';
import { useRouter } from './utils/router';

export default function App() {
  const { location } = useRouter();
  const [prices, setPrices] = useState<PriceTable>(DEFAULT_PRICES);
  const isAdminRoute =
    location.pathname === '/admin' || location.pathname.startsWith('/admin/');

  useEffect(() => {
    if (isAdminRoute) return;
    let active = true;
    fetchPrices().then(({ prices: loaded }) => {
      if (active) setPrices(loaded);
    });
    return () => {
      active = false;
    };
  }, [isAdminRoute]);

  if (isAdminRoute) {
    return <AdminPage />;
  }

  const renderPage = () => {
    const path = location.pathname;
    if (path === '/') return <HomePage prices={prices} />;
    if (path === '/about') return <AboutPage />;
    if (path === '/services') return <ServicesPage prices={prices} />;

    if (path.startsWith('/services/')) {
      const key = path.slice('/services/'.length);
      if (SERVICE_KEYS.includes(key as ServiceKey)) {
        return <ServiceDetailPage serviceKey={key as ServiceKey} prices={prices} />;
      }
      return <NotFoundPage />;
    }

    if (path === '/contact') return <ContactPage />;
    if (path === '/book') return <BookingPage serviceParam={location.params.get('service')} />;
    if (path === '/privacy') return <PolicyPage kind="privacy" />;
    if (path === '/terms') return <PolicyPage kind="terms" />;
    if (path === '/refund-policy') return <PolicyPage kind="refund" />;

    return <NotFoundPage />;
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF9F6] text-[#17211E]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-[#143D34] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      <Header currentPath={location.pathname} />

      <main id="main-content" className="flex-1">
        {renderPage()}
      </main>

      <Footer />
      <FloatingWhatsApp />
    </div>
  );
}
