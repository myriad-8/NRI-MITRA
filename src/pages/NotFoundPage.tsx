import React from 'react';
import { navigate, usePageSeo } from '../utils/router';

export const NotFoundPage: React.FC = () => {
  usePageSeo({
    title: 'Page Not Found — NRI Mitra',
    description: 'The requested page could not be found on NRI Mitra.',
    pathname: '/404',
  });

  const go = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    e.preventDefault();
    navigate(path);
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-20 text-center sm:px-6">
      <p className="font-mono text-sm font-medium text-[#143D34]">404</p>
      <h1 className="mt-2 font-display text-3xl font-semibold text-[#17211E]">
        We could not find that page
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-[#4B5954]">
        The link may have moved or been typed incorrectly. You can return to the home page, browse our services, or start a booking below.
      </p>
      <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
        <a
          href="/"
          onClick={(e) => go(e, '/')}
          className="inline-flex min-h-[42px] items-center rounded-lg bg-[#143D34] px-5 py-2 text-sm font-semibold text-white hover:bg-[#0F2F28]"
        >
          Back to home
        </a>
        <a
          href="/services"
          onClick={(e) => go(e, '/services')}
          className="inline-flex min-h-[42px] items-center rounded-lg border border-[#CBD5D0] bg-white px-5 py-2 text-sm font-medium text-[#17211E] hover:bg-[#F1F4F2]"
        >
          View services
        </a>
        <a
          href="/book"
          onClick={(e) => go(e, '/book')}
          className="inline-flex min-h-[42px] items-center rounded-lg border border-[#CBD5D0] bg-white px-5 py-2 text-sm font-medium text-[#17211E] hover:bg-[#F1F4F2]"
        >
          Book a service
        </a>
      </div>
    </div>
  );
};
