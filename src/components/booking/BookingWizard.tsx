import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { createBooking, fetchPrices, submitPaymentUtr } from '../../utils/api';
import { DEFAULT_PRICES } from '../../utils/pricing';
import {
  buildBookingPayload,
  validateStep1,
  validateStep2,
  validateStep3,
  validateStep4,
  validateUtr,
  type FieldErrors,
} from '../../utils/validation';
import type {
  BookingFormState,
  BookingResponse,
  PaymentSubmitResponse,
  PriceTable,
  ServiceKey,
} from '../../types/booking';
import { Step1Service } from './Step1Service';
import { Step2Details } from './Step2Details';
import { Step3Contacts } from './Step3Contacts';
import { Step4Schedule } from './Step4Schedule';
import { Step5Review } from './Step5Review';
import { Step6Payment } from './Step6Payment';

interface BookingWizardProps {
  initialService?: ServiceKey | '';
}

const STEP_LABELS = [
  'Service',
  'Details',
  'Contacts',
  'Schedule',
  'Review',
  'Payment',
] as const;

function createInitialState(initialService: ServiceKey | '' = ''): BookingFormState {
  return {
    service: initialService,
    land: {
      propertyType: '',
      surveyOrPlotNumber: '',
      approximateSize: '',
      checks: [],
      frequency: '',
    },
    gov: {
      documentNeeded: '',
      forWhom: '',
      documentsAvailable: '',
    },
    med: {
      helpType: '',
      patientAge: '',
      mobility: '',
      facilityName: '',
    },
    visa: {
      documentNeeded: '',
      stage: '',
      courierNeeded: '',
    },
    spec: {
      taskDescription: '',
    },
    anythingElse: '',
    name: '',
    phone: '',
    email: '',
    country: '',
    familyName: '',
    familyPhone: '',
    area: '',
    city: '',
    localityArea: '',
    pincode: '',
    address: '',
    date: '',
    slot: '',
    hours: 2,
    urgency: 'standard',
    consent: false,
  };
}

