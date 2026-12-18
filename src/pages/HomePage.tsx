import React, { useState } from 'react';
import { ArrowRight, Check, ChevronDown, MessageCircle } from 'lucide-react';
import { ArrivalCodeVisual, TelanganaCoverageVisual } from '../components/ArrivalCodeVisual';
import { ImageSlot } from '../components/ImageSlot';
import { HOME_CONTENT, IMAGE_SLOTS, SERVICES_CONTENT, SITE_INFO } from '../content/siteContent';
import type { PriceTable, ServiceKey } from '../types/booking';
import { formatINR } from '../utils/pricing';
import { navigate, usePageSeo } from '../utils/router';
import { buildWhatsAppLink } from '../utils/validation';

interface HomePageProps {
  prices: PriceTable;
}

export const HomePage: React.FC<HomePageProps> = ({ prices }) => {
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  usePageSeo({
    title: HOME_CONTENT.seo.title,
    description: HOME_CONTENT.seo.description,
    pathname: '/',
  });

  const go = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    e.preventDefault();
    navigate(path);
  };

  return (
    <div>
      {/* 1. Hero Section */}
      <section className="border-b border-[#DCE3DF] bg-[#FAF9F6]">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:py-16">
          <div className="grid items-stretch gap-8 lg:grid-cols-12 lg:gap-12">
            <div className="flex flex-col justify-center lg:col-span-6">
              <p className="text-sm font-medium text-[#143D34]">
                {HOME_CONTENT.hero.kicker}
              </p>
              <h1 className="mt-3 font-display text-[clamp(2.15rem,4vw,3.35rem)] font-semibold leading-[1.12] tracking-tight text-[#17211E] [text-wrap:balance]">
                {HOME_CONTENT.hero.headline}
              </h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-[#35443F] sm:text-lg">
                {HOME_CONTENT.hero.subheadline}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-4">
                <a
                  href="/book"
                  onClick={(e) => go(e, '/book')}
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-lg bg-[#143D34] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0F2F28] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#143D34]"
                >
                  <span>{HOME_CONTENT.hero.primaryCta}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>

                <a
                  href="/services"
                  onClick={(e) => go(e, '/services')}
                  className="inline-flex min-h-[46px] items-center rounded-lg border border-[#CBD5D0] bg-white px-5 py-3 text-sm font-medium text-[#17211E] transition-colors hover:bg-[#F1F4F2]"
                >
                  {HOME_CONTENT.hero.secondaryCta}
                </a>
              </div>

              <p className="mt-4 text-xs text-[#4B5954]">{HOME_CONTENT.hero.trustNote}</p>
            </div>

            <div className="lg:col-span-6">
              <ImageSlot
                slot={IMAGE_SLOTS.heroVeranda}
                loading="eager"
                className="h-full w-full"
              />
            </div>
          </div>

          {/* 2. Trust Points Strip */}
          <div className="mt-10 grid gap-4 border-t border-[#DCE3DF] pt-8 sm:grid-cols-2 lg:grid-cols-4">
            {HOME_CONTENT.trustPoints.map((point) => (
              <div key={point.title} className="rounded-xl border border-[#DCE3DF] bg-white p-4">
                <h2 className="font-sans text-sm font-semibold text-[#17211E]">{point.title}</h2>
                <p className="mt-1.5 text-xs leading-relaxed text-[#4B5954]">{point.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Services Grid with "From Rs X" */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:py-20">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-display text-2xl font-semibold tracking-tight text-[#17211E] sm:text-3xl">
              Services for parents &amp; property
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#4B5954] sm:text-base">
              Fixed upfront rates in INR. Every visit includes trained local assistance and direct WhatsApp reporting.
            </p>
          </div>
          <a
            href="/services"
            onClick={(e) => go(e, '/services')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#143D34] hover:underline whitespace-nowrap shrink-0"
          >
            <span>Compare all services</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {(['land', 'gov', 'med', 'visa'] as ServiceKey[]).map((key) => {
            const service = SERVICES_CONTENT[key];
            const rule = prices[key];
            return (
              <article
                key={key}
                data-testid={`service-tile-${key}`}
                className="group relative flex flex-col justify-between overflow-hidden rounded-xl border border-[#DCE3DF] bg-white transition-all duration-150 hover:-translate-y-0.5 hover:border-[#143D34]/50 hover:shadow-md"
              >
                <div>
                  <ImageSlot
                    slot={service.imageSlot}
                    className="rounded-none border-0 border-b border-[#E8EEEA]"
                  />
                  <div className="p-5">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1 text-xs text-[#4B5954]">
                      <span className="font-semibold text-[#143D34] tabular-nums">
                        From {formatINR(rule.base)}
                      </span>
                      <span className="tabular-nums">
                        {rule.inc} hrs · +{formatINR(rule.extra)}/hr
                      </span>
                    </div>

                    <h3 className="mt-2 font-display text-lg font-semibold leading-snug text-[#17211E]">
                      <a
                        href={`/services/${key}`}
                        onClick={(e) => go(e, `/services/${key}`)}
                        className="after:absolute after:inset-0 after:content-[''] group-hover:text-[#143D34] focus-visible:outline-none"
                      >
                        {service.title}
                      </a>
                    </h3>

                    <p className="mt-2 text-xs leading-relaxed text-[#4B5954]">
                      {service.tagline}
                    </p>

                    <ul className="mt-3.5 space-y-1.5 border-t border-[#E8EEEA] pt-3 text-xs leading-relaxed text-[#35443F]">
                      {service.included.slice(0, 3).map((point) => (
                        <li key={point} className="flex items-start gap-2">
                          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#143D34]" aria-hidden="true" />
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>

                    {key === 'med' && (
                      <p className="mt-3 text-[11px] font-medium text-[#5C3A14]">
                        Non-clinical accompaniment only; no medical advice.
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-[#E8EEEA] bg-[#FAF9F6] px-5 py-3">
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#143D34] group-hover:underline">
                    <span>View full details</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden="true" />
                  </span>
                  <a
                    href={`/book?service=${key}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      go(e, `/book?service=${key}`);
                    }}
                    className="relative z-10 inline-flex min-h-[34px] items-center rounded-lg bg-[#143D34] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#0F2F28] whitespace-nowrap shrink-0"
                  >
                    Book now
                  </a>
                </div>
              </article>
            );
          })}
        </div>

        {/* Special request banner tile below the 4 main service tiles */}
        {(() => {
          const specService = SERVICES_CONTENT.spec;
          const specRule = prices.spec;
          return (
            <article
              data-testid="service-tile-spec"
              className="group relative mt-5 grid overflow-hidden rounded-xl border border-[#DCE3DF] bg-white transition-all duration-150 hover:border-[#143D34]/50 hover:shadow-md md:grid-cols-12"
            >
              <div className="md:col-span-4 lg:col-span-3">
                <ImageSlot
                  slot={specService.imageSlot}
                  className="h-full w-full rounded-none border-0 border-b border-[#E8EEEA] md:aspect-auto md:border-b-0 md:border-r"
                />
              </div>

              <div className="flex flex-col justify-between p-5 sm:p-6 md:col-span-8 lg:col-span-9">
                <div>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="font-display text-xl font-semibold text-[#17211E]">
                      <a
                        href="/services/spec"
                        onClick={(e) => go(e, '/services/spec')}
                        className="after:absolute after:inset-0 after:content-[''] group-hover:text-[#143D34] focus-visible:outline-none"
                      >
                        {specService.title}
                      </a>
                    </h3>
                    <p className="text-xs font-semibold text-[#143D34] tabular-nums">
                      From {formatINR(specRule.base)} · {specRule.inc} hrs included · +{formatINR(specRule.extra)}/hr
                    </p>
                  </div>

                  <p className="mt-2 text-sm leading-relaxed text-[#4B5954]">
                    {specService.summary}
                  </p>

                  <ul className="mt-3 grid gap-2 sm:grid-cols-2 text-xs text-[#35443F]">
                    {specService.included.slice(0, 4).map((point) => (
                      <li key={point} className="flex items-start gap-2">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#143D34]" aria-hidden="true" />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#E8EEEA] pt-3.5">
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#143D34] group-hover:underline">
                    <span>View full details</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden="true" />
                  </span>
                  <a
                    href="/book?service=spec"
                    onClick={(e) => {
                      e.stopPropagation();
                      go(e, '/book?service=spec');
                    }}
                    className="relative z-10 inline-flex min-h-[36px] items-center rounded-lg bg-[#143D34] px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#0F2F28] whitespace-nowrap shrink-0"
                  >
                    Book now
                  </a>
                </div>
              </div>
            </article>
          );
        })()}

        <p className="mt-6 text-xs leading-relaxed text-[#4B5954]">
          {SITE_INFO.pricingFootnotes[0]} {SITE_INFO.pricingFootnotes[1]}
        </p>
      </section>

      {/* 4. How It Works (4 Steps) */}
      <section className="border-y border-[#DCE3DF] bg-[#F1F4F2]">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:py-20">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl font-semibold tracking-tight text-[#17211E] sm:text-3xl">
              {HOME_CONTENT.howItWorks.heading}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#4B5954] sm:text-base">
              {HOME_CONTENT.howItWorks.subheading}
            </p>
          </div>

          <ol className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {HOME_CONTENT.howItWorks.steps.map((step) => (
              <li key={step.number} className="rounded-xl border border-[#DCE3DF] bg-white p-5">
                <span className="font-mono text-sm font-semibold text-[#143D34] tabular-nums">
                  {step.number}.
                </span>
                <h3 className="mt-2 font-display text-lg font-semibold text-[#17211E]">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#4B5954]">{step.description}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 5. Why Families Choose NRI Mitra */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:py-20">
        <div className="grid items-start gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h2 className="font-display text-2xl font-semibold tracking-tight text-[#17211E] sm:text-3xl">
              {HOME_CONTENT.whyChoose.heading}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#4B5954] sm:text-base">
              {HOME_CONTENT.whyChoose.subheading}
            </p>

            <div className="mt-8 grid gap-5 sm:grid-cols-2">
              {HOME_CONTENT.whyChoose.pillars.map((pillar) => (
                <div key={pillar.title} className="rounded-xl border border-[#DCE3DF] bg-white p-5">
                  <h3 className="font-display text-lg font-semibold text-[#17211E]">
                    {pillar.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#4B5954]">{pillar.detail}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 lg:pt-14">
            <ArrivalCodeVisual />
          </div>
        </div>
      </section>

      {/* 6. Where We Work */}
      <section className="border-y border-[#DCE3DF] bg-[#F1F4F2]">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:py-20">
          <div className="grid items-start gap-8 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <h2 className="font-display text-2xl font-semibold tracking-tight text-[#17211E] sm:text-3xl">
                {HOME_CONTENT.whereWeWork.heading}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#4B5954] sm:text-base">
                {HOME_CONTENT.whereWeWork.subheading}
              </p>
              <div className="mt-6">
                <TelanganaCoverageVisual />
              </div>
            </div>

            <div className="space-y-4 lg:col-span-7">
              {HOME_CONTENT.whereWeWork.towns.map((town) => (
                <div key={town.name} className="rounded-xl border border-[#DCE3DF] bg-white p-5">
                  <h3 className="font-display text-xl font-semibold text-[#17211E]">{town.name}</h3>
                  <p className="mt-1.5 text-sm text-[#35443F]">{town.areas}</p>
                  <p className="mt-1.5 text-xs text-[#4B5954]">{town.focus}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 7. FAQ (8 questions) */}
      <section className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:py-20">
        <h2 className="font-display text-2xl font-semibold tracking-tight text-[#17211E] sm:text-3xl">
          Frequently asked questions
        </h2>
        <p className="mt-2 text-sm text-[#4B5954] sm:text-base">
          Clear answers about arrival codes, pricing, actual expenses, and medical boundaries.
        </p>

        <div className="mt-8 divide-y divide-[#DCE3DF] rounded-xl border border-[#DCE3DF] bg-white">
          {HOME_CONTENT.faqs.map((faq, idx) => {
            const isOpen = openFaqIndex === idx;
            const panelId = `home-faq-panel-${idx}`;
            return (
              <div key={faq.q}>
                <h3>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-[#17211E] hover:bg-[#FAF9F6] sm:text-base"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#4B5954] transition-transform duration-150 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                </h3>
                {isOpen && (
                  <div id={panelId} className="px-5 pb-4 text-sm leading-relaxed text-[#4B5954]">
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 8. Final Call to Action */}
      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 lg:pb-20">
        <div className="rounded-2xl border border-[#143D34]/20 bg-[#143D34] px-6 py-10 text-white sm:px-10 sm:py-12">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <h2 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
                {HOME_CONTENT.finalCta.heading}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#DCE8E3] sm:text-base">
                {HOME_CONTENT.finalCta.body}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <a
                href="/book"
                onClick={(e) => go(e, '/book')}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-[#143D34] transition-colors hover:bg-[#F1F4F2]"
              >
                <span>{HOME_CONTENT.finalCta.primaryCta}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <a
                href={buildWhatsAppLink('Hello NRI Mitra, I would like help booking a service.')}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-white/30 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-white/10"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                <span>{HOME_CONTENT.finalCta.secondaryCta}</span>
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
