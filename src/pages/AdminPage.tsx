import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Eye, EyeOff, Lock, LogOut, RefreshCw, Search } from 'lucide-react';
import { LotusLogo } from '../components/LotusLogo';
import {
  AdminBookingDetailDrawer,
  SERVICE_LABELS,
  STATUS_META,
} from '../components/admin/AdminBookingDetailDrawer';
import type { AdminBookingRecord, BookingStatus } from '../types/booking';
import {
  AdminAuthError,
  fetchAdminAuthStatus,
  fetchAdminBookings,
  loginAdmin,
  patchAdminBooking,
  setupAdminPassword,
  type AdminPatchActionPayload,
} from '../utils/adminApi';
import { navigate } from '../utils/router';

const STATUS_FILTERS: Array<{ value: BookingStatus | 'all'; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'awaiting_payment', label: 'Awaiting payment' },
  { value: 'payment_verification_pending', label: 'Verification pending' },
  { value: 'payment_verified', label: 'Payment verified' },
  { value: 'helper_assigned', label: 'Helper assigned' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
];

export const AdminPage: React.FC = () => {
  // Token is intentionally held only in React memory (never localStorage/sessionStorage)
  const [token, setToken] = useState<string | null>(null);
  const [authMode, setAuthMode] = useState<'loading' | 'login' | 'setup'>('loading');
  const [envConfigured, setEnvConfigured] = useState<boolean>(true);
  const [storageWarning, setStorageWarning] = useState<string | null>(null);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [bookings, setBookings] = useState<AdminBookingRecord[]>([]);
  const [loadingBookings, setLoadingBookings] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<BookingStatus | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRef, setSelectedRef] = useState<string | null>(null);
  const [actionBusy, setActionBusy] = useState(false);
  const [actionFeedback, setActionFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  // Enforce noindex meta tag while on /admin
  useEffect(() => {
    const prevTitle = document.title;
    document.title = 'Admin Dashboard · NRI Mitra';

    const existingRobots = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    const createdByAdmin = !existingRobots;
    const prevContent = existingRobots?.getAttribute('content') ?? null;

    const robotsTag = existingRobots ?? document.createElement('meta');
    robotsTag.setAttribute('name', 'robots');
    robotsTag.setAttribute('content', 'noindex, nofollow, noarchive');
    if (createdByAdmin) {
      document.head.appendChild(robotsTag);
    }

    return () => {
      document.title = prevTitle;
      if (createdByAdmin) {
        robotsTag.remove();
      } else if (prevContent !== null) {
        robotsTag.setAttribute('content', prevContent);
      } else {
        robotsTag.remove();
      }
    };
  }, []);

  useEffect(() => {
    let active = true;
    fetchAdminAuthStatus()
      .then((res) => {
        if (!active) return;
        setAuthMode(res.mode);
        setEnvConfigured(res.envConfigured);
        setStorageWarning(res.storageError ?? null);
      })
      .catch(() => {
        if (!active) return;
        setAuthMode('login');
      });
    return () => {
      active = false;
    };
  }, []);

  const loadBookings = useCallback(async (activeToken: string) => {
    setLoadingBookings(true);
    setLoadError(null);
    try {
      const list = await fetchAdminBookings(activeToken);
      setBookings(list);
    } catch (err) {
      if (err instanceof AdminAuthError) {
        setToken(null);
        setSelectedRef(null);
        setAuthError(err.message);
      } else {
        setLoadError(err instanceof Error ? err.message : 'Unable to load bookings.');
      }
    } finally {
      setLoadingBookings(false);
    }
  }, []);

  useEffect(() => {
    if (token) {
      loadBookings(token);
    }
  }, [token, loadBookings]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    if (authMode === 'setup') {
      if (password.length < 8) {
        setAuthError('Password must be at least 8 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setAuthError('Passwords do not match.');
        return;
      }
    } else if (!password) {
      setAuthError('Enter your admin password.');
      return;
    }

    setAuthBusy(true);
    try {
      const res =
        authMode === 'setup'
          ? await setupAdminPassword(password)
          : await loginAdmin(password);
      setToken(res.token);
      setAuthMode('login');
      setPassword('');
      setConfirmPassword('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign in failed.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = () => {
    setToken(null);
    setBookings([]);
    setSelectedRef(null);
    setActionFeedback(null);
    setAuthError(null);
  };

  const handleAction = async (ref: string, payload: AdminPatchActionPayload) => {
    if (!token) return;
    setActionBusy(true);
    setActionFeedback(null);
    try {
      const res = await patchAdminBooking(token, ref, payload);
      setBookings((prev) =>
        prev.map((item) => (item.ref === ref ? res.booking : item)),
      );

      let message = 'Booking updated.';
      if (payload.action === 'verify_payment') {
        const custSent = res.notifications?.customer?.sent;
        message = custSent
          ? 'Payment marked verified. Customer and admin emails sent.'
          : 'Payment marked verified and saved (email delivery failed or is unconfigured).';
      } else if (payload.action === 'assign_helper') {
        const custSent = res.notifications?.customer?.sent;
        message = custSent
          ? `Helper ${payload.helperName} assigned. Customer and admin emails sent.`
          : `Helper ${payload.helperName} assigned and saved (email delivery failed or is unconfigured).`;
      } else if (payload.action === 'mark_completed') {
        message = 'Booking marked completed.';
      } else if (payload.action === 'cancel_booking') {
        message = 'Booking marked cancelled.';
      } else if (payload.action === 'save_notes') {
        message = 'Internal notes saved.';
      }

      setActionFeedback({ type: 'success', message });
    } catch (err) {
      if (err instanceof AdminAuthError) {
        setToken(null);
        setSelectedRef(null);
        setAuthError(err.message);
      } else {
        setActionFeedback({
          type: 'error',
          message: err instanceof Error ? err.message : 'Could not update booking.',
        });
      }
    } finally {
      setActionBusy(false);
    }
  };

  const filteredBookings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return bookings.filter((b) => {
      if (statusFilter !== 'all' && b.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      const familyPhone =
        b.details && typeof b.details.familyPhone === 'string' ? b.details.familyPhone : '';
      return (
        b.ref.toLowerCase().includes(q) ||
        b.name.toLowerCase().includes(q) ||
        b.phone.toLowerCase().includes(q) ||
        familyPhone.toLowerCase().includes(q)
      );
    });
  }, [bookings, statusFilter, searchQuery]);

  const counts = useMemo(() => {
    let pendingVerify = 0;
    let verified = 0;
    let assigned = 0;
    for (const b of bookings) {
      if (b.status === 'payment_verification_pending') pendingVerify += 1;
      if (b.status === 'payment_verified') verified += 1;
      if (b.status === 'helper_assigned') assigned += 1;
    }
    return { total: bookings.length, pendingVerify, verified, assigned };
  }, [bookings]);

  const selectedBooking = useMemo(
    () => bookings.find((b) => b.ref === selectedRef) ?? null,
    [bookings, selectedRef],
  );

  // Unauthenticated view: Admin Login or One-time First-run Setup
  if (!token) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] px-4 py-12 flex flex-col items-center justify-center">
        <div className="w-full max-w-md rounded-2xl border border-[#DCE3DF] bg-white p-7 sm:p-8">
          <div className="flex items-center gap-3">
            <LotusLogo className="w-8 h-8 shrink-0" />
            <div>
              <p className="text-xs font-medium text-[#4B5954]">
                NRI Mitra Operations
              </p>
              <h1 className="font-display text-2xl font-semibold text-[#17211E]">
                {authMode === 'setup' ? 'Set Admin Password' : 'Admin Sign In'}
              </h1>
            </div>
          </div>

          <p className="mt-3 text-sm text-[#4B5954] leading-relaxed">
            {authMode === 'setup'
              ? 'No ADMIN_PASSWORD secret is configured on this server yet. Create an admin password below to lock this dashboard.'
              : 'Enter your coordination desk password to review bookings, verify UPI transfers, and assign helpers.'}
          </p>

          {!envConfigured && authMode === 'login' && !storageWarning && (
            <p className="mt-3 rounded-lg border border-[#DFC59A] bg-[#FBF5EA] px-3.5 py-2.5 text-xs text-[#704B16]">
              Tip: Set <span className="font-mono">ADMIN_PASSWORD</span> and{' '}
              <span className="font-mono">ADMIN_JWT_SECRET</span> in your server environment
              settings before sharing or deploying.
            </p>
          )}

          {storageWarning && (
            <div
              role="alert"
              className="mt-4 rounded-lg border border-[#DFC59A] bg-[#FBF5EA] px-3.5 py-2.5 text-xs text-[#704B16] space-y-1"
            >
              <p className="font-semibold">Storage setup needed ({storageWarning})</p>
              <p>
                Create the <span className="font-mono">records</span> table in Supabase (see{' '}
                <span className="font-mono">DEPLOY.md</span>) and set{' '}
                <span className="font-mono">ADMIN_PASSWORD</span> +{' '}
                <span className="font-mono">ADMIN_JWT_SECRET</span> in Secrets.
              </p>
            </div>
          )}

          {authError && (
            <div
              role="alert"
              className="mt-4 rounded-lg border border-[#E5BCBC] bg-[#FDF0F0] px-3.5 py-2.5 text-sm text-[#8A2B2B]"
            >
              {authError}
            </div>
          )}

          {authMode === 'loading' ? (
            <div className="mt-6 space-y-3" aria-busy="true">
              <div className="h-11 w-full rounded-lg bg-[#EEF2EE] animate-pulse" />
              <div className="h-11 w-full rounded-lg bg-[#EEF2EE] animate-pulse" />
            </div>
          ) : (
            <form onSubmit={handleAuthSubmit} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="admin-password"
                  className="block text-sm font-medium text-[#17211E] mb-1.5"
                >
                  {authMode === 'setup' ? 'Choose admin password' : 'Admin password'}
                </label>
                <div className="relative">
                  <input
                    id="admin-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={authMode === 'setup' ? 'new-password' : 'current-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={authBusy}
                    placeholder={authMode === 'setup' ? 'Minimum 8 characters' : 'Enter password'}
                    className="w-full min-h-[44px] rounded-lg border border-[#C8D8D0] bg-white pl-3.5 pr-11 py-2.5 text-sm text-[#17211E] focus:border-[#143D34] focus:outline-none focus:ring-2 focus:ring-[#143D34]/15"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-8 w-8 items-center justify-center rounded-md text-[#4B5954] hover:bg-[#F3F5F2]"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {authMode === 'setup' && (
                <div>
                  <label
                    htmlFor="admin-password-confirm"
                    className="block text-sm font-medium text-[#17211E] mb-1.5"
                  >
                    Confirm password
                  </label>
                  <input
                    id="admin-password-confirm"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    disabled={authBusy}
                    placeholder="Re-enter password"
                    className="w-full min-h-[44px] rounded-lg border border-[#C8D8D0] bg-white px-3.5 py-2.5 text-sm text-[#17211E] focus:border-[#143D34] focus:outline-none focus:ring-2 focus:ring-[#143D34]/15"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={authBusy}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg bg-[#143D34] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0F2F28] disabled:opacity-60"
              >
                <Lock className="h-4 w-4" />
                {authBusy
                  ? 'Verifying...'
                  : authMode === 'setup'
                    ? 'Save Password & Enter'
                    : 'Sign In to Dashboard'}
              </button>
            </form>
          )}

          <div className="mt-6 border-t border-[#E8EEEA] pt-4 text-center">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                navigate('/');
              }}
              className="text-xs font-medium text-[#143D34] hover:underline"
            >
              Return to NRI Mitra public website
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#17211E]">
      {/* Sticky Admin Header */}
      <header className="sticky top-0 z-30 border-b border-[#DCE3DF] bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 py-3.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <LotusLogo className="h-7 w-7 shrink-0" />
            <div className="min-w-0">
              <span className="font-display text-base sm:text-lg font-semibold text-[#17211E] whitespace-nowrap block">
                NRI Mitra Admin
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => loadBookings(token)}
              disabled={loadingBookings}
              aria-label="Refresh bookings"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#DCE3DF] bg-white px-2.5 sm:px-3 py-1.5 text-xs sm:text-sm font-medium text-[#17211E] hover:bg-[#F3F5F2] disabled:opacity-50 whitespace-nowrap"
            >
              <RefreshCw className={`h-4 w-4 ${loadingBookings ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                navigate('/');
              }}
              className="hidden sm:inline-flex min-h-[40px] items-center rounded-lg px-3 py-1.5 text-sm font-medium text-[#4B5954] hover:text-[#143D34] whitespace-nowrap"
            >
              Public site
            </a>

            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#DCE3DF] bg-[#FAF9F6] px-2.5 sm:px-3 py-1.5 text-xs sm:text-sm font-medium text-[#35443F] hover:bg-[#EEF2EE] whitespace-nowrap"
            >
              <LogOut className="h-4 w-4" />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      </header>

      <main id="main-content" className="mx-auto max-w-7xl px-4 sm:px-6 py-6 space-y-5">
        {/* Compact Summary Metrics */}
        <section
          aria-label="Booking overview"
          className="grid grid-cols-2 lg:grid-cols-4 gap-3"
        >
          <div className="rounded-xl border border-[#DCE3DF] bg-white px-4 py-3.5">
            <p className="text-xs font-medium text-[#4B5954]">Total bookings</p>
            <p className="mt-1 font-display text-2xl font-semibold tabular-nums text-[#17211E]">
              {counts.total}
            </p>
          </div>
          <div className="rounded-xl border border-[#DCE3DF] bg-white px-4 py-3.5">
            <p className="text-xs font-medium text-[#4B5954]">Verification pending</p>
            <p className="mt-1 font-display text-2xl font-semibold tabular-nums text-[#8C4D0E]">
              {counts.pendingVerify}
            </p>
          </div>
          <div className="rounded-xl border border-[#DCE3DF] bg-white px-4 py-3.5">
            <p className="text-xs font-medium text-[#4B5954]">Payment verified</p>
            <p className="mt-1 font-display text-2xl font-semibold tabular-nums text-[#143D34]">
              {counts.verified}
            </p>
          </div>
          <div className="rounded-xl border border-[#DCE3DF] bg-white px-4 py-3.5">
            <p className="text-xs font-medium text-[#4B5954]">Helper assigned</p>
            <p className="mt-1 font-display text-2xl font-semibold tabular-nums text-[#114B3C]">
              {counts.assigned}
            </p>
          </div>
        </section>

        {/* Search & Status Filters */}
        <section
          aria-label="Filter bookings"
          className="rounded-xl border border-[#DCE3DF] bg-white p-4 space-y-3"
        >
          <div className="relative">
            <label htmlFor="admin-booking-search" className="sr-only">
              Search bookings by reference, customer name, or phone
            </label>
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#4B5954]" />
            <input
              id="admin-booking-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search ref, name, or phone..."
              className="w-full min-h-[42px] rounded-lg border border-[#C8D8D0] bg-[#FAF9F6] pl-10 pr-4 py-2 text-sm text-[#17211E] focus:border-[#143D34] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#143D34]/15"
            />
          </div>

          <div
            role="group"
            aria-label="Filter by booking status"
            className="flex flex-wrap gap-1.5"
          >
            {STATUS_FILTERS.map((item) => {
              const active = statusFilter === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setStatusFilter(item.value)}
                  aria-pressed={active}
                  className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#143D34] text-white'
                      : 'border border-[#DCE3DF] bg-[#FAF9F6] text-[#35443F] hover:bg-[#EDF4F0]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </section>

        {loadError && (
          <div
            role="alert"
            className="rounded-xl border border-[#E5BCBC] bg-[#FDF0F0] p-4 text-sm text-[#8A2B2B]"
          >
            {loadError}
          </div>
        )}

        {/* Loading State */}
        {loadingBookings && bookings.length === 0 ? (
          <div
            className="rounded-xl border border-[#DCE3DF] bg-white p-5 space-y-3"
            aria-busy="true"
          >
            <div className="h-10 rounded-lg bg-[#EEF2EE] animate-pulse" />
            <div className="h-10 rounded-lg bg-[#EEF2EE] animate-pulse" />
            <div className="h-10 rounded-lg bg-[#EEF2EE] animate-pulse" />
          </div>
        ) : filteredBookings.length === 0 ? (
          /* Empty State */
          <div className="rounded-xl border border-[#DCE3DF] bg-white p-8 text-center space-y-3">
            <p className="font-display text-lg font-semibold text-[#17211E]">
              {bookings.length === 0
                ? 'No bookings recorded yet'
                : 'No bookings match your filters'}
            </p>
            <p className="text-sm text-[#4B5954]">
              {bookings.length === 0
                ? 'New customer requests submitted on the booking page will appear here immediately.'
                : 'Try clearing the search query or switching the status filter to All.'}
            </p>
            {(statusFilter !== 'all' || searchQuery) && (
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('all');
                  setSearchQuery('');
                }}
                className="inline-flex min-h-[40px] items-center rounded-lg border border-[#143D34] px-4 py-2 text-sm font-medium text-[#143D34] hover:bg-[#EDF4F0]"
              >
                Reset filters
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto rounded-xl border border-[#DCE3DF] bg-white">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#DCE3DF] bg-[#FAF9F6] text-xs font-semibold text-[#4B5954]">
                    <th className="px-4 py-3">Ref</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Country</th>
                    <th className="px-4 py-3">Service</th>
                    <th className="px-4 py-3">Date &amp; Slot</th>
                    <th className="px-4 py-3">Area</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Helper</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8EEEA]">
                  {filteredBookings.map((b) => {
                    const meta = STATUS_META[b.status] ?? STATUS_META.awaiting_payment;
                    const isSelected = b.ref === selectedRef;
                    return (
                      <tr
                        key={b.ref}
                        onClick={() => {
                          setActionFeedback(null);
                          setSelectedRef(b.ref);
                        }}
                        className={`cursor-pointer transition-colors hover:bg-[#F5F8F6] ${
                          isSelected ? 'bg-[#EDF4F0]' : ''
                        }`}
                      >
                        <td className="px-4 py-3 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setActionFeedback(null);
                              setSelectedRef(b.ref);
                            }}
                            aria-label={`Open booking ${b.ref} for ${b.name}`}
                            className="font-mono text-xs font-semibold text-[#143D34] hover:underline focus:outline-none focus-visible:underline"
                          >
                            {b.ref}
                          </button>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-medium text-[#17211E]">{b.name}</div>
                          <div className="font-mono text-xs text-[#4B5954]">{b.phone}</div>
                        </td>
                        <td className="px-4 py-3 text-[#35443F] whitespace-nowrap">
                          {b.country}
                        </td>
                        <td className="px-4 py-3 text-[#35443F]">
                          {SERVICE_LABELS[b.service] ?? b.service}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-[#35443F]">
                          <span className="font-mono text-xs tabular-nums">{b.date}</span>
                          <span className="block text-xs text-[#4B5954] capitalize">
                            {b.slot}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-[#35443F] whitespace-nowrap">{b.area}</td>
                        <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums text-[#17211E] whitespace-nowrap">
                          Rs {b.amount}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center rounded border px-2 py-0.5 text-xs font-medium ${meta.surfaceClass} ${meta.textClass}`}
                          >
                            {meta.label}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-[#35443F]">
                          {b.helperName ? (
                            <div>
                              <span className="font-medium text-[#17211E]">{b.helperName}</span>
                              <span className="block font-mono text-[#4B5954]">
                                {b.helperPhone}
                              </span>
                            </div>
                          ) : (
                            <span className="text-[#6B7A74]">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Card List (phone friendly) */}
            <div className="md:hidden space-y-3">
              {filteredBookings.map((b) => {
                const meta = STATUS_META[b.status] ?? STATUS_META.awaiting_payment;
                return (
                  <button
                    key={b.ref}
                    type="button"
                    onClick={() => {
                      setActionFeedback(null);
                      setSelectedRef(b.ref);
                    }}
                    className="w-full text-left rounded-xl border border-[#DCE3DF] bg-white p-4 space-y-2.5 active:bg-[#F5F8F6]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-mono text-xs font-semibold text-[#143D34]">
                          {b.ref}
                        </span>
                        <p className="font-medium text-base text-[#17211E] mt-0.5">
                          {b.name}
                        </p>
                      </div>
                      <span
                        className={`inline-flex items-center rounded border px-2 py-0.5 text-xs font-medium shrink-0 ${meta.surfaceClass} ${meta.textClass}`}
                      >
                        {meta.label}
                      </span>
                    </div>

                    <p className="text-sm text-[#35443F]">
                      {SERVICE_LABELS[b.service] ?? b.service}
                    </p>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E8EEEA] pt-2.5 text-xs text-[#4B5954]">
                      <span>
                        <span className="font-mono tabular-nums text-[#17211E]">{b.date}</span> ·{' '}
                        <span className="capitalize">{b.slot}</span> · {b.area} · {b.country}
                      </span>
                      <span className="font-mono text-sm font-semibold tabular-nums text-[#17211E]">
                        Rs {b.amount}
                      </span>
                    </div>

                    {b.helperName && (
                      <p className="text-xs text-[#143D34]">
                        Helper: <span className="font-medium">{b.helperName}</span> (
                        <span className="font-mono">{b.helperPhone}</span>)
                      </p>
                    )}
                  </button>
                );
              })}
            </div>
          </>
        )}
      </main>

      <AdminBookingDetailDrawer
        booking={selectedBooking}
        busy={actionBusy}
        actionFeedback={actionFeedback}
        onClose={() => {
          if (!actionBusy) {
            setSelectedRef(null);
            setActionFeedback(null);
          }
        }}
        onAction={handleAction}
      />
    </div>
  );
};
