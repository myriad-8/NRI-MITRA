import React from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { ImageSlot } from '../components/ImageSlot';
import { SERVICES_CONTENT, SITE_INFO } from '../content/siteContent';
import type { PriceTable } from '../types/booking';
import { SERVICE_KEYS, calculateBookingPrice, formatINR } from '../utils/pricing';
import { navigate, usePageSeo } from '../utils/router';

interface ServicesPageProps {
  prices: PriceTable;
}

export const ServicesPage: React.FC<ServicesPageProps> = ({ prices }) => {
  usePageSeo({
    title: 'Services & Pricing — NRI Mitra',
    description:
      'Compare fixed INR prices for Land Monitoring, Government Assistance, Medical Assistance, Visa & Passport Help, and Special Requests in Telangana.',
    pathname: '/services',
  });

  const go = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    e.preventDefault();
    navigate(path);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:py-16">
      <div className="max-w-3xl">
        <p className="text-sm font-medium text-[#143D34]">{SITE_INFO.areasLabel}</p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#17211E] sm:text-4xl">
          All NRI Mitra services
        </h1>
        <p className="mt-3 text-base leading-relaxed text-[#4B5954]">
          Every service has a transparent base rate with included hours, a fixed hourly extension rate, and a 20% urgent option when you need priority dispatch.
        </p>
      </div>

      <div className="mt-10 space-y-6">
        {SERVICE_KEYS.map((key) => {
          const item = SERVICES_CONTENT[key];
          const rule = prices[key];
          const urgentBase = calculateBookingPrice(rule, rule.inc, true).total;

          return (
            <article
              key={key}
              className="group relative grid overflow-hidden rounded-xl border border-[#DCE3DF] bg-white transition-all duration-150 hover:border-[#143D34]/50 hover:shadow-md lg:grid-cols-12"
            >
              <div className="lg:col-span-4">
                <ImageSlot
                  slot={item.imageSlot}
                  className="h-full w-full rounded-none border-0 lg:aspect-auto"
                />
              </div>

              <div className="flex flex-col justify-between p-6 lg:col-span-8">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-display text-2xl font-semibold text-[#17211E]">
                      <a
                        href={`/services/${key}`}
                        onClick={(e) => go(e, `/services/${key}`)}
                        className="after:absolute after:inset-0 after:content-[''] group-hover:text-[#143D34] focus-visible:outline-none"
                      >
                        {item.title}
                      </a>
                    </h2>
                    <span className="font-sans text-base font-bold text-[#143D34] tabular-nums">
                      From {formatINR(rule.base)}
                    </span>
                  </div>

                  <p className="mt-2 text-sm leading-relaxed text-[#4B5954]">{item.summary}</p>

                  {item.disclaimer && (
                    <p className="mt-3 rounded-lg border border-[#D9822B]/30 bg-[#FEF8F0] px-3.5 py-2 text-xs text-[#5C3A14]">
                      {item.disclaimer}
                    </p>
                  )}

                  <ul className="mt-4 grid gap-2 sm:grid-cols-2 border-t border-[#E8EEEA] pt-4 text-xs leading-relaxed text-[#35443F]">
                    {item.included.map((point) => (
                      <li key={point} className="flex items-start gap-2">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#143D34]" aria-hidden="true" />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>

                  <dl className="mt-4 grid gap-3 border-t border-[#E8EEEA] pt-4 text-xs sm:grid-cols-3">
                    <div>
                      <dt className="text-[#4B5954]">Included in base</dt>
                      <dd className="mt-0.5 font-semibold text-[#17211E] tabular-nums">
                        Up to {rule.inc} hours
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#4B5954]">Extra hourly rate</dt>
                      <dd className="mt-0.5 font-semibold text-[#17211E] tabular-nums">
                        {formatINR(rule.extra)} / hour
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#4B5954]">Urgent base (+20%)</dt>
                      <dd className="mt-0.5 font-semibold text-[#17211E] tabular-nums">
                        {formatINR(urgentBase)}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#E8EEEA] pt-4">
                  <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#143D34] group-hover:underline">
                    <span>View full details</span>
                    <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden="true" />
                  </span>
                  <a
                    href={`/book?service=${key}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      go(e, `/book?service=${key}`);
                    }}
                    className="relative z-10 inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#143D34] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0F2F28]"
                  >
                    <span>Book {item.shortTitle}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <div className="mt-8 rounded-xl border border-[#DCE3DF] bg-[#F1F4F2] p-5 text-xs leading-relaxed text-[#4B5954] space-y-1">
        {SITE_INFO.pricingFootnotes.map((note) => (
          <p key={note}>{note}</p>
        ))}
      </div>
    </div>
  );
};
