import React from 'react';
import { SITE_INFO } from '../../content/siteContent';
import type { AreaName, BookingFormState } from '../../types/booking';
import type { FieldErrors } from '../../utils/validation';

interface Step3ContactsProps {
  state: BookingFormState;
  errors: FieldErrors;
  onChangeField: <K extends keyof BookingFormState>(field: K, value: BookingFormState[K]) => void;
}

const inputBase =
  'mt-1.5 block w-full rounded-lg border border-[#CBD5D0] bg-white px-3.5 py-2.5 text-sm text-[#17211E] placeholder:text-[#7A8882] focus:border-[#143D34] focus:outline-2 focus:outline-[#143D34]/20';
const labelBase = 'block text-sm font-medium text-[#17211E]';

export const Step3Contacts: React.FC<Step3ContactsProps> = ({
  state,
  errors,
  onChangeField,
}) => {
  return (
    <div>
      <h2 className="font-display text-2xl font-semibold text-[#17211E]">
        3. Contact details
      </h2>
      <p className="mt-1.5 text-sm text-[#4B5954]">
        We message you abroad with updates and share the doorstep arrival code with your family in Telangana.
      </p>

      <div className="mt-6 space-y-8">
        {/* NRI Contact Section */}
        <div className="space-y-4">
          <h3 className="border-b border-[#E8EEEA] pb-2 font-sans text-sm font-semibold text-[#143D34]">
            Your details (abroad)
          </h3>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="nri-name" className={labelBase}>
                Your name <span className="text-[#B42318]">*</span>
              </label>
              <input
                id="nri-name"
                type="text"
                autoComplete="name"
                placeholder="e.g., Madhavi Reddy"
                value={state.name}
                onChange={(e) => onChangeField('name', e.target.value)}
                aria-invalid={Boolean(errors.name)}
                className={inputBase}
              />
              {errors.name && <p className="mt-1 text-xs text-[#B42318]">{errors.name}</p>}
            </div>

            <div>
              <label htmlFor="nri-phone" className={labelBase}>
                WhatsApp number with country code <span className="text-[#B42318]">*</span>
              </label>
              <input
                id="nri-phone"
                type="tel"
                autoComplete="tel"
                placeholder="e.g., +1 408 555 0142"
                value={state.phone}
                onChange={(e) => onChangeField('phone', e.target.value)}
                aria-invalid={Boolean(errors.phone)}
                className={inputBase}
              />
              {errors.phone && <p className="mt-1 text-xs text-[#B42318]">{errors.phone}</p>}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="nri-email" className={labelBase}>
                Email address <span className="text-[#B42318]">*</span>
              </label>
              <input
                id="nri-email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={state.email}
                onChange={(e) => onChangeField('email', e.target.value)}
                aria-invalid={Boolean(errors.email)}
                className={inputBase}
              />
              {errors.email && <p className="mt-1 text-xs text-[#B42318]">{errors.email}</p>}
            </div>

            <div>
              <label htmlFor="nri-country" className={labelBase}>
                Country <span className="text-[#B42318]">*</span>
              </label>
              <input
                id="nri-country"
                type="text"
                list="nri-countries-list"
                placeholder="e.g., United States, United Kingdom, UAE"
                value={state.country}
                onChange={(e) => onChangeField('country', e.target.value)}
                aria-invalid={Boolean(errors.country)}
                className={inputBase}
              />
              <datalist id="nri-countries-list">
                <option value="United States" />
                <option value="United Kingdom" />
                <option value="Canada" />
                <option value="Australia" />
                <option value="United Arab Emirates" />
                <option value="Singapore" />
                <option value="Germany" />
                <option value="India" />
              </datalist>
              {errors.country && <p className="mt-1 text-xs text-[#B42318]">{errors.country}</p>}
            </div>
          </div>
        </div>

        {/* Family / Local Contact Section */}
        <div className="space-y-4">
          <h3 className="border-b border-[#E8EEEA] pb-2 font-sans text-sm font-semibold text-[#143D34]">
            Family member &amp; location in Telangana
          </h3>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="family-name" className={labelBase}>
                Family member name <span className="text-[#B42318]">*</span>
              </label>
              <input
                id="family-name"
                type="text"
                placeholder="e.g., Satyanarayana Reddy"
                value={state.familyName}
                onChange={(e) => onChangeField('familyName', e.target.value)}
                aria-invalid={Boolean(errors.familyName)}
                className={inputBase}
              />
              {errors.familyName && <p className="mt-1 text-xs text-[#B42318]">{errors.familyName}</p>}
            </div>

            <div>
              <label htmlFor="family-phone" className={labelBase}>
                Family member phone <span className="text-[#B42318]">*</span>
              </label>
              <input
                id="family-phone"
                type="tel"
                placeholder="e.g., 9848012345"
                value={state.familyPhone}
                onChange={(e) => onChangeField('familyPhone', e.target.value)}
                aria-invalid={Boolean(errors.familyPhone)}
                className={inputBase}
              />
              {errors.familyPhone && <p className="mt-1 text-xs text-[#B42318]">{errors.familyPhone}</p>}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="family-city" className={labelBase}>
                City <span className="text-[#B42318]">*</span>
              </label>
              <select
                id="family-city"
                value={state.city || state.area}
                onChange={(e) => onChangeField('city', e.target.value as AreaName | '')}
                aria-invalid={Boolean(errors.city)}
                className={inputBase}
              >
                <option value="">Select city</option>
                {SITE_INFO.areas.map((cityOption) => (
                  <option key={cityOption} value={cityOption}>
                    {cityOption}
                  </option>
                ))}
              </select>
              {errors.city && <p className="mt-1 text-xs text-[#B42318]">{errors.city}</p>}
            </div>

            <div>
              <label htmlFor="family-locality" className={labelBase}>
                Area / Colony <span className="text-[#B42318]">*</span>
              </label>
              <input
                id="family-locality"
                type="text"
                placeholder="e.g., Wyra Road, Rotary Nagar"
                value={state.localityArea}
                onChange={(e) => onChangeField('localityArea', e.target.value)}
                aria-invalid={Boolean(errors.localityArea)}
                className={inputBase}
              />
              {errors.localityArea && (
                <p className="mt-1 text-xs text-[#B42318]">{errors.localityArea}</p>
              )}
            </div>

            <div>
              <label htmlFor="family-pincode" className={labelBase}>
                Pincode <span className="text-[#B42318]">*</span>
              </label>
              <input
                id="family-pincode"
                type="text"
                inputMode="numeric"
                maxLength={6}
                placeholder={
                  state.city === 'Kothagudem'
                    ? 'e.g., 507101'
                    : state.city === 'Palwancha'
                      ? 'e.g., 507115'
                      : 'e.g., 507001'
                }
                value={state.pincode}
                onChange={(e) =>
                  onChangeField('pincode', e.target.value.replace(/\D/g, '').slice(0, 6))
                }
                aria-invalid={Boolean(errors.pincode)}
                className={`${inputBase} font-mono tabular-nums`}
              />
              {errors.pincode && <p className="mt-1 text-xs text-[#B42318]">{errors.pincode}</p>}
            </div>
          </div>

          <div>
            <label htmlFor="family-address" className={labelBase}>
              House / Door No., Street &amp; Landmark <span className="text-[#B42318]">*</span>
            </label>
            <textarea
              id="family-address"
              rows={3}
              placeholder="e.g., H.No. 4-2-118, Near Old Bus Stand, opposite SBI"
              value={state.address}
              onChange={(e) => onChangeField('address', e.target.value)}
              aria-invalid={Boolean(errors.address)}
              className={inputBase}
            />
            {errors.address && <p className="mt-1 text-xs text-[#B42318]">{errors.address}</p>}
          </div>
        </div>
      </div>
    </div>
  );
};
