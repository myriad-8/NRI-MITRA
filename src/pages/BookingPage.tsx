import React from 'react';
import { BookingWizard } from '../components/booking/BookingWizard';
import { SITE_INFO } from '../content/siteContent';
import type { ServiceKey } from '../types/booking';
import { SERVICE_KEYS } from '../utils/pricing';
import { usePageSeo } from '../utils/router';

interface BookingPageProps {
  serviceParam?: string | null;
}

export const BookingPage: React.FC<BookingPageProps> = ({ serviceParam }) => {
  usePageSeo({
    title: 'Book a Service — NRI Mitra',
    description:
      'Book a verified, trained helper in Khammam, Kothagudem, or Palwancha with transparent INR pricing and UPI payment.',
    pathname: '/book',
  });

  const initialService: ServiceKey | '' =
    serviceParam && SERVICE_KEYS.includes(serviceParam as ServiceKey)
      ? (serviceParam as ServiceKey)
      : '';

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:py-14">
      <div className="mb-8">
        <p className="text-sm font-medium text-[#143D34]">{SITE_INFO.areasLabel}</p>
        <h1 className="mt-1.5 font-display text-3xl font-semibold tracking-tight text-[#17211E]">
          Book local assistance
        </h1>
        <p className="mt-2 text-sm text-[#4B5954]">
          Complete the six steps below to lock in your date, hours, and booking reference.
        </p>
      </div>

      <BookingWizard initialService={initialService} />
    </div>
  );
};
