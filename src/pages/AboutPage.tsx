import React from 'react';
import { ArrowRight } from 'lucide-react';
import { ArrivalCodeVisual, TelanganaCoverageVisual } from '../components/ArrivalCodeVisual';
import { ImageSlot } from '../components/ImageSlot';
import { ABOUT_CONTENT, IMAGE_SLOTS, SITE_INFO } from '../content/siteContent';
import { navigate, usePageSeo } from '../utils/router';

export const AboutPage: React.FC = () => {
  usePageSeo({
    title: ABOUT_CONTENT.seo.title,
    description: ABOUT_CONTENT.seo.description,
    pathname: '/about',
  });

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:py-16">
      <div className="max-w-3xl">
        <p className="text-sm font-medium text-[#143D34]">{SITE_INFO.areasLabel}</p>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#17211E] sm:text-4xl [text-wrap:balance]">
          {ABOUT_CONTENT.heading}
        </h1>
        <p className="mt-4 text-base leading-relaxed text-[#35443F] sm:text-lg">
          {ABOUT_CONTENT.intro}
        </p>
      </div>

      <div className="mt-8">
        <ImageSlot slot={IMAGE_SLOTS.aboutCommunity} />
      </div>

      <div className="mt-10 grid gap-6 md:grid-cols-3">
        {ABOUT_CONTENT.sections.map((section) => (
          <section key={section.title} className="rounded-xl border border-[#DCE3DF] bg-white p-6">
            <h2 className="font-display text-lg font-semibold text-[#17211E]">{section.title}</h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[#4B5954]">{section.body}</p>
          </section>
        ))}
      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-2">
        <ArrivalCodeVisual />
        <TelanganaCoverageVisual />
      </div>

      <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#DCE3DF] bg-[#F1F4F2] p-6">
        <div>
          <h2 className="font-display text-xl font-semibold text-[#17211E]">
            Ready to arrange local assistance?
          </h2>
          <p className="mt-1 text-sm text-[#4B5954]">
            Choose a service and schedule a visit in Khammam, Kothagudem, or Palwancha.
          </p>
        </div>
        <a
          href="/book"
          onClick={(e) => {
            e.preventDefault();
            navigate('/book');
          }}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#143D34] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0F2F28]"
        >
          <span>Book a service</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </a>
      </div>
    </div>
  );
};
