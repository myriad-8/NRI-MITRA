import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  UserCheck,
  X,
  XCircle,
} from 'lucide-react';
import type {
  AdminBookingRecord,
  BookingStatus,
  EmailDeliveryStatus,
  ServiceKey,
} from '../../types/booking';
import type { AdminPatchActionPayload } from '../../utils/adminApi';

export const STATUS_META: Record<
  BookingStatus,
  { label: string; textClass: string; surfaceClass: string }
> = {
  awaiting_payment: {
    label: 'Awaiting payment',
    textClass: 'text-[#6E5630]',
    surfaceClass: 'bg-[#FAF3E6] border-[#DFC59A]',
  },
  payment_verification_pending: {
    label: 'Verification pending',
    textClass: 'text-[#8C4D0E]',
    surfaceClass: 'bg-[#FDF1E3] border-[#E7C299]',
  },
  payment_verified: {
    label: 'Payment verified',
    textClass: 'text-[#143D34]',
    surfaceClass: 'bg-[#EDF4F0] border-[#B8D0C8]',
  },
  helper_assigned: {
    label: 'Helper assigned',
    textClass: 'text-[#114B3C]',
    surfaceClass: 'bg-[#E5F2ED] border-[#9EC6B7]',
  },
  completed: {
    label: 'Completed',
    textClass: 'text-[#2D4039]',
    surfaceClass: 'bg-[#F0F4F2] border-[#CAD6D0]',
  },
  cancelled: {
    label: 'Cancelled',
    textClass: 'text-[#8A2B2B]',
    surfaceClass: 'bg-[#FDF0F0] border-[#E5BCBC]',
  },
};

export const SERVICE_LABELS: Record<ServiceKey, string> = {
  land: 'Land and property monitoring',
  gov: 'Government assistance',
  med: 'Medical assistance',
  visa: 'Visa and passport assistance',
  spec: 'Special request',
};

const SLOT_LABELS: Record<string, string> = {
  morning: 'Morning (9 AM – 12 PM)',
  afternoon: 'Afternoon (12 PM – 4 PM)',
  evening: 'Evening (4 PM – 7 PM)',
};

const DETAIL_KEY_LABELS: Record<string, string> = {
  propertyType: 'Property type',
  surveyOrPlotNumber: 'Survey / plot number',
  approximateSize: 'Approximate size',
  checks: 'Requested checks',
  frequency: 'Visit frequency',
  documentNeeded: 'Document / service needed',
  forWhom: 'For whom',
  documentsAvailable: 'Documents available',
  helpType: 'Type of medical help',
  patientAge: 'Patient age',
  mobility: 'Patient mobility',
  facilityName: 'Hospital or lab',
  stage: 'Application stage',
  courierNeeded: 'Courier needed',
  taskDescription: 'Task description',
  anythingElse: 'Additional notes',
};

