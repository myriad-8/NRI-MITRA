import React from 'react';
import { SERVICES_CONTENT } from '../../content/siteContent';
import { SERVICE_KEYS, formatINR } from '../../utils/pricing';
import type { PriceTable, ServiceKey } from '../../types/booking';
import type { FieldErrors } from '../../utils/validation';

interface Step1ServiceProps {
  selected: ServiceKey | '';
  prices: PriceTable;
  errors: FieldErrors;
  onSelect: (service: ServiceKey) => void;
}

export const Step1Service: React.FC<Step1ServiceProps> = ({
  selected,
  prices,
  errors,
  onSelect,
}) => {
  return (
    <div>
      <h2 className="font-display text-2xl font-semibold text-[#17211E]">
        1. Choose the service you need
      </h2>
      <p className="mt-1.5 text-sm text-[#4B5954]">
        Select one service below. You can share specific instructions in the next step.
      </p>

      {errors.service && (
        <p role="alert" className="mt-4 rounded-lg border border-[#B42318]/25 bg-[#FEF3F2] px-3.5 py-2.5 text-sm text-[#B42318]">
          {errors.service}
        </p>
      )}

      <fieldset className="mt-6 space-y-3">
        <legend className="sr-only">Available NRI Mitra services</legend>
        {SERVICE_KEYS.map((key) => {
          const item = SERVICES_CONTENT[key];
          const rule = prices[key];
          const isChecked = selected === key;

          return (
            <label
              key={key}
              className={`flex cursor-pointer items-start justify-between gap-4 rounded-xl border p-4 transition-colors ${
                isChecked
                  ? 'border-[#143D34] bg-[#EDF4F0]'
                  : 'border-[#DCE3DF] bg-white hover:border-[#9EB3AA]'
              }`}
            >
              <div className="flex items-start gap-3">
                <input
                  type="radio"
                  name="booking-service"
                  value={key}
                  checked={isChecked}
                  onChange={() => onSelect(key)}
                  className="mt-1 h-4 w-4 accent-[#143D34]"
                />
                <div>
                  <span className="block text-base font-semibold text-[#17211E]">{item.title}</span>
                  <span className="mt-1 block text-sm text-[#4B5954]">{item.tagline}</span>
                </div>
              </div>
              <div className="shrink-0 text-right">
                <span className="block font-mono text-sm font-medium text-[#143D34] tabular-nums">
                  From {formatINR(rule.base)}
                </span>
                <span className="mt-0.5 block text-xs text-[#4B5954] tabular-nums">
                  Includes {rule.inc} hrs
                </span>
              </div>
            </label>
          );
        })}
      </fieldset>
    </div>
  );
};
