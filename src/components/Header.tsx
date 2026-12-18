import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, Menu, Phone, X } from 'lucide-react';
import { LotusLogo } from './LotusLogo';
import { SERVICES_CONTENT, SITE_INFO } from '../content/siteContent';
import { SERVICE_KEYS } from '../utils/pricing';
import { navigate } from '../utils/router';

interface HeaderProps {
  currentPath: string;
}

export const Header: React.FC<HeaderProps> = ({ currentPath }) => {
  const [servicesOpen, setServicesOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setServicesOpen(false);
    setMobileMenuOpen(false);
  }, [currentPath]);

  useEffect(() => {
    const onOutsideClick = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setServicesOpen(false);
      }
    };
    const onEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setServicesOpen(false);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutsideClick);
    document.addEventListener('keydown', onEscape);
    return () => {
      document.removeEventListener('mousedown', onOutsideClick);
      document.removeEventListener('keydown', onEscape);
    };
  }, []);

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    e.preventDefault();
    navigate(path);
    setServicesOpen(false);
    setMobileMenuOpen(false);
  };

  const isServiceRoute = currentPath.startsWith('/services');

  return (
    <>
      {/* Top utility bar (scrolls cleanly with page so mobile sticky height stays compact) */}
      <div className="border-b border-[#DCE3DF] bg-[#F1F4F2] text-xs text-[#35443F]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 py-2 sm:px-6">
          <p className="truncate">{SITE_INFO.areasLabel}</p>
          <a
            href={`tel:${SITE_INFO.phoneDisplay.replace(/\s+/g, '')}`}
            className="inline-flex items-center gap-1.5 font-medium text-[#143D34] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#143D34] whitespace-nowrap shrink-0 tabular-nums"
          >
            <Phone className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{SITE_INFO.phoneDisplay}</span>
          </a>
        </div>
      </div>

      {/* Sticky 3-zone header */}
      <header className="sticky top-0 z-40 border-b border-[#DCE3DF] bg-[#FAF9F6]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6 md:gap-8">
          {/* Zone 1: Brand mark & single-line wordmark */}
          <a
            href="/"
            onClick={(e) => handleLinkClick(e, '/')}
            className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#143D34] rounded-md"
          >
            <LotusLogo className="h-7 w-7" />
            <span className="font-display text-lg font-semibold tracking-tight text-[#17211E]">
              {SITE_INFO.brandName}
            </span>
          </a>

          {/* Zone 2: Concise single-line navigation links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#35443F]"
          >
            <a
              href="/"
              onClick={(e) => handleLinkClick(e, '/')}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#143D34] ${
                currentPath === '/' ? 'text-[#143D34] underline decoration-[#143D34]/50 underline-offset-4' : ''
              }`}
            >
              Home
            </a>

            <a
              href="/about"
              onClick={(e) => handleLinkClick(e, '/about')}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#143D34] ${
                currentPath === '/about' ? 'text-[#143D34] underline decoration-[#143D34]/50 underline-offset-4' : ''
              }`}
            >
              About us
            </a>

            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                aria-expanded={servicesOpen}
                aria-haspopup="menu"
                onClick={() => setServicesOpen((prev) => !prev)}
                className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors hover:text-[#143D34] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#143D34] rounded ${
                  isServiceRoute ? 'text-[#143D34] underline decoration-[#143D34]/50 underline-offset-4' : ''
                }`}
              >
                <span>Services</span>
                <ChevronDown
                  className={`h-4 w-4 transition-transform duration-150 ${servicesOpen ? 'rotate-180' : ''}`}
                  aria-hidden="true"
                />
              </button>

              {servicesOpen && (
                <div
                  role="menu"
                  aria-label="Services menu"
                  className="absolute left-0 top-full mt-2 w-72 rounded-xl border border-[#DCE3DF] bg-white p-2 shadow-lg"
                >
                  <a
                    role="menuitem"
                    href="/services"
                    onClick={(e) => handleLinkClick(e, '/services')}
                    className="block rounded-lg px-3 py-2 text-sm font-semibold text-[#143D34] hover:bg-[#F1F4F2]"
                  >
                    All services overview
                  </a>
                  <div className="my-1 border-t border-[#E8EEEA]" />
                  {SERVICE_KEYS.map((key) => {
                    const item = SERVICES_CONTENT[key];
                    return (
                      <a
                        key={key}
                        role="menuitem"
                        href={`/services/${key}`}
                        onClick={(e) => handleLinkClick(e, `/services/${key}`)}
                        className={`block rounded-lg px-3 py-2 text-sm transition-colors hover:bg-[#F1F4F2] ${
                          currentPath === `/services/${key}`
                            ? 'bg-[#EDF4F0] font-medium text-[#143D34]'
                            : 'text-[#17211E]'
                        }`}
                      >
                        {item.title}
                      </a>
                    );
                  })}
                </div>
              )}
            </div>

            <a
              href="/contact"
              onClick={(e) => handleLinkClick(e, '/contact')}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#143D34] ${
                currentPath === '/contact' ? 'text-[#143D34] underline decoration-[#143D34]/50 underline-offset-4' : ''
              }`}
            >
              Contact us
            </a>
          </nav>

          {/* Zone 3: Single primary CTA + mobile menu trigger */}
          <div className="flex items-center gap-2.5 shrink-0">
            <a
              href="/book"
              onClick={(e) => handleLinkClick(e, '/book')}
              className="inline-flex min-h-[40px] items-center justify-center rounded-lg bg-[#143D34] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#0F2F28] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#143D34] whitespace-nowrap shrink-0"
            >
              Book a service
            </a>

            <button
              type="button"
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-drawer"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#DCE3DF] bg-white text-[#17211E] hover:bg-[#F1F4F2] md:hidden"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
            </button>
          </div>
        </div>

        {/* Mobile navigation drawer */}
        {mobileMenuOpen && (
          <nav
            id="mobile-nav-drawer"
            aria-label="Mobile navigation"
            className="border-t border-[#DCE3DF] bg-white px-4 py-4 md:hidden"
          >
            <div className="flex flex-col space-y-1 text-sm">
              <a
                href="/"
                onClick={(e) => handleLinkClick(e, '/')}
                className="rounded-lg px-3 py-2.5 font-medium text-[#17211E] hover:bg-[#F1F4F2]"
              >
                Home
              </a>
              <a
                href="/about"
                onClick={(e) => handleLinkClick(e, '/about')}
                className="rounded-lg px-3 py-2.5 font-medium text-[#17211E] hover:bg-[#F1F4F2]"
              >
                About us
              </a>
              <a
                href="/services"
                onClick={(e) => handleLinkClick(e, '/services')}
                className="rounded-lg px-3 py-2.5 font-semibold text-[#143D34] hover:bg-[#F1F4F2]"
              >
                All services
              </a>
              <div className="ml-3 flex flex-col border-l border-[#DCE3DF] pl-3">
                {SERVICE_KEYS.map((key) => (
                  <a
                    key={key}
                    href={`/services/${key}`}
                    onClick={(e) => handleLinkClick(e, `/services/${key}`)}
                    className="rounded-lg px-3 py-2 text-sm text-[#35443F] hover:bg-[#F1F4F2]"
                  >
                    {SERVICES_CONTENT[key].title}
                  </a>
                ))}
              </div>
              <a
                href="/contact"
                onClick={(e) => handleLinkClick(e, '/contact')}
                className="rounded-lg px-3 py-2.5 font-medium text-[#17211E] hover:bg-[#F1F4F2]"
              >
                Contact us
              </a>
            </div>
          </nav>
        )}
      </header>
    </>
  );
};