function formatDateTime(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

function EmailStatusLine({
  label,
  status,
}: {
  label: string;
  status?: EmailDeliveryStatus;
}) {
  if (!status) {
    return (
      <div className="flex items-center justify-between gap-3 py-1.5 text-xs">
        <span className="text-[#4B5954]">{label}</span>
        <span className="text-[#6B7A74]">Not sent</span>
      </div>
    );
  }
  return (
    <div className="flex items-start justify-between gap-3 py-1.5 text-xs">
      <span className="text-[#4B5954]">{label}</span>
      <span
        className={`text-right font-medium ${
          status.sent ? 'text-[#143D34]' : 'text-[#8A2B2B]'
        }`}
      >
        {status.sent
          ? `Sent (${status.provider})`
          : `Failed${status.error ? `: ${status.error}` : ''}`}
      </span>
    </div>
  );
}

interface AdminBookingDetailDrawerProps {
  booking: AdminBookingRecord | null;
  busy: boolean;
  actionFeedback: { type: 'success' | 'error'; message: string } | null;
  onClose: () => void;
  onAction: (ref: string, payload: AdminPatchActionPayload) => Promise<void>;
}

export const AdminBookingDetailDrawer: React.FC<AdminBookingDetailDrawerProps> = ({
  booking,
  busy,
  actionFeedback,
  onClose,
  onAction,
}) => {
  const [helperName, setHelperName] = useState('');
  const [helperPhone, setHelperPhone] = useState('');
  const [internalNotes, setInternalNotes] = useState('');
  const [confirmMode, setConfirmMode] = useState<'complete' | 'cancel' | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (!booking) return;
    setHelperName(booking.helperName || '');
    setHelperPhone(booking.helperPhone || '');
    setInternalNotes(booking.internalNotes || '');
    setConfirmMode(null);
    setLocalError(null);
  }, [booking]);

  useEffect(() => {
    if (!booking) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [booking, busy, onClose]);

  if (!booking) return null;

  const statusInfo = STATUS_META[booking.status] ?? STATUS_META.awaiting_payment;
  const d = booking.details || {};
  const city = String(d.city || booking.area || '').trim();
  const locality = String(d.localityArea || '').trim();
  const pincode = String(d.pincode || '').trim();
  const streetAddress = String(d.address || '').trim();
  const familyName = String(d.familyName || '').trim();
  const familyPhone = String(d.familyPhone || '').trim();

  const extraDetails = Object.entries(d).filter(
    ([key, val]) =>
      !['familyName', 'familyPhone', 'city', 'localityArea', 'pincode', 'address'].includes(
        key,
      ) &&
      (Array.isArray(val) ? val.length > 0 : String(val ?? '').trim() !== ''),
  );

  const upiEntries = Object.entries(booking.notificationState?.upiByUtr ?? {});
  const historyList =
    Array.isArray(booking.statusHistory) && booking.statusHistory.length > 0
      ? booking.statusHistory
      : [
          {
            status: booking.status,
            changedAt: booking.createdAt,
            note: 'Booking recorded',
          },
        ];

  const handleAssignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    if (helperName.trim().length < 2) {
      setLocalError('Enter the helper’s full name.');
      return;
    }
    if (helperPhone.replace(/\D/g, '').length < 7) {
      setLocalError('Enter a valid helper phone number.');
      return;
    }
    await onAction(booking.ref, {
      action: 'assign_helper',
      helperName: helperName.trim(),
      helperPhone: helperPhone.trim(),
      internalNotes,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#17211E]/40 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-booking-ref"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) {
          onClose();
        }
      }}
    >
      <div className="flex h-full w-full max-w-2xl flex-col bg-[#FAF9F6] shadow-2xl border-l border-[#DCE3DF]">
        {/* Sticky Drawer Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#DCE3DF] bg-white px-5 py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#4B5954]">
              <span className="font-mono font-semibold text-[#143D34]" id="drawer-booking-ref">
                {booking.ref}
              </span>
              <span aria-hidden="true">·</span>
              <span>{formatDateTime(booking.createdAt)}</span>
            </div>
            <h2 className="mt-1 font-display text-lg font-semibold text-[#17211E] truncate">
              {booking.name} — {SERVICE_LABELS[booking.service] ?? booking.service}
            </h2>
            <div className="mt-2 flex flex-wrap items-center gap-3 text-xs">
              <span
                className={`inline-flex items-center rounded border px-2 py-0.5 font-medium ${statusInfo.surfaceClass} ${statusInfo.textClass}`}
              >
                {statusInfo.label}
              </span>
              <span className="font-mono font-semibold tabular-nums text-[#17211E]">
                Rs {booking.amount}
              </span>
              <span className="text-[#4B5954]">
                {booking.hours} {booking.hours === 1 ? 'hr' : 'hrs'}
                {booking.urgency ? ' · Urgent' : ' · Standard'}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label={`Close details for ${booking.ref}`}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#DCE3DF] bg-white text-[#35443F] hover:bg-[#F3F5F2] disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
          {actionFeedback && (
            <div
              role="status"
              className={`rounded-lg border px-4 py-3 text-sm ${
                actionFeedback.type === 'success'
                  ? 'border-[#B8D0C8] bg-[#EDF4F0] text-[#143D34]'
                  : 'border-[#E5BCBC] bg-[#FDF0F0] text-[#8A2B2B]'
              }`}
            >
              {actionFeedback.message}
            </div>
          )}

          {localError && (
            <div
              role="alert"
              className="rounded-lg border border-[#E5BCBC] bg-[#FDF0F0] px-4 py-3 text-sm text-[#8A2B2B]"
            >
              {localError}
            </div>
          )}

          {/* Actions Panel */}
          <section
            aria-label="Booking actions"
            className="rounded-xl border border-[#DCE3DF] bg-white p-4 space-y-4"
          >
            <h3 className="text-sm font-semibold text-[#17211E]">
              Coordinator actions
            </h3>

            {/* Primary status quick actions */}
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                disabled={busy || booking.status === 'payment_verified'}
                onClick={() =>
                  onAction(booking.ref, {
                    action: 'verify_payment',
                    internalNotes,
                  })
                }
                className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#143D34] px-4 py-2 text-sm font-medium text-white hover:bg-[#0F2F28] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
              >
                <ShieldCheck className="h-4 w-4" />
                {booking.status === 'payment_verified'
                  ? 'Payment verified'
                  : 'Mark payment verified'}
              </button>

              <button
                type="button"
                disabled={busy || booking.status === 'completed'}
                onClick={() => {
                  setLocalError(null);
                  setConfirmMode('complete');
                }}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[#B8D0C8] bg-[#EDF4F0] px-4 py-2 text-sm font-medium text-[#143D34] hover:bg-[#E1ECE6] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
              >
                <CheckCircle2 className="h-4 w-4" />
                Mark completed
              </button>

              <button
                type="button"
                disabled={busy || booking.status === 'cancelled'}
                onClick={() => {
                  setLocalError(null);
                  setConfirmMode('cancel');
                }}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[#E5BCBC] bg-[#FDF0F0] px-4 py-2 text-sm font-medium text-[#8A2B2B] hover:bg-[#F9E2E2] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
              >
                <XCircle className="h-4 w-4" />
                Cancel booking
              </button>
            </div>

            {/* Inline Confirmation Prompt (never window.alert/confirm) */}
            {confirmMode && (
              <div
                role="alertdialog"
                aria-label="Confirm status change"
                className="rounded-lg border border-[#DFC59A] bg-[#FBF5EA] p-3.5"
              >
                <p className="text-sm font-medium text-[#17211E]">
                  {confirmMode === 'complete'
                    ? `Confirm marking booking ${booking.ref} as completed?`
                    : `Confirm cancelling booking ${booking.ref}? This records a cancellation in status history.`}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={async () => {
                      const action =
                        confirmMode === 'complete' ? 'mark_completed' : 'cancel_booking';
                      setConfirmMode(null);
                      await onAction(booking.ref, { action, internalNotes });
                    }}
                    className={`inline-flex min-h-[40px] items-center rounded-lg px-3.5 py-1.5 text-sm font-medium text-white disabled:opacity-50 ${
                      confirmMode === 'cancel'
                        ? 'bg-[#9E2A2B] hover:bg-[#822021]'
                        : 'bg-[#143D34] hover:bg-[#0F2F28]'
                    }`}
                  >
                    {confirmMode === 'complete' ? 'Yes, mark completed' : 'Yes, cancel booking'}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setConfirmMode(null)}
                    className="inline-flex min-h-[40px] items-center rounded-lg border border-[#DCE3DF] bg-white px-3.5 py-1.5 text-sm font-medium text-[#35443F] hover:bg-[#F3F5F2]"
                  >
                    Keep current status
                  </button>
                </div>
              </div>
            )}

            {/* Assign Helper Form */}
            <form
              onSubmit={handleAssignSubmit}
              className="border-t border-[#E8EEEA] pt-4 space-y-3"
            >
              <div className="flex items-center gap-2 text-sm font-semibold text-[#17211E]">
                <UserCheck className="h-4 w-4 text-[#143D34]" />
                <span>Assign helper</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="admin-helper-name"
                    className="block text-xs font-medium text-[#35443F] mb-1"
                  >
                    Helper name
                  </label>
                  <input
                    id="admin-helper-name"
                    type="text"
                    value={helperName}
                    onChange={(e) => setHelperName(e.target.value)}
                    placeholder="e.g. Ramesh Goud"
                    disabled={busy}
                    className="w-full min-h-[42px] rounded-lg border border-[#C8D8D0] bg-white px-3 py-2 text-sm text-[#17211E] focus:border-[#143D34] focus:outline-none focus:ring-2 focus:ring-[#143D34]/15"
                  />
                </div>
                <div>
                  <label
                    htmlFor="admin-helper-phone"
                    className="block text-xs font-medium text-[#35443F] mb-1"
                  >
                    Helper phone
                  </label>
                  <input
                    id="admin-helper-phone"
                    type="tel"
                    value={helperPhone}
                    onChange={(e) => setHelperPhone(e.target.value)}
                    placeholder="e.g. +91 98480 11223"
                    disabled={busy}
                    className="w-full min-h-[42px] rounded-lg border border-[#C8D8D0] bg-white px-3 py-2 font-mono text-sm text-[#17211E] focus:border-[#143D34] focus:outline-none focus:ring-2 focus:ring-[#143D34]/15"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={busy}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[#143D34] bg-white px-4 py-2 text-sm font-medium text-[#143D34] hover:bg-[#EDF4F0] disabled:opacity-50"
              >
                <UserCheck className="h-4 w-4" />
                {booking.helperName ? 'Update & notify helper assignment' : 'Assign helper & notify customer'}
              </button>
            </form>

            {/* Internal Notes */}
            <div className="border-t border-[#E8EEEA] pt-4 space-y-2.5">
              <label
                htmlFor="admin-internal-notes"
                className="block text-sm font-semibold text-[#17211E]"
              >
                Internal notes
              </label>
              <textarea
                id="admin-internal-notes"
                rows={3}
                value={internalNotes}
                onChange={(e) => setInternalNotes(e.target.value)}
                placeholder="Private coordinator notes (not emailed to customers)..."
                disabled={busy}
                className="w-full rounded-lg border border-[#C8D8D0] bg-white px-3 py-2 text-sm text-[#17211E] focus:border-[#143D34] focus:outline-none focus:ring-2 focus:ring-[#143D34]/15"
              />
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  onAction(booking.ref, {
                    action: 'save_notes',
                    internalNotes,
                  })
                }
                className="inline-flex min-h-[40px] items-center rounded-lg border border-[#DCE3DF] bg-[#FAF9F6] px-3.5 py-1.5 text-sm font-medium text-[#17211E] hover:bg-[#EEF2EE] disabled:opacity-50"
              >
                Save notes
              </button>
            </div>
          </section>

          {/* Payment & UTR Info */}
          <section className="rounded-xl border border-[#DCE3DF] bg-white p-4">
            <h3 className="text-sm font-semibold text-[#17211E] mb-3">
              Payment &amp; schedule
            </h3>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2.5 text-sm">
              <div>
                <dt className="text-xs text-[#4B5954]">UPI Transaction ID (UTR)</dt>
                <dd className="font-mono font-medium text-[#17211E]">
                  {booking.utr || 'Not submitted yet'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#4B5954]">UTR submitted at</dt>
                <dd className="text-[#17211E]">{formatDateTime(booking.paidAt)}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#4B5954]">Date &amp; slot</dt>
                <dd className="text-[#17211E]">
                  <span className="font-mono tabular-nums">{booking.date}</span> ·{' '}
                  {SLOT_LABELS[booking.slot] || booking.slot}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#4B5954]">Assigned helper</dt>
                <dd className="text-[#17211E]">
                  {booking.helperName ? (
                    <span>
                      {booking.helperName}{' '}
                      <span className="font-mono text-xs text-[#4B5954]">
                        ({booking.helperPhone})
                      </span>
                    </span>
                  ) : (
                    'Not assigned'
                  )}
                </dd>
              </div>
            </dl>
          </section>

          {/* Customer & Family Address */}
          <section className="rounded-xl border border-[#DCE3DF] bg-white p-4 space-y-3">
            <h3 className="text-sm font-semibold text-[#17211E]">
              Customer &amp; family location
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div className="space-y-1">
                <p className="text-xs font-medium text-[#4B5954]">Customer (Abroad)</p>
                <p className="font-semibold text-[#17211E]">{booking.name}</p>
                <p className="text-[#35443F]">{booking.country}</p>
                <p className="inline-flex items-center gap-1.5 font-mono text-xs text-[#143D34]">
                  <Phone className="h-3.5 w-3.5" />
                  {booking.phone}
                </p>
                <p className="text-xs text-[#35443F] break-all">{booking.email}</p>
              </div>
              <div className="space-y-1">
                <p className="text-xs font-medium text-[#4B5954]">Family Contact (India)</p>
                <p className="font-semibold text-[#17211E]">{familyName || '—'}</p>
                <p className="inline-flex items-center gap-1.5 font-mono text-xs text-[#143D34]">
                  <Phone className="h-3.5 w-3.5" />
                  {familyPhone || '—'}
                </p>
                <p className="flex items-start gap-1.5 text-xs text-[#35443F] pt-0.5">
                  <MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[#4B5954]" />
                  <span>
                    {[streetAddress, locality, city, pincode ? `PIN ${pincode}` : '']
                      .filter(Boolean)
                      .join(', ') || booking.area}
                  </span>
                </p>
              </div>
            </div>

            {extraDetails.length > 0 && (
              <div className="border-t border-[#E8EEEA] pt-3">
                <p className="text-xs font-medium text-[#4B5954] mb-2">Service Details</p>
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-xs">
                  {extraDetails.map(([k, v]) => (
                    <div key={k}>
                      <dt className="text-[#4B5954]">{DETAIL_KEY_LABELS[k] || k}</dt>
                      <dd className="font-medium text-[#17211E] break-words">
                        {Array.isArray(v) ? v.join(', ') : String(v)}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}
          </section>

          {/* Email Notification Status */}
          <section className="rounded-xl border border-[#DCE3DF] bg-white p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#17211E] mb-2">
              <Mail className="h-4 w-4 text-[#143D34]" />
              <span>Email delivery status</span>
            </div>
            <div className="divide-y divide-[#E8EEEA]">
              <EmailStatusLine
                label="Admin booking alert"
                status={booking.notificationState?.adminBooking}
              />
              <EmailStatusLine
                label="Customer booking ack"
                status={booking.notificationState?.customerBooking}
              />
              {upiEntries.map(([utr, pair]) => (
                <React.Fragment key={utr}>
                  <EmailStatusLine
                    label={`Admin UPI alert (${utr})`}
                    status={pair.admin}
                  />
                  <EmailStatusLine
                    label={`Customer UPI ack (${utr})`}
                    status={pair.customer}
                  />
                </React.Fragment>
              ))}
              <EmailStatusLine
                label="Customer payment verified ('Payment received')"
                status={booking.notificationState?.paymentVerified?.customer}
              />
              <EmailStatusLine
                label="Admin payment verified copy"
                status={booking.notificationState?.paymentVerified?.admin}
              />
              <EmailStatusLine
                label="Customer helper assigned email"
                status={booking.notificationState?.helperAssigned?.customer}
              />
              <EmailStatusLine
                label="Admin helper assigned copy"
                status={booking.notificationState?.helperAssigned?.admin}
              />
            </div>
          </section>

          {/* Status History */}
          <section className="rounded-xl border border-[#DCE3DF] bg-white p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#17211E] mb-3">
              <Clock className="h-4 w-4 text-[#143D34]" />
              <span>Status history</span>
            </div>
            <ol className="space-y-3">
              {historyList.map((entry, idx) => {
                const entryMeta = STATUS_META[entry.status] ?? STATUS_META.awaiting_payment;
                return (
                  <li
                    key={`${entry.changedAt}-${entry.status}-${idx}`}
                    className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 border-b border-[#E8EEEA] pb-2.5 last:border-b-0 last:pb-0 text-xs"
                  >
                    <div>
                      <span className={`font-semibold ${entryMeta.textClass}`}>
                        {entryMeta.label}
                      </span>
                      {entry.note && (
                        <span className="ml-2 text-[#4B5954]">{entry.note}</span>
                      )}
                    </div>
                    <span className="font-mono tabular-nums text-[#6B7A74] shrink-0">
                      {formatDateTime(entry.changedAt)}
                    </span>
                  </li>
                );
              })}
            </ol>
          </section>
        </div>
      </div>
    </div>
  );
};
