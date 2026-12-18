import React from 'react';
import { SERVICES_CONTENT, SLOT_LABELS } from '../../content/siteContent';
import { calculateBookingPrice, formatINR } from '../../utils/pricing';
import type { BookingFormState, PriceTable, ServiceKey, TimeSlot } from '../../types/booking';

interface Step5ReviewProps {
  state: BookingFormState;
  prices: PriceTable;
  isSubmitting: boolean;
  submitError: string | null;
  onEditStep: (step: 1 | 2 | 3 | 4) => void;
  onContinueToPayment: () => void;
}

export const Step5Review: React.FC<Step5ReviewProps> = ({
  state,
  prices,
  isSubmitting,
  submitError,
  onEditStep,
  onContinueToPayment,
}) => {
  const serviceKey = (state.service || 'land') as ServiceKey;
  const breakdown = calculateBookingPrice(
    prices[serviceKey],
    state.hours,
    state.urgency === 'urgent',
  );

  const renderServiceDetails = () => {
    if (serviceKey === 'land') {
      return [
        ['Property type', state.land.propertyType],
        ['Survey / plot number', state.land.surveyOrPlotNumber],
        ['Approximate size', state.land.approximateSize],
        ['What to check', state.land.checks.join(', ')],
        ['Frequency', state.land.frequency],
      ];
    }
    if (serviceKey === 'gov') {
      return [
        ['What is needed', state.gov.documentNeeded],
        ['Who it is for', state.gov.forWhom],
        ['Documents available', state.gov.documentsAvailable],
      ];
    }
    if (serviceKey === 'med') {
      return [
        ['Type of help', state.med.helpType],
        ['Patient age', state.med.patientAge],
        ['Mobility', state.med.mobility],
        ['Hospital or lab name', state.med.facilityName],
      ];
    }
    if (serviceKey === 'visa') {
      return [
        ['What is needed', state.visa.documentNeeded],
        ['Stage', state.visa.stage],
        ['Courier needed', state.visa.courierNeeded],
      ];
    }
    return [['Task description', state.spec.taskDescription]];
  };

  return (
    <div>
      <h2 className="font-display text-2xl font-semibold text-[#17211E]">
        5. Review your booking
      </h2>
      <p className="mt-1.5 text-sm text-[#4B5954]">
        Check all answers before creating your booking reference and proceeding to UPI payment.
      </p>

      {submitError && (
        <div
          role="alert"
          className="mt-4 rounded-lg border border-[#B42318]/25 bg-[#FEF3F2] px-4 py-3 text-sm text-[#B42318]"
        >
          {submitError}
        </div>
      )}

      <div className="mt-6 space-y-5">
        {/* Service section */}
        <section className="rounded-xl border border-[#DCE3DF] bg-[#FAF9F6] p-4 sm:p-5">
          <div className="flex items-center justify-between gap-4 border-b border-[#E8EEEA] pb-2.5">
            <h3 className="font-sans text-sm font-semibold text-[#17211E]">Selected service</h3>
            <button
              type="button"
              onClick={() => onEditStep(1)}
              className="text-xs font-semibold text-[#143D34] hover:underline"
            >
              Edit service
            </button>
          </div>
          <p className="mt-3 text-sm font-medium text-[#17211E]">
            {SERVICES_CONTENT[serviceKey].title}
          </p>
        </section>

        {/* Task details section */}
        <section className="rounded-xl border border-[#DCE3DF] bg-[#FAF9F6] p-4 sm:p-5">
          <div className="flex items-center justify-between gap-4 border-b border-[#E8EEEA] pb-2.5">
            <h3 className="font-sans text-sm font-semibold text-[#17211E]">Task details</h3>
            <button
              type="button"
              onClick={() => onEditStep(2)}
              className="text-xs font-semibold text-[#143D34] hover:underline"
            >
              Edit details
            </button>
          </div>
          <dl className="mt-3 grid gap-3 sm:grid-cols-2 text-sm">
            {renderServiceDetails().map(([k, v]) => (
              <div key={k}>
                <dt className="text-xs text-[#4B5954]">{k}</dt>
                <dd className="mt-0.5 font-medium text-[#17211E]">{v || '—'}</dd>
              </div>
            ))}
            {state.anythingElse.trim() && (
              <div className="sm:col-span-2">
                <dt className="text-xs text-[#4B5954]">Anything else</dt>
                <dd className="mt-0.5 text-[#17211E]">{state.anythingElse}</dd>
              </div>
            )}
          </dl>
        </section>

        {/* Contacts section */}
        <section className="rounded-xl border border-[#DCE3DF] bg-[#FAF9F6] p-4 sm:p-5">
          <div className="flex items-center justify-between gap-4 border-b border-[#E8EEEA] pb-2.5">
            <h3 className="font-sans text-sm font-semibold text-[#17211E]">Contacts &amp; address</h3>
            <button
              type="button"
              onClick={() => onEditStep(3)}
              className="text-xs font-semibold text-[#143D34] hover:underline"
            >
              Edit contacts
            </button>
          </div>
          <dl className="mt-3 grid gap-3 sm:grid-cols-2 text-sm">
            <div>
              <dt className="text-xs text-[#4B5954]">Your name &amp; country</dt>
              <dd className="mt-0.5 font-medium text-[#17211E]">
                {state.name} ({state.country})
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#4B5954]">Your WhatsApp &amp; email</dt>
              <dd className="mt-0.5 text-[#17211E]">
                {state.phone} · {state.email}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#4B5954]">Family contact in Telangana</dt>
              <dd className="mt-0.5 font-medium text-[#17211E]">
                {state.familyName} · {state.familyPhone}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#4B5954]">City, Area &amp; Pincode</dt>
              <dd className="mt-0.5 font-medium text-[#17211E] tabular-nums">
                {state.localityArea}, {state.city || state.area} — {state.pincode}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs text-[#4B5954]">House / Street &amp; Landmark</dt>
              <dd className="mt-0.5 text-[#17211E]">{state.address}</dd>
            </div>
          </dl>
        </section>

        {/* Schedule & Price section */}
        <section className="rounded-xl border border-[#DCE3DF] bg-[#F1F4F2] p-4 sm:p-5">
          <div className="flex items-center justify-between gap-4 border-b border-[#DCE3DF] pb-2.5">
            <h3 className="font-sans text-sm font-semibold text-[#17211E]">Schedule &amp; total</h3>
            <button
              type="button"
              onClick={() => onEditStep(4)}
              className="text-xs font-semibold text-[#143D34] hover:underline"
            >
              Edit schedule
            </button>
          </div>
          <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-sm text-[#17211E] space-y-1">
              <p>
                <span className="text-[#4B5954]">Date &amp; slot: </span>
                <span className="font-medium">
                  {state.date} · {state.slot ? SLOT_LABELS[state.slot as TimeSlot] : ''}
                </span>
              </p>
              <p className="tabular-nums">
                <span className="text-[#4B5954]">Duration &amp; priority: </span>
                <span className="font-medium">
                  {state.hours} {state.hours === 1 ? 'hour' : 'hours'} ·{' '}
                  {state.urgency === 'urgent' ? 'Urgent (+20%)' : 'Standard'}
                </span>
              </p>
            </div>
            <div className="text-left sm:text-right">
              <p className="text-xs text-[#4B5954]">Total payable via UPI</p>
              <p className="font-mono text-2xl font-semibold text-[#143D34] tabular-nums">
                {formatINR(breakdown.total)}
              </p>
            </div>
          </div>
        </section>
      </div>

      <div className="mt-6 flex justify-end">
        <button
          type="button"
          onClick={onContinueToPayment}
          disabled={isSubmitting}
          className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#143D34] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0F2F28] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? 'Creating booking...' : 'Continue to payment'}
        </button>
      </div>
    </div>
  );
};
