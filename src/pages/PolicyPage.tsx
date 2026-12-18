import React from 'react';
import { POLICY_PAGES } from '../content/siteContent';
import { usePageSeo } from '../utils/router';

interface PolicyPageProps {
  kind: 'privacy' | 'terms' | 'refund';
}

const PATHS: Record<PolicyPageProps['kind'], string> = {
  privacy: '/privacy',
  terms: '/terms',
  refund: '/refund-policy',
};

export const PolicyPage: React.FC<PolicyPageProps> = ({ kind }) => {
  const content = POLICY_PAGES[kind];

  usePageSeo({
    title: content.seo.title,
    description: content.seo.description,
    pathname: PATHS[kind],
  });

  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:py-16">
      <p className="text-xs font-medium text-[#4B5954]">{content.updated}</p>
      <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#17211E] sm:text-4xl">
        {content.heading}
      </h1>

      <div className="mt-8 space-y-6">
        {content.sections.map((section) => (
          <section key={section.title} className="rounded-xl border border-[#DCE3DF] bg-white p-6">
            <h2 className="font-display text-lg font-semibold text-[#17211E]">{section.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#35443F]">{section.body}</p>
          </section>
        ))}
      </div>
    </article>
  );
};
