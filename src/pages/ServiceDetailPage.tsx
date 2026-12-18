import React from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { SERVICES_CONTENT, SITE_INFO } from '../content/siteContent';
import type { PriceTable, ServiceKey } from '../types/booking';
import { calculateBookingPrice, formatINR } from '../utils/pricing';
import { navigate, usePageSeo } from '../utils/router';

interface ServiceDetailPageProps {
  serviceKey: ServiceKey;
  prices: PriceTable;
}

export const ServiceDetailPage: React.FC<ServiceDetailPageProps> = ({ serviceKey, prices }) => {
  const service = SERVICES_CONTENT[serviceKey];
  const rule = prices[serviceKey];
  const urgentBase = calculateBookingPrice(rule, rule.inc, true).total;

  usePageSeo({
    title: `${service.title} — NRI Mitra`,
    description: `${service.summary} Serving ${SITE_INFO.areasLabel}. Starting at ${formatINR(rule.base)}.`,
    pathname: `/services/${serviceKey}`,
  });

  const goBook = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    navigate(`/book?service=${serviceKey}`);
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:py-16">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="text-xs text-[#4B5954]">
        <a
          href="/services"
          onClick={(e) => {
            e.preventDefault();
            navigate('/services');
          }}
          className="hover:text-[#143D34] hover:underline"
        >
          Services
        </a>
        <span className="mx-2" aria-hidden="true">/</span>
        <span className="text-[#17211E]">{service.title}</span>
      </nav>

      {/* Service header */}
      <div className="mt-5 max-w-3xl">
        <p className="font-mono text-sm font-semibold text-[#143D34] tabular-nums">
          From {formatINR(rule.base)} · Includes {rule.inc} hours
        </p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#17211E] sm:text-4xl [text-wrap:balance]">
          {service.title}
        </h1>
        <p className="mt-3 text-base leading-relaxed text-[#35443F]">{service.summary}</p>

        {service.disclaimer && (
          <div
            role="note"
            className="mt-4 rounded-xl border border-[#D9822B]/35 bg-[#FEF8F0] p-4 text-sm leading-relaxed text-[#5C3A14]"
          >
            {service.disclaimer}
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <a
            href={`/book?service=${serviceKey}`}
            onClick={goBook}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#143D34] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#0F2F28]"
          >
            <span>Book {service.shortTitle}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>
      </div>

      {/* Three structured detail blocks */}
      <div className="mt-12 grid gap-6 md:grid-cols-3">
        <section className="rounded-xl border border-[#DCE3DF] bg-white p-6">
          <h2 className="font-display text-lg font-semibold text-[#17211E]">What is included</h2>
          <ul className="mt-4 space-y-3 text-sm leading-relaxed text-[#35443F]">
            {service.included.map((item) => (
              <li key={item} className="flex gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#143D34]" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-xl border border-[#DCE3DF] bg-white p-6">
          <h2 className="font-display text-lg font-semibold text-[#17211E]">What we need from you</h2>
          <ul className="mt-4 space-y-3 text-sm leading-relaxed text-[#35443F]">
            {service.neededFromYou.map((item, idx) => (
              <li key={item} className="flex gap-2.5">
                <span className="font-mono text-xs font-semibold text-[#143D34] pt-0.5 tabular-nums">
                  0{idx + 1}
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-xl border border-[#DCE3DF] bg-white p-6">
          <h2 className="font-display text-lg font-semibold text-[#17211E]">What you receive</h2>
          <ul className="mt-4 space-y-3 text-sm leading-relaxed text-[#35443F]">
            {service.whatYouReceive.map((item) => (
              <li key={item} className="flex gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#143D34]" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Price rules */}
      <section className="mt-10 rounded-xl border border-[#DCE3DF] bg-[#F1F4F2] p-6 sm:p-8">
        <h2 className="font-display text-xl font-semibold text-[#17211E]">Price rules</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <div className="rounded-lg border border-[#DCE3DF] bg-white p-4">
            <p className="text-xs text-[#4B5954]">Base service fee</p>
            <p className="mt-1 font-mono text-xl font-semibold text-[#143D34] tabular-nums">
              {formatINR(rule.base)}
            </p>
            <p className="mt-1 text-xs text-[#4B5954]">Covers up to {rule.inc} hours</p>
          </div>
          <div className="rounded-lg border border-[#DCE3DF] bg-white p-4">
            <p className="text-xs text-[#4B5954]">Additional hour rate</p>
            <p className="mt-1 font-mono text-xl font-semibold text-[#17211E] tabular-nums">
              {formatINR(rule.extra)} / hr
            </p>
            <p className="mt-1 text-xs text-[#4B5954]">Up to 8 hours per booking</p>
          </div>
          <div className="rounded-lg border border-[#DCE3DF] bg-white p-4">
            <p className="text-xs text-[#4B5954]">Urgent priority (+20%)</p>
            <p className="mt-1 font-mono text-xl font-semibold text-[#17211E] tabular-nums">
              From {formatINR(urgentBase)}
            </p>
            <p className="mt-1 text-xs text-[#4B5954]">For rapid local dispatch</p>
          </div>
        </div>

        <ul className="mt-4 space-y-1.5 text-xs leading-relaxed text-[#4B5954]">
          {SITE_INFO.pricingFootnotes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      </section>

      {/* Short FAQ */}
      <section className="mt-10">
        <h2 className="font-display text-xl font-semibold text-[#17211E]">
          Common questions about {service.title.toLowerCase()}
        </h2>
        <div className="mt-4 divide-y divide-[#DCE3DF] rounded-xl border border-[#DCE3DF] bg-white">
          {service.faqs.map((faq) => (
            <div key={faq.q} className="p-5">
              <h3 className="font-sans text-sm font-semibold text-[#17211E]">{faq.q}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#4B5954]">{faq.a}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Bottom Book CTA */}
      <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#DCE3DF] bg-white p-6">
        <div>
          <h2 className="font-display text-xl font-semibold text-[#17211E]">
            Schedule {service.title.toLowerCase()}
          </h2>
          <p className="mt-1 text-sm text-[#4B5954]">
            Available across Khammam, Kothagudem, and Palwancha.
          </p>
        </div>
        <a
          href={`/book?service=${serviceKey}`}
          onClick={goBook}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#143D34] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#0F2F28]"
        >
          <span>Book now</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </a>
      </div>
    </div>
  );
};
