import React from 'react';
import type { BookingFormState } from '../../types/booking';
import type { FieldErrors } from '../../utils/validation';

interface Step2DetailsProps {
  state: BookingFormState;
  errors: FieldErrors;
  onChangeLand: (patch: Partial<BookingFormState['land']>) => void;
  onChangeGov: (patch: Partial<BookingFormState['gov']>) => void;
  onChangeMed: (patch: Partial<BookingFormState['med']>) => void;
  onChangeVisa: (patch: Partial<BookingFormState['visa']>) => void;
  onChangeSpec: (patch: Partial<BookingFormState['spec']>) => void;
  onChangeAnythingElse: (val: string) => void;
}

const inputBase =
  'mt-1.5 block w-full rounded-lg border border-[#CBD5D0] bg-white px-3.5 py-2.5 text-sm text-[#17211E] placeholder:text-[#7A8882] focus:border-[#143D34] focus:outline-2 focus:outline-[#143D34]/20';
const labelBase = 'block text-sm font-medium text-[#17211E]';

const LAND_CHECKS = ['Boundary', 'Encroachment', 'Tax status', 'Photos and video'];

export const Step2Details: React.FC<Step2DetailsProps> = ({
  state,
  errors,
  onChangeLand,
  onChangeGov,
  onChangeMed,
  onChangeVisa,
  onChangeSpec,
  onChangeAnythingElse,
}) => {
  const toggleLandCheck = (item: string) => {
    const exists = state.land.checks.includes(item);
    const next = exists
      ? state.land.checks.filter((c) => c !== item)
      : [...state.land.checks, item];
    onChangeLand({ checks: next });
  };

  return (
    <div>
      <h2 className="font-display text-2xl font-semibold text-[#17211E]">
        2. Share task details
      </h2>
      <p className="mt-1.5 text-sm text-[#4B5954]">
        Clear details help our local helper come prepared and use your booked hours effectively.
      </p>

      <div className="mt-6 space-y-5">
        {state.service === 'land' && (
          <>
            <div>
              <label htmlFor="land-property-type" className={labelBase}>
                Property type <span className="text-[#B42318]">*</span>
              </label>
              <select
                id="land-property-type"
                value={state.land.propertyType}
                onChange={(e) => onChangeLand({ propertyType: e.target.value })}
                aria-invalid={Boolean(errors['land.propertyType'])}
                className={inputBase}
              >
                <option value="">Select property type</option>
                <option value="Residential plot">Residential plot</option>
                <option value="Agricultural land">Agricultural land</option>
                <option value="Independent house">Independent house</option>
                <option value="Apartment">Apartment</option>
                <option value="Commercial plot">Commercial plot</option>
              </select>
              {errors['land.propertyType'] && (
                <p className="mt-1 text-xs text-[#B42318]">{errors['land.propertyType']}</p>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="land-survey" className={labelBase}>
                  Survey or plot number <span className="text-[#B42318]">*</span>
                </label>
                <input
                  id="land-survey"
                  type="text"
                  placeholder="e.g., Survey 184/A or Plot 42"
                  value={state.land.surveyOrPlotNumber}
                  onChange={(e) => onChangeLand({ surveyOrPlotNumber: e.target.value })}
                  aria-invalid={Boolean(errors['land.surveyOrPlotNumber'])}
                  className={inputBase}
                />
                {errors['land.surveyOrPlotNumber'] && (
                  <p className="mt-1 text-xs text-[#B42318]">{errors['land.surveyOrPlotNumber']}</p>
                )}
              </div>

              <div>
                <label htmlFor="land-size" className={labelBase}>
                  Approximate size <span className="text-[#B42318]">*</span>
                </label>
                <input
                  id="land-size"
                  type="text"
                  placeholder="e.g., 240 sq yds or 2 acres"
                  value={state.land.approximateSize}
                  onChange={(e) => onChangeLand({ approximateSize: e.target.value })}
                  aria-invalid={Boolean(errors['land.approximateSize'])}
                  className={inputBase}
                />
                {errors['land.approximateSize'] && (
                  <p className="mt-1 text-xs text-[#B42318]">{errors['land.approximateSize']}</p>
                )}
              </div>
            </div>

            <fieldset>
              <legend className={labelBase}>
                What to check <span className="text-[#B42318]">*</span>
              </legend>
              <div className="mt-2 grid gap-2.5 sm:grid-cols-2">
                {LAND_CHECKS.map((item) => {
                  const checked = state.land.checks.includes(item);
                  return (
                    <label
                      key={item}
                      className={`flex cursor-pointer items-center gap-2.5 rounded-lg border px-3.5 py-2.5 text-sm transition-colors ${
                        checked
                          ? 'border-[#143D34] bg-[#EDF4F0] text-[#17211E]'
                          : 'border-[#DCE3DF] bg-white text-[#35443F]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleLandCheck(item)}
                        className="h-4 w-4 accent-[#143D34]"
                      />
                      <span>{item}</span>
                    </label>
                  );
                })}
              </div>
              {errors['land.checks'] && (
                <p className="mt-1 text-xs text-[#B42318]">{errors['land.checks']}</p>
              )}
            </fieldset>

            <div>
              <label htmlFor="land-frequency" className={labelBase}>
                How often <span className="text-[#B42318]">*</span>
              </label>
              <select
                id="land-frequency"
                value={state.land.frequency}
                onChange={(e) => onChangeLand({ frequency: e.target.value })}
                aria-invalid={Boolean(errors['land.frequency'])}
                className={inputBase}
              >
                <option value="">Select frequency</option>
                <option value="One-time check">One-time check</option>
                <option value="Monthly">Monthly</option>
                <option value="Quarterly">Quarterly</option>
              </select>
              {errors['land.frequency'] && (
                <p className="mt-1 text-xs text-[#B42318]">{errors['land.frequency']}</p>
              )}
            </div>
          </>
        )}

        {state.service === 'gov' && (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="gov-needed" className={labelBase}>
                  What is needed <span className="text-[#B42318]">*</span>
                </label>
                <select
                  id="gov-needed"
                  value={state.gov.documentNeeded}
                  onChange={(e) => onChangeGov({ documentNeeded: e.target.value })}
                  aria-invalid={Boolean(errors['gov.documentNeeded'])}
                  className={inputBase}
                >
                  <option value="">Select document or work</option>
                  <option value="Income certificate">Income certificate</option>
                  <option value="Caste certificate">Caste certificate</option>
                  <option value="Residence certificate">Residence certificate</option>
                  <option value="Birth or death certificate">Birth or death certificate</option>
                  <option value="Mutation">Mutation</option>
                  <option value="Pension">Pension</option>
                  <option value="Aadhaar update">Aadhaar update</option>
                  <option value="Other">Other</option>
                </select>
                {errors['gov.documentNeeded'] && (
                  <p className="mt-1 text-xs text-[#B42318]">{errors['gov.documentNeeded']}</p>
                )}
              </div>

              <div>
                <label htmlFor="gov-whom" className={labelBase}>
                  Who it is for <span className="text-[#B42318]">*</span>
                </label>
                <select
                  id="gov-whom"
                  value={state.gov.forWhom}
                  onChange={(e) => onChangeGov({ forWhom: e.target.value })}
                  aria-invalid={Boolean(errors['gov.forWhom'])}
                  className={inputBase}
                >
                  <option value="">Select person</option>
                  <option value="Mother">Mother</option>
                  <option value="Father">Father</option>
                  <option value="Both parents">Both parents</option>
                  <option value="Self">Self</option>
                  <option value="Other family member">Other family member</option>
                </select>
                {errors['gov.forWhom'] && (
                  <p className="mt-1 text-xs text-[#B42318]">{errors['gov.forWhom']}</p>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="gov-docs" className={labelBase}>
                Documents available <span className="text-[#B42318]">*</span>
              </label>
              <textarea
                id="gov-docs"
                rows={3}
                placeholder="List what your family currently has at home (e.g., Aadhaar, ration card, old tax receipt, passbook)."
                value={state.gov.documentsAvailable}
                onChange={(e) => onChangeGov({ documentsAvailable: e.target.value })}
                aria-invalid={Boolean(errors['gov.documentsAvailable'])}
                className={inputBase}
              />
              {errors['gov.documentsAvailable'] && (
                <p className="mt-1 text-xs text-[#B42318]">{errors['gov.documentsAvailable']}</p>
              )}
            </div>
          </>
        )}

        {state.service === 'med' && (
          <>
            <div className="rounded-lg border border-[#D9822B]/30 bg-[#FEF8F0] px-4 py-3 text-xs leading-relaxed text-[#5C3A14]">
              NRI Mitra is not a medical provider and does not give medical advice. Helpers assist with non-clinical accompaniment, queues, lab runs, and medicine pickup.
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="med-type" className={labelBase}>
                  Type of help <span className="text-[#B42318]">*</span>
                </label>
                <select
                  id="med-type"
                  value={state.med.helpType}
                  onChange={(e) => onChangeMed({ helpType: e.target.value })}
                  aria-invalid={Boolean(errors['med.helpType'])}
                  className={inputBase}
                >
                  <option value="">Select type of help</option>
                  <option value="Hospital visit">Hospital visit</option>
                  <option value="Lab tests">Lab tests</option>
                  <option value="Medicine delivery">Medicine delivery</option>
                  <option value="Companion">Companion</option>
                </select>
                {errors['med.helpType'] && (
                  <p className="mt-1 text-xs text-[#B42318]">{errors['med.helpType']}</p>
                )}
              </div>

              <div>
                <label htmlFor="med-age" className={labelBase}>
                  Patient age <span className="text-[#B42318]">*</span>
                </label>
                <input
                  id="med-age"
                  type="number"
                  min={1}
                  max={115}
                  placeholder="e.g., 70"
                  value={state.med.patientAge}
                  onChange={(e) => onChangeMed({ patientAge: e.target.value })}
                  aria-invalid={Boolean(errors['med.patientAge'])}
                  className={inputBase}
                />
                {errors['med.patientAge'] && (
                  <p className="mt-1 text-xs text-[#B42318]">{errors['med.patientAge']}</p>
                )}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="med-mobility" className={labelBase}>
                  Mobility <span className="text-[#B42318]">*</span>
                </label>
                <select
                  id="med-mobility"
                  value={state.med.mobility}
                  onChange={(e) => onChangeMed({ mobility: e.target.value })}
                  aria-invalid={Boolean(errors['med.mobility'])}
                  className={inputBase}
                >
                  <option value="">Select mobility</option>
                  <option value="Walks independently">Walks independently</option>
                  <option value="Needs light walking support">Needs light walking support</option>
                  <option value="Wheelchair assistance needed">Wheelchair assistance needed</option>
                </select>
                {errors['med.mobility'] && (
                  <p className="mt-1 text-xs text-[#B42318]">{errors['med.mobility']}</p>
                )}
              </div>

              <div>
                <label htmlFor="med-facility" className={labelBase}>
                  Hospital or lab name <span className="text-[#B42318]">*</span>
                </label>
                <input
                  id="med-facility"
                  type="text"
                  placeholder="e.g., Mamata Hospital or Vijaya Diagnostics"
                  value={state.med.facilityName}
                  onChange={(e) => onChangeMed({ facilityName: e.target.value })}
                  aria-invalid={Boolean(errors['med.facilityName'])}
                  className={inputBase}
                />
                {errors['med.facilityName'] && (
                  <p className="mt-1 text-xs text-[#B42318]">{errors['med.facilityName']}</p>
                )}
              </div>
            </div>
          </>
        )}

        {state.service === 'visa' && (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="visa-needed" className={labelBase}>
                  What is needed <span className="text-[#B42318]">*</span>
                </label>
                <select
                  id="visa-needed"
                  value={state.visa.documentNeeded}
                  onChange={(e) => onChangeVisa({ documentNeeded: e.target.value })}
                  aria-invalid={Boolean(errors['visa.documentNeeded'])}
                  className={inputBase}
                >
                  <option value="">Select service needed</option>
                  <option value="Passport renewal">Passport renewal</option>
                  <option value="OCI">OCI</option>
                  <option value="PCC">PCC</option>
                  <option value="Attestation">Attestation</option>
                  <option value="Other">Other</option>
                </select>
                {errors['visa.documentNeeded'] && (
                  <p className="mt-1 text-xs text-[#B42318]">{errors['visa.documentNeeded']}</p>
                )}
              </div>

              <div>
                <label htmlFor="visa-stage" className={labelBase}>
                  Current stage <span className="text-[#B42318]">*</span>
                </label>
                <select
                  id="visa-stage"
                  value={state.visa.stage}
                  onChange={(e) => onChangeVisa({ stage: e.target.value })}
                  aria-invalid={Boolean(errors['visa.stage'])}
                  className={inputBase}
                >
                  <option value="">Select stage</option>
                  <option value="Not started yet">Not started yet</option>
                  <option value="Preparing documents">Preparing documents</option>
                  <option value="Appointment booked">Appointment booked</option>
                  <option value="Follow-up or collection">Follow-up or collection</option>
                </select>
                {errors['visa.stage'] && (
                  <p className="mt-1 text-xs text-[#B42318]">{errors['visa.stage']}</p>
                )}
              </div>
            </div>

            <fieldset>
              <legend className={labelBase}>
                Courier needed <span className="text-[#B42318]">*</span>
              </legend>
              <div className="mt-2 flex gap-4">
                {(['Yes', 'No'] as const).map((choice) => (
                  <label
                    key={choice}
                    className={`flex cursor-pointer items-center gap-2 rounded-lg border px-4 py-2.5 text-sm ${
                      state.visa.courierNeeded === choice
                        ? 'border-[#143D34] bg-[#EDF4F0] font-medium text-[#17211E]'
                        : 'border-[#DCE3DF] bg-white text-[#35443F]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="visa-courier"
                      value={choice}
                      checked={state.visa.courierNeeded === choice}
                      onChange={() => onChangeVisa({ courierNeeded: choice })}
                      className="h-4 w-4 accent-[#143D34]"
                    />
                    <span>{choice}</span>
                  </label>
                ))}
              </div>
              {errors['visa.courierNeeded'] && (
                <p className="mt-1 text-xs text-[#B42318]">{errors['visa.courierNeeded']}</p>
              )}
            </fieldset>
          </>
        )}

        {state.service === 'spec' && (
          <div>
            <label htmlFor="spec-description" className={labelBase}>
              Describe the task <span className="text-[#B42318]">*</span>
            </label>
            <textarea
              id="spec-description"
              rows={4}
              placeholder="Explain what needs to be done, who our helper should coordinate with, and any important instructions."
              value={state.spec.taskDescription}
              onChange={(e) => onChangeSpec({ taskDescription: e.target.value })}
              aria-invalid={Boolean(errors['spec.taskDescription'])}
              className={inputBase}
            />
            {errors['spec.taskDescription'] && (
              <p className="mt-1 text-xs text-[#B42318]">{errors['spec.taskDescription']}</p>
            )}
          </div>
        )}

        {/* Common optional field for all services */}
        <div>
          <label htmlFor="anything-else" className={labelBase}>
            Anything else (optional)
          </label>
          <textarea
            id="anything-else"
            rows={2}
            placeholder="Preferred language notes, gate codes, or timing reminders."
            value={state.anythingElse}
            onChange={(e) => onChangeAnythingElse(e.target.value)}
            className={inputBase}
          />
        </div>
      </div>
    </div>
  );
};
