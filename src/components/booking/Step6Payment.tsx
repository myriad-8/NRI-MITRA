import React, { useState } from 'react';
import { Check, CheckCircle2, Copy, ExternalLink, MessageCircle } from 'lucide-react';
import { SERVICES_CONTENT, SITE_INFO, SLOT_LABELS } from '../../content/siteContent';
import { formatINR } from '../../utils/pricing';
import { buildUpiDeepLink, buildWhatsAppLink, UPI_ID, UPI_PAYEE_NAME } from '../../utils/validation';
import type {
  BookingFormState,
  BookingResponse,
  PaymentSubmitResponse,
  ServiceKey,
  TimeSlot,
} from '../../types/booking';

interface Step6PaymentProps {
  booking: BookingResponse;
  state: BookingFormState;
  utr: string;
  utrError: string | null;
  isSubmittingPayment: boolean;
  paymentSubmitError: string | null;
  confirmed: boolean;
  paymentResponse?: PaymentSubmitResponse | null;
  onChangeUtr: (val: string) => void;
  onConfirmPaid: () => void;
  onBookAnother: () => void;
}

export const Step6Payment: React.FC<Step6PaymentProps> = ({
  booking,
  state,
  utr,
  utrError,
  isSubmittingPayment,
  paymentSubmitError,
  confirmed,
  paymentResponse,
  onChangeUtr,
  onConfirmPaid,
  onBookAnother,
}) => {
  const [qrVisible, setQrVisible] = useState(true);
  const [copiedUpi, setCopiedUpi] = useState(false);

  const upiHref = buildUpiDeepLink(booking.amount, booking.ref);
  const serviceTitle = SERVICES_CONTENT[(state.service || 'land') as ServiceKey].title;

  const copyUpi = async () => {
    try {
      await navigator.clipboard.writeText(UPI_ID);
      setCopiedUpi(true);
      setTimeout(() => setCopiedUpi(false), 2000);
    } catch {
      // Clipboard may be restricted in some environments; user can still select text directly.
    }
  };

  if (confirmed) {
    const visitCity = state.city || state.area;
    const fullAddressLine = [state.address, state.localityArea, visitCity, state.pincode]
      .filter(Boolean)
      .join(', ');
    const emailNotified = paymentResponse?.mailNotified === true;
    const waText = `Hello NRI Mitra, I submitted UPI payment reference for booking ${booking.ref} (${serviceTitle}, ${visitCity} - ${state.pincode}, ${state.date}). UTR: ${utr.trim()}`;
    return (
      <div className="py-4">
        <div
          data-testid="assigning-helper-panel"
          className="rounded-xl border border-[#143D34]/25 bg-[#EDF4F0] p-6 sm:p-8"
        >
          <div className="flex items-start gap-3.5">
            <CheckCircle2 className="h-7 w-7 shrink-0 text-[#143D34]" aria-hidden="true" />
            <div>
              <p className="font-mono text-xs font-semibold uppercase tracking-wide text-[#143D34]">
                Payment verification pending
              </p>
              <h2 className="mt-1 font-display text-2xl font-semibold text-[#17211E]">
                UPI reference submitted — payment verification pending
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[#35443F]">
                Thank you, {state.name}. Your UPI reference (<span className="font-mono text-[#17211E]">{utr.trim()}</span>) has been recorded for {booking.ref}.{' '}
                {emailNotified
                  ? `A confirmation email has been sent to ${state.email} and our coordination desk (${SITE_INFO.email}).`
                  : `Your booking and UTR are saved securely (automatic email delivery is currently unavailable, so please share this reference on WhatsApp if needed).`}{' '}
                Once our coordinator verifies payment, we will assign a trained helper for {state.localityArea}, {visitCity} ({state.pincode}) and send your doorstep arrival code on WhatsApp.
              </p>
            </div>
          </div>

          <ol className="mt-6 grid gap-3 sm:grid-cols-3 text-xs">
            <li className="rounded-lg border border-[#143D34]/20 bg-white p-3.5">
              <p className="font-mono font-semibold text-[#143D34]">01 · Completed</p>
              <p className="mt-1 font-semibold text-[#17211E]">UTR reference recorded</p>
              <p className="mt-0.5 text-[#4B5954]">
                UTR <span className="font-mono text-[#17211E]">{utr.trim()}</span> submitted for review
              </p>
            </li>
            <li className="rounded-lg border-2 border-[#143D34] bg-white p-3.5">
              <p className="font-mono font-semibold text-[#143D34]">02 · Pending verification</p>
              <p className="mt-1 font-semibold text-[#17211E]">Verifying payment &amp; assigning helper</p>
              <p className="mt-0.5 text-[#4B5954]">
                Coordinator verifies UTR, then assigns helper in {visitCity} ({state.pincode})
              </p>
            </li>
            <li className="rounded-lg border border-[#DCE3DF] bg-[#FAF9F6] p-3.5">
              <p className="font-mono font-semibold text-[#4B5954]">03 · Next</p>
              <p className="mt-1 font-semibold text-[#17211E]">Arrival code on WhatsApp</p>
              <p className="mt-0.5 text-[#4B5954]">
                Doorstep verification code sent to you &amp; {state.familyName}
              </p>
            </li>
          </ol>

          <dl className="mt-5 grid gap-4 rounded-lg border border-[#DCE3DF] bg-white p-4 sm:grid-cols-2 text-sm">
            <div>
              <dt className="text-xs text-[#4B5954]">Booking reference</dt>
              <dd
                data-testid="confirmed-booking-ref"
                className="mt-0.5 font-mono text-base font-semibold text-[#143D34] tabular-nums"
              >
                {booking.ref}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#4B5954]">Amount submitted</dt>
              <dd className="mt-0.5 font-sans text-base font-bold text-[#17211E] tabular-nums">
                {formatINR(booking.amount)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#4B5954]">Booking &amp; payment status</dt>
              <dd className="mt-0.5 font-semibold text-[#7A4810]">
                Payment verification pending (helper assigned after verification)
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#4B5954]">Scheduled visit</dt>
              <dd className="mt-0.5 text-[#17211E]">
                {state.date} · {state.slot ? SLOT_LABELS[state.slot as TimeSlot] : ''}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs text-[#4B5954]">Service address</dt>
              <dd className="mt-0.5 text-[#17211E]">{fullAddressLine}</dd>
            </div>
          </dl>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <a
              href={buildWhatsAppLink(waText)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#143D34] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0F2F28]"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              <span>Message us on WhatsApp</span>
            </a>

            <button
              type="button"
              onClick={onBookAnother}
              className="inline-flex min-h-[44px] items-center rounded-lg border border-[#CBD5D0] bg-white px-5 py-2.5 text-sm font-medium text-[#17211E] hover:bg-[#F1F4F2]"
            >
              Make another booking
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <h2 className="font-display text-2xl font-semibold text-[#17211E]">
        6. Complete payment by UPI
      </h2>
      <p className="mt-1.5 text-sm text-[#4B5954]">
        Pay {formatINR(booking.amount)} using any UPI app, then enter your transaction ID below to confirm.
      </p>

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        {/* Left: Payment details & UPI app button */}
        <div className="space-y-5 lg:col-span-7">
          <div className="rounded-xl border border-[#DCE3DF] bg-[#FAF9F6] p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-[#E8EEEA] pb-4">
              <div>
                <p className="text-xs text-[#4B5954]">Booking reference</p>
                <p
                  data-testid="payment-booking-ref"
                  className="mt-0.5 font-mono text-lg font-semibold text-[#143D34] tabular-nums"
                >
                  {booking.ref}
                </p>
              </div>
              <div className="text-left sm:text-right">
                <p className="text-xs text-[#4B5954]">Amount due</p>
                <p
                  data-testid="payment-amount"
                  className="mt-0.5 font-sans text-2xl font-bold text-[#17211E] tabular-nums"
                >
                  {formatINR(booking.amount)}
                </p>
              </div>
            </div>

            {qrVisible && (
              <div className="mt-5 flex flex-col items-center rounded-lg border border-[#DCE3DF] bg-white p-4">
                <img
                  src="/phonepe-qr.png"
                  alt={`UPI QR code to pay ${formatINR(booking.amount)} to ${UPI_PAYEE_NAME}`}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  onError={() => setQrVisible(false)}
                  className="h-48 w-48 object-contain"
                />
                <p className="mt-2 text-xs text-[#4B5954]">
                  Scan with PhonePe, Google Pay, Paytm, or any UPI app
                </p>
              </div>
            )}

            <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-lg border border-[#DCE3DF] bg-white px-4 py-3">
              <div>
                <p className="text-xs text-[#4B5954]">UPI ID ({UPI_PAYEE_NAME})</p>
                <p className="mt-0.5 font-mono text-sm font-semibold text-[#17211E] whitespace-nowrap">
                  {UPI_ID}
                </p>
              </div>
              <button
                type="button"
                onClick={copyUpi}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#CBD5D0] bg-[#FAF9F6] px-3 py-1.5 text-xs font-medium text-[#17211E] hover:bg-[#F1F4F2]"
              >
                {copiedUpi ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#143D34]" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Copy UPI ID</span>
                  </>
                )}
              </button>
            </div>

            <div className="mt-4">
              <a
                href={upiHref}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-[#143D34] bg-white px-4 py-2.5 text-sm font-semibold text-[#143D34] transition-colors hover:bg-[#EDF4F0]"
              >
                <span>Pay with a UPI app</span>
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="rounded-xl border border-[#DCE3DF] bg-white p-5">
            <label htmlFor="upi-utr" className="block text-sm font-medium text-[#17211E]">
              UPI transaction ID / UTR <span className="text-[#B42318]">*</span>
            </label>
            <p className="mt-1 text-xs text-[#4B5954]">
              After paying, copy the 12-digit UTR or UPI transaction reference from your payment app and paste it here.
            </p>
            <input
              id="upi-utr"
              type="text"
              placeholder="e.g., 432918273645"
              value={utr}
              onChange={(e) => onChangeUtr(e.target.value)}
              aria-invalid={Boolean(utrError)}
              className="mt-2 block w-full rounded-lg border border-[#CBD5D0] bg-white px-3.5 py-2.5 font-mono text-sm text-[#17211E] placeholder:text-[#7A8882] focus:border-[#143D34] focus:outline-2 focus:outline-[#143D34]/20"
            />
            {utrError && <p className="mt-1.5 text-xs text-[#B42318]">{utrError}</p>}

            {paymentSubmitError && (
              <p role="alert" className="mt-3 rounded-lg border border-[#B42318]/25 bg-[#FEF3F2] px-3 py-2 text-xs text-[#B42318]">
                {paymentSubmitError}
              </p>
            )}

            <button
              type="button"
              onClick={onConfirmPaid}
              disabled={isSubmittingPayment}
              className="mt-4 inline-flex min-h-[44px] w-full items-center justify-center rounded-lg bg-[#143D34] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0F2F28] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmittingPayment ? 'Submitting payment ID...' : 'I have paid'}
            </button>
          </div>
        </div>

        {/* Right: 3 clear payment steps */}
        <aside className="h-fit rounded-xl border border-[#DCE3DF] bg-[#F1F4F2] p-5 lg:col-span-5">
          <h3 className="font-display text-lg font-semibold text-[#17211E]">
            Three simple steps to finish
          </h3>
          <ol className="mt-4 space-y-4 text-sm text-[#35443F]">
            <li className="flex gap-3">
              <span className="font-mono text-xs font-semibold text-[#143D34] pt-0.5 tabular-nums">01</span>
              <span>
                Open PhonePe, Google Pay, Paytm, or any UPI app using the button or scan the QR code / copy <span className="font-mono text-xs text-[#17211E] whitespace-nowrap">{UPI_ID}</span>.
              </span>
            </li>
            <li className="flex gap-3">
              <span className="font-mono text-xs font-semibold text-[#143D34] pt-0.5 tabular-nums">02</span>
              <span>
                Confirm the payee name is <strong className="font-semibold text-[#17211E]">{SITE_INFO.upiPayeeName}</strong> and the amount is <strong className="font-semibold text-[#17211E] tabular-nums whitespace-nowrap">{formatINR(booking.amount)}</strong>, with note <span className="font-mono text-xs whitespace-nowrap">{booking.ref}</span>.
              </span>
            </li>
            <li className="flex gap-3">
              <span className="font-mono text-xs font-semibold text-[#143D34] pt-0.5 tabular-nums">03</span>
              <span>
                Enter the UPI transaction ID (UTR) from your payment receipt and click <strong className="font-semibold text-[#17211E]">I have paid</strong>.
              </span>
            </li>
          </ol>
        </aside>
      </div>
    </div>
  );
};
