import React from 'react';
import { LotusLogo } from './LotusLogo';
import { SERVICES_CONTENT, SITE_INFO } from '../content/siteContent';
import { SERVICE_KEYS } from '../utils/pricing';
import { navigate } from '../utils/router';

export const Footer: React.FC = () => {
  const go = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    e.preventDefault();
    navigate(path);
  };

  return (
    <footer className="border-t border-[#DCE3DF] bg-[#F1F4F2] text-[#35443F]">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 md:py-16">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-4">
            <a
              href="/"
              onClick={(e) => go(e, '/')}
              className="inline-flex items-center gap-2.5 font-display text-lg font-semibold text-[#17211E]"
            >
              <LotusLogo className="h-7 w-7" />
              <span>{SITE_INFO.brandName}</span>
            </a>
            <p className="mt-3 text-sm leading-relaxed text-[#4B5954]">
              Verified, trained local helpers for Non-Resident Indian families caring for elderly parents and property in {SITE_INFO.areasLabel}.
            </p>
            <div className="mt-4 space-y-1 text-sm">
              <p>
                <span className="text-[#4B5954]">Phone &amp; WhatsApp: </span>
                <a
                  href={SITE_INFO.whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-[#143D34] hover:underline tabular-nums"
                >
                  {SITE_INFO.phoneDisplay}
                </a>
              </p>
              <p>
                <span className="text-[#4B5954]">Support hours: </span>
                <span>{SITE_INFO.supportHours}</span>
              </p>
              <p>
                <span className="text-[#4B5954]">UPI ID: </span>
                <span className="font-mono text-xs text-[#17211E]">{SITE_INFO.upiId}</span>
              </p>
            </div>
          </div>

          <div className="md:col-span-3">
            <h2 className="font-sans text-xs font-semibold tracking-wide text-[#17211E]">Services</h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <a href="/services" onClick={(e) => go(e, '/services')} className="hover:text-[#143D34] hover:underline">
                  All services
                </a>
              </li>
              {SERVICE_KEYS.map((key) => (
                <li key={key}>
                  <a
                    href={`/services/${key}`}
                    onClick={(e) => go(e, `/services/${key}`)}
                    className="hover:text-[#143D34] hover:underline"
                  >
                    {SERVICES_CONTENT[key].title}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-2">
            <h2 className="font-sans text-xs font-semibold tracking-wide text-[#17211E]">Company</h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <a href="/" onClick={(e) => go(e, '/')} className="hover:text-[#143D34] hover:underline">
                  Home
                </a>
              </li>
              <li>
                <a href="/about" onClick={(e) => go(e, '/about')} className="hover:text-[#143D34] hover:underline">
                  About us
                </a>
              </li>
              <li>
                <a href="/book" onClick={(e) => go(e, '/book')} className="hover:text-[#143D34] hover:underline">
                  Book a service
                </a>
              </li>
              <li>
                <a href="/contact" onClick={(e) => go(e, '/contact')} className="hover:text-[#143D34] hover:underline">
                  Contact us
                </a>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <h2 className="font-sans text-xs font-semibold tracking-wide text-[#17211E]">Policies &amp; clarity</h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <a href="/privacy" onClick={(e) => go(e, '/privacy')} className="hover:text-[#143D34] hover:underline">
                  Privacy policy
                </a>
              </li>
              <li>
                <a href="/terms" onClick={(e) => go(e, '/terms')} className="hover:text-[#143D34] hover:underline">
                  Terms of service
                </a>
              </li>
              <li>
                <a
                  href="/refund-policy"
                  onClick={(e) => go(e, '/refund-policy')}
                  className="hover:text-[#143D34] hover:underline"
                >
                  Refund and cancellation policy
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-[#DCE3DF] pt-6 text-xs text-[#4B5954] sm:flex-row sm:items-center sm:justify-between">
          <p>&copy; {new Date().getFullYear()} NRI Mitra. Serving Khammam, Kothagudem, and Palwancha, Telangana.</p>
          <p>NRI Mitra is not a medical provider and does not give medical advice.</p>
        </div>
      </div>
    </footer>
  );
};
