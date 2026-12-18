import React from 'react';
import { ShieldCheck, KeyRound, MapPin } from 'lucide-react';

export const ArrivalCodeVisual: React.FC = () => {
  return (
    <div className="rounded-xl border border-[#DCE3DF] bg-white p-6 md:p-7">
      <div className="flex items-start justify-between gap-4 border-b border-[#E8EEEA] pb-4">
        <div>
          <p className="text-xs font-medium text-[#4B5954]">Doorstep safety check</p>
          <h3 className="mt-1 font-display text-lg font-semibold text-[#17211E]">
            Arrival code verification
          </h3>
        </div>
        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EDF4F0] text-[#143D34]">
          <KeyRound className="h-4 w-4" aria-hidden="true" />
        </span>
      </div>

      <div className="mt-5 space-y-4">
        <div className="flex items-center justify-between rounded-lg border border-[#DCE3DF] bg-[#FAF9F6] px-4 py-3">
          <div>
            <p className="text-xs text-[#4B5954]">Shared with you &amp; your parents</p>
            <p className="mt-0.5 font-mono text-lg font-medium tracking-wider text-[#143D34] tabular-nums">
              482 — 917
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#143D34]">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            <span>Matched at door</span>
          </span>
        </div>

        <ol className="space-y-2.5 text-sm text-[#35443F]">
          <li className="flex gap-2.5">
            <span className="font-mono text-xs font-medium text-[#143D34] pt-0.5 tabular-nums">01</span>
            <span>Our coordinator texts the arrival code before the helper leaves.</span>
          </li>
          <li className="flex gap-2.5">
            <span className="font-mono text-xs font-medium text-[#143D34] pt-0.5 tabular-nums">02</span>
            <span>Your parents match the code at the doorstep before letting the helper in.</span>
          </li>
          <li className="flex gap-2.5">
            <span className="font-mono text-xs font-medium text-[#143D34] pt-0.5 tabular-nums">03</span>
            <span>You receive a WhatsApp confirmation as soon as the visit begins.</span>
          </li>
        </ol>
      </div>
    </div>
  );
};

export const TelanganaCoverageVisual: React.FC = () => {
  return (
    <div className="rounded-xl border border-[#DCE3DF] bg-[#F3F6F4] p-6">
      <div className="flex items-center justify-between gap-4 border-b border-[#DCE3DF] pb-4">
        <div>
          <p className="text-xs font-medium text-[#4B5954]">Eastern Telangana Corridor</p>
          <h3 className="mt-1 font-display text-lg font-semibold text-[#17211E]">
            Local presence in three towns
          </h3>
        </div>
        <MapPin className="h-5 w-5 text-[#143D34]" aria-hidden="true" />
      </div>

      <svg
        viewBox="0 0 420 170"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="mt-4 w-full h-auto"
        role="img"
        aria-label="Schematic map connecting Khammam, Palwancha, and Kothagudem service areas"
      >
        <rect x="1" y="1" width="418" height="168" rx="10" fill="#FAF9F6" stroke="#DCE3DF" />
        {/* Route line connecting towns */}
        <path
          d="M78 112 C 145 106, 200 76, 260 66 C 296 60, 326 52, 346 46"
          stroke="#143D34"
          strokeWidth="2.5"
          strokeDasharray="5 5"
          strokeLinecap="round"
        />
        {/* Khammam node */}
        <circle cx="78" cy="112" r="9" fill="#143D34" />
        <circle cx="78" cy="112" r="16" stroke="#143D34" strokeOpacity="0.22" strokeWidth="2" />
        <text x="52" y="144" fill="#17211E" fontSize="13" fontWeight="600" fontFamily="Plus Jakarta Sans, sans-serif">
          Khammam
        </text>

        {/* Palwancha node */}
        <circle cx="258" cy="66" r="8" fill="#D9822B" />
        <circle cx="258" cy="66" r="14" stroke="#D9822B" strokeOpacity="0.25" strokeWidth="2" />
        <text x="224" y="100" fill="#17211E" fontSize="13" fontWeight="600" fontFamily="Plus Jakarta Sans, sans-serif">
          Palwancha
        </text>

        {/* Kothagudem node */}
        <circle cx="346" cy="46" r="9" fill="#143D34" />
        <circle cx="346" cy="46" r="16" stroke="#143D34" strokeOpacity="0.22" strokeWidth="2" />
        <text x="296" y="25" fill="#17211E" fontSize="13" fontWeight="600" fontFamily="Plus Jakarta Sans, sans-serif">
          Kothagudem
        </text>
      </svg>

      <p className="mt-3 text-xs leading-relaxed text-[#4B5954]">
        Our local helpers travel between Khammam, Palwancha, and Kothagudem urban wards as well as nearby mandals and agricultural layouts.
      </p>
    </div>
  );
};