export const BookingWizard: React.FC<BookingWizardProps> = ({ initialService = '' }) => {
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5 | 6>(1);
  const [state, setState] = useState<BookingFormState>(() => createInitialState(initialService));
  const [errors, setErrors] = useState<FieldErrors>({});
  const [prices, setPrices] = useState<PriceTable>(DEFAULT_PRICES);
  const [pricesLoading, setPricesLoading] = useState(true);

  const [bookingAttemptKey, setBookingAttemptKey] = useState<string>(() =>
    `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
  );
  const [isSubmittingBooking, setIsSubmittingBooking] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [createdBooking, setCreatedBooking] = useState<BookingResponse | null>(null);

  const [utr, setUtr] = useState('');
  const [utrError, setUtrError] = useState<string | null>(null);
  const [isSubmittingPayment, setIsSubmittingPayment] = useState(false);
  const [paymentSubmitError, setPaymentSubmitError] = useState<string | null>(null);
  const [paymentConfirmed, setPaymentConfirmed] = useState(false);
  const [paymentResponse, setPaymentResponse] = useState<PaymentSubmitResponse | null>(null);

  useEffect(() => {
    let active = true;
    fetchPrices()
      .then(({ prices: loaded }) => {
        if (active) setPrices(loaded);
      })
      .finally(() => {
        if (active) setPricesLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (initialService && !createdBooking) {
      setState((prev) => ({
        ...prev,
        service: initialService,
        hours: DEFAULT_PRICES[initialService].inc,
      }));
    }
  }, [initialService, createdBooking]);

  const handleSelectService = (service: ServiceKey) => {
    setState((prev) => ({
      ...prev,
      service,
      hours: prices[service]?.inc ?? DEFAULT_PRICES[service].inc,
    }));
    setErrors({});
  };

  const handleNext = () => {
    let nextErrors: FieldErrors = {};
    if (step === 1) nextErrors = validateStep1(state);
    if (step === 2) nextErrors = validateStep2(state);
    if (step === 3) nextErrors = validateStep3(state);
    if (step === 4) nextErrors = validateStep4(state);

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setStep((prev) => (prev < 5 ? ((prev + 1) as 1 | 2 | 3 | 4 | 5) : prev));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBack = () => {
    setErrors({});
    setBookingError(null);
    setStep((prev) => (prev > 1 ? ((prev - 1) as 1 | 2 | 3 | 4 | 5) : prev));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleContinueToPayment = async () => {
    if (isSubmittingBooking) return;
    setIsSubmittingBooking(true);
    setBookingError(null);

    try {
      const payload = buildBookingPayload(state);
      const result = await createBooking(payload, prices, bookingAttemptKey);
      setCreatedBooking(result);
      setStep(6);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setBookingError(err instanceof Error ? err.message : 'Unable to create booking.');
    } finally {
      setIsSubmittingBooking(false);
    }
  };

  const handleConfirmPaid = async () => {
    if (!createdBooking || isSubmittingPayment) return;
    const validationError = validateUtr(utr);
    if (validationError) {
      setUtrError(validationError);
      return;
    }

    setUtrError(null);
    setPaymentSubmitError(null);
    setIsSubmittingPayment(true);

    try {
      const paymentRes = await submitPaymentUtr(createdBooking.ref, utr.trim());
      setPaymentResponse(paymentRes);
      setPaymentConfirmed(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setPaymentSubmitError(
        err instanceof Error ? err.message : 'Could not verify payment reference. Please try again.',
      );
    } finally {
      setIsSubmittingPayment(false);
    }
  };

  const handleReset = () => {
    setState(createInitialState(''));
    setErrors({});
    setCreatedBooking(null);
    setBookingAttemptKey(`${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`);
    setUtr('');
    setUtrError(null);
    setPaymentSubmitError(null);
    setPaymentConfirmed(false);
    setPaymentResponse(null);
    setStep(1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const progressPct = Math.round((step / 6) * 100);

  return (
    <div className="rounded-2xl border border-[#DCE3DF] bg-white p-5 sm:p-8">
      {/* Progress Bar */}
      <div className="border-b border-[#E8EEEA] pb-6">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-[#4B5954]">
          <span className="tabular-nums">Step {step} of 6 · {STEP_LABELS[step - 1]}</span>
          {pricesLoading ? (
            <span>Loading latest rates...</span>
          ) : (
            <span className="tabular-nums">{progressPct}% complete</span>
          )}
        </div>

        <div
          className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#E8EEEA]"
          role="progressbar"
          aria-valuenow={step}
          aria-valuemin={1}
          aria-valuemax={6}
          aria-label={`Booking progress: step ${step} of 6`}
        >
          <div
            className="h-full rounded-full bg-[#143D34] transition-all duration-200"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <ol className="mt-4 hidden grid-cols-6 gap-2 sm:grid">
          {STEP_LABELS.map((label, idx) => {
            const num = (idx + 1) as 1 | 2 | 3 | 4 | 5 | 6;
            const active = num === step;
            const done = num < step || (num === 6 && paymentConfirmed);
            return (
              <li
                key={label}
                className={`text-xs ${
                  active
                    ? 'font-semibold text-[#143D34]'
                    : done
                      ? 'font-medium text-[#35443F]'
                      : 'text-[#7A8882]'
                }`}
              >
                <span className="font-mono tabular-nums">0{num}.</span> {label}
              </li>
            );
          })}
        </ol>
      </div>

      {/* Active Step Content */}
      <div className="mt-6">
        {step === 1 && (
          <Step1Service
            selected={state.service}
            prices={prices}
            errors={errors}
            onSelect={handleSelectService}
          />
        )}

        {step === 2 && (
          <Step2Details
            state={state}
            errors={errors}
            onChangeLand={(patch) => setState((prev) => ({ ...prev, land: { ...prev.land, ...patch } }))}
            onChangeGov={(patch) => setState((prev) => ({ ...prev, gov: { ...prev.gov, ...patch } }))}
            onChangeMed={(patch) => setState((prev) => ({ ...prev, med: { ...prev.med, ...patch } }))}
            onChangeVisa={(patch) => setState((prev) => ({ ...prev, visa: { ...prev.visa, ...patch } }))}
            onChangeSpec={(patch) => setState((prev) => ({ ...prev, spec: { ...prev.spec, ...patch } }))}
            onChangeAnythingElse={(val) => setState((prev) => ({ ...prev, anythingElse: val }))}
          />
        )}

        {step === 3 && (
          <Step3Contacts
            state={state}
            errors={errors}
            onChangeField={(field, val) =>
              setState((prev) => ({
                ...prev,
                [field]: val,
                ...(field === 'city' ? { area: val as BookingFormState['area'] } : {}),
              }))
            }
          />
        )}

        {step === 4 && (
          <Step4Schedule
            state={state}
            prices={prices}
            errors={errors}
            onChangeField={(field, val) => setState((prev) => ({ ...prev, [field]: val }))}
          />
        )}

        {step === 5 && (
          <Step5Review
            state={state}
            prices={prices}
            isSubmitting={isSubmittingBooking}
            submitError={bookingError}
            onEditStep={(target) => {
              setErrors({});
              setStep(target);
            }}
            onContinueToPayment={handleContinueToPayment}
          />
        )}

        {step === 6 && createdBooking && (
          <Step6Payment
            booking={createdBooking}
            state={state}
            utr={utr}
            utrError={utrError}
            isSubmittingPayment={isSubmittingPayment}
            paymentSubmitError={paymentSubmitError}
            confirmed={paymentConfirmed}
            paymentResponse={paymentResponse}
            onChangeUtr={(val) => {
              setUtr(val);
              if (utrError) setUtrError(null);
            }}
            onConfirmPaid={handleConfirmPaid}
            onBookAnother={handleReset}
          />
        )}
      </div>

      {/* Navigation Footer for Steps 1-5 */}
      {step < 6 && (
        <div className="mt-8 flex items-center justify-between border-t border-[#E8EEEA] pt-5">
          {step > 1 ? (
            <button
              type="button"
              onClick={handleBack}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[#CBD5D0] bg-white px-4 py-2 text-sm font-medium text-[#17211E] hover:bg-[#F1F4F2]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Back</span>
            </button>
          ) : (
            <div />
          )}

          {step < 5 && (
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#143D34] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0F2F28]"
            >
              <span>Continue</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      )}
    </div>
  );
};
