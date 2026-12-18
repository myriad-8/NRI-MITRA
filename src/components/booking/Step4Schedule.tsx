import React from 'react';
import { Minus, Plus } from 'lucide-react';
import { SERVICES_CONTENT, SITE_INFO, SLOT_LABELS } from '../../content/siteContent';
import { calculateBookingPrice, formatINR } from '../../utils/pricing';
import { getTodayLocalISO } from '../../utils/validation';
import type { BookingFormState, PriceTable, ServiceKey, TimeSlot } from '../../types/booking';
import type { FieldErrors } from '../../utils/validation';

interface Step4ScheduleProps {
  state: BookingFormState;
  prices: PriceTable;
  errors: FieldErrors;
  onChangeField: <K extends keyof BookingFormState>(field: K, value: BookingFormState[K]) => void;
}

const labelBase = 'block text-sm font-medium text-[#17211E]';

export const Step4Schedule: React.FC<Step4ScheduleProps> = ({
  state,
  prices,
  errors,
  onChangeField,
}) => {
  const serviceKey = (state.service || 'land') as ServiceKey;
  const rule = prices[serviceKey];
  const breakdown = calculateBookingPrice(rule, state.hours, state.urgency === 'urgent');
  const todayIso = getTodayLocalISO();

  return (
    <div>
      <h2 className="font-display text-2xl font-semibold text-[#17211E]">
        4. Choose schedule &amp; hours
      </h2>
      <p className="mt-1.5 text-sm text-[#4B5954]">
        Select your date, time slot, and duration (1 to 8 hours). Your price updates live as you adjust hours or urgency.
      </p>

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-7">
          <div>
            <label htmlFor="schedule-date" className={labelBase}>
              Preferred date (IST) <span className="text-[#B42318]">*</span>
            </label>
            <input
              id="schedule-date"
              type="date"
              min={todayIso}
              value={state.date}
              onChange={(e) => onChangeField('date', e.target.value)}
              aria-invalid={Boolean(errors.date)}
              className="mt-1.5 block w-full rounded-lg border border-[#CBD5D0] bg-white px-3.5 py-2.5 text-sm text-[#17211E] focus:border-[#143D34] focus:outline-2 focus:outline-[#143D34]/20"
            />
            {errors.date && <p className="mt-1 text-xs text-[#B42318]">{errors.date}</p>}
          </div>

          <fieldset>
            <legend className={labelBase}>
              Time slot <span className="text-[#B42318]">*</span>
            </legend>
            <div className="mt-2 space-y-2">
              {(['morning', 'afternoon', 'evening'] as TimeSlot[]).map((slotKey) => {
                const active = state.slot === slotKey;
                return (
                  <label
                    key={slotKey}
                    className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3.5 py-2.5 text-sm transition-colors ${
                      active
                        ? 'border-[#143D34] bg-[#EDF4F0] font-medium text-[#17211E]'
                        : 'border-[#DCE3DF] bg-white text-[#35443F] hover:border-[#9EB3AA]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="booking-slot"
                      value={slotKey}
                      checked={active}
                      onChange={() => onChangeField('slot', slotKey)}
                      className="h-4 w-4 accent-[#143D34]"
                    />
                    <span>{SLOT_LABELS[slotKey]}</span>
                  </label>
                );
              })}
            </div>
            {errors.slot && <p className="mt-1 text-xs text-[#B42318]">{errors.slot}</p>}
          </fieldset>

          <div>
            <label htmlFor="booking-hours-input" className={labelBase}>
              How many hours (1 to 8) <span className="text-[#B42318]">*</span>
            </label>
            <div className="mt-2 flex items-center gap-3">
              <button
                type="button"
                aria-label="Decrease hours"
                onClick={() => onChangeField('hours', Math.max(1, state.hours - 1))}
                disabled={state.hours <= 1}
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#CBD5D0] bg-white text-[#17211E] hover:bg-[#F1F4F2] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Minus className="h-4 w-4" aria-hidden="true" />
              </button>

              <select
                id="booking-hours-input"
                value={state.hours}
                onChange={(e) => onChangeField('hours', Number(e.target.value))}
                className="h-10 rounded-lg border border-[#CBD5D0] bg-white px-4 text-sm font-medium text-[#17211E] tabular-nums"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((h) => (
                  <option key={h} value={h}>
                    {h} {h === 1 ? 'hour' : 'hours'}
                  </option>
                ))}
              </select>

              <button
                type="button"
                aria-label="Increase hours"
                onClick={() => onChangeField('hours', Math.min(8, state.hours + 1))}
                disabled={state.hours >= 8}
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#CBD5D0] bg-white text-[#17211E] hover:bg-[#F1F4F2] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            {errors.hours && <p className="mt-1 text-xs text-[#B42318]">{errors.hours}</p>}
          </div>

          <fieldset>
            <legend className={labelBase}>Urgency</legend>
            <div className="mt-2 grid gap-2.5 sm:grid-cols-2">
              <label
                className={`flex cursor-pointer items-start gap-2.5 rounded-lg border p-3 text-sm ${
                  state.urgency === 'standard'
                    ? 'border-[#143D34] bg-[#EDF4F0]'
                    : 'border-[#DCE3DF] bg-white'
                }`}
              >
                <input
                  type="radio"
                  name="booking-urgency"
                  value="standard"
                  checked={state.urgency === 'standard'}
                  onChange={() => onChangeField('urgency', 'standard')}
                  className="mt-0.5 h-4 w-4 accent-[#143D34]"
                />
                <div>
                  <span className="block font-medium text-[#17211E]">Standard</span>
                  <span className="block text-xs text-[#4B5954]">Regular fixed pricing</span>
                </div>
              </label>

              <label
                className={`flex cursor-pointer items-start gap-2.5 rounded-lg border p-3 text-sm ${
                  state.urgency === 'urgent'
                    ? 'border-[#143D34] bg-[#EDF4F0]'
                    : 'border-[#DCE3DF] bg-white'
                }`}
              >
                <input
                  type="radio"
                  name="booking-urgency"
                  value="urgent"
                  checked={state.urgency === 'urgent'}
                  onChange={() => onChangeField('urgency', 'urgent')}
                  className="mt-0.5 h-4 w-4 accent-[#143D34]"
                />
                <div>
                  <span className="block font-medium text-[#17211E]">Urgent (+20%)</span>
                  <span className="block text-xs text-[#4B5954]">Priority helper dispatch</span>
                </div>
              </label>
            </div>
          </fieldset>

          <div>
            <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-[#DCE3DF] bg-[#FAF9F6] p-3.5 text-xs leading-relaxed text-[#35443F]">
              <input
                type="checkbox"
                checked={state.consent}
                onChange={(e) => onChangeField('consent', e.target.checked)}
                aria-invalid={Boolean(errors.consent)}
                className="mt-0.5 h-4 w-4 shrink-0 accent-[#143D34]"
              />
              <span>
                I confirm the booking details are accurate and understand that official government fees, hospital bills, and courier charges are extra at actuals, and extra hours require my approval first.
              </span>
            </label>
            {errors.consent && <p className="mt-1 text-xs text-[#B42318]">{errors.consent}</p>}
          </div>
        </div>

        {/* Live Price Box */}
        <aside
          aria-live="polite"
          data-testid="live-price-box"
          className="h-fit rounded-xl border border-[#DCE3DF] bg-[#F1F4F2] p-5 lg:col-span-5"
        >
          <p className="text-xs font-medium text-[#4B5954]">Live price summary</p>
          <h3 className="mt-1 font-display text-lg font-semibold text-[#17211E]">
            {SERVICES_CONTENT[serviceKey].title}
          </h3>

          <dl className="mt-4 space-y-2.5 border-t border-[#DCE3DF] pt-4 text-sm">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[#4B5954]">
                Base fee (up to {breakdown.includedHours} hrs)
              </dt>
              <dd className="font-semibold text-[#17211E] tabular-nums">
                {formatINR(breakdown.base)}
              </dd>
            </div>

            <div className="flex items-center justify-between gap-2">
              <dt className="text-[#4B5954]">
                Extra hours ({breakdown.extraHours} &times; {formatINR(breakdown.extraRate)})
              </dt>
              <dd className="font-semibold text-[#17211E] tabular-nums">
                {formatINR(breakdown.extraCost)}
              </dd>
            </div>

            {state.urgency === 'urgent' && (
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[#4B5954]">Urgent coordination (+20%)</dt>
                <dd className="font-semibold text-[#17211E] tabular-nums">
                  {formatINR(breakdown.urgentSurcharge)}
                </dd>
              </div>
            )}

            <div className="flex items-center justify-between gap-2 border-t border-[#DCE3DF] pt-3">
              <dt className="text-base font-semibold text-[#17211E]">Total payable</dt>
              <dd
                data-testid="live-price-total"
                className="text-xl font-bold text-[#143D34] tabular-nums"
              >
                {formatINR(breakdown.total)}
              </dd>
            </div>
          </dl>

          <ul className="mt-4 space-y-1.5 border-t border-[#DCE3DF] pt-3 text-xs leading-relaxed text-[#4B5954]">
            {SITE_INFO.pricingFootnotes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        </aside>
      </div>
    </div>
  );
};
