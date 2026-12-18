import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import helmet from 'helmet';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { calculateBookingPrice, DEFAULT_PRICES } from './src/utils/pricing';
import { getEnvPresence } from './src/server/env';
import {
  formatAdminBookingEmail,
  formatAdminHelperAssignedEmail,
  formatAdminInquiryEmail,
  formatAdminPaymentVerifiedEmail,
  formatAdminTestEmail,
  formatAdminUpiSubmittedEmail,
  formatCustomerBookingEmail,
  formatCustomerHelperAssignedEmail,
  formatCustomerPaymentVerifiedEmail,
  formatCustomerUpiSubmittedEmail,
  getNotifyRecipient,
  getResendFrom,
  sendEmail,
} from './src/server/mailer';
import {
  ADMIN_TOKEN_EXPIRY_SECONDS,
  applyAdminBookingAction,
  createLoginRateLimiter,
  filterBookings,
  getAdminAuthMode,
  hashAdminPassword,
  signAdminToken,
  sortBookingsNewestFirst,
  verifyAdminCredentials,
  verifyAdminToken,
} from './src/server/adminAuth';
import { createStore, type RecordStore } from './src/server/store';
import type {
  AdminBookingRecord,
  BookingNotificationState,
  EmailDeliveryStatus,
  NotificationSummary,
  ServiceKey,
} from './src/types/booking';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '.env'), override: false });
const envLocalPath = path.resolve(__dirname, '.env.local');
if (fs.existsSync(envLocalPath)) {
  dotenv.config({ path: envLocalPath, override: false });
}

type StoredBooking = AdminBookingRecord & {
  notificationState: BookingNotificationState;
};

type StoredInquiry = {
  id: string;
  name: string;
  email: string;
  phone: string;
  area: string;
  message: string;
  createdAt: string;
  adminNotification?: EmailDeliveryStatus;
};

type IdempotencyRef = {
  ref?: string;
  id?: string;
};

function toPublicDeliveryStatus(res: EmailDeliveryStatus): EmailDeliveryStatus {
  return res.sent
    ? { sent: true, provider: res.provider }
    : { sent: false, provider: res.provider, error: res.error };
}

function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>,
) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

export function globalErrorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
) {
  if (
    err instanceof SyntaxError &&
    typeof (err as { status?: number }).status === 'number' &&
    (err as { status?: number }).status === 400
  ) {
    return res.status(400).json({ error: 'Invalid JSON request body.' });
  }

  const msg = err instanceof Error ? err.message : 'Unexpected server error';
  console.error(`[NRI Mitra API] Unhandled request error: ${msg}`);

  if (res.headersSent) {
    return;
  }
  return res.status(500).json({
    error: 'Something went wrong on our server. Please try again or reach us on WhatsApp.',
  });
}

function applySecurityMiddleware(app: express.Express) {
  app.set('trust proxy', 1);
  app.use(
    helmet({
      contentSecurityPolicy: false,
      frameguard: false,
      crossOriginEmbedderPolicy: false,
    }),
  );
  app.use((req, res, next) => {
    if (req.path === '/admin' || req.path.startsWith('/admin/') || req.path.startsWith('/api/admin')) {
      res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
    }
    next();
  });
}

export function createApiRouter(store: RecordStore = createStore()) {
  const router = express.Router();
  const loginRateLimiter = createLoginRateLimiter({
    maxAttempts: 5,
    windowMs: 15 * 60 * 1000,
  });

  const safeSend = (params: Parameters<typeof sendEmail>[0]): Promise<EmailDeliveryStatus> =>
    sendEmail(params)
      .then(toPublicDeliveryStatus)
      .catch((err) => ({
        sent: false,
        provider: 'unconfigured',
        error: err instanceof Error ? err.message : 'Email delivery failed',
      }));

  async function requireAdminAuth(req: Request, res: Response, next: NextFunction) {
    const authHeader = req.get('Authorization') || '';
    const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
    if (!match) {
      return res.status(401).json({ error: 'Authentication required. Please sign in.' });
    }
    const valid = await verifyAdminToken(match[1].trim());
    if (!valid) {
      return res.status(401).json({ error: 'Your admin session is invalid or has expired.' });
    }
    return next();
  }

  async function generateBookingRef(): Promise<string> {
    for (let attempt = 0; attempt < 15; attempt++) {
      const now = new Date();
      const yy = String(now.getFullYear()).slice(-2);
      const mm = String(now.getMonth() + 1).padStart(2, '0');
      const dd = String(now.getDate()).padStart(2, '0');
      const suffix = Math.floor(1000 + Math.random() * 9000);
      const candidate = `NM-${yy}${mm}${dd}-${suffix}`;
      const existing = await store.get<StoredBooking>('bookings', candidate);
      if (!existing) {
        return candidate;
      }
    }
    throw new Error('Could not generate a unique booking reference.');
  }

  async function generateInquiryId(): Promise<string> {
    for (let attempt = 0; attempt < 10; attempt++) {
      const suffix = Math.floor(100 + Math.random() * 900);
      const candidate = `INQ-${Date.now().toString(36).toUpperCase()}${attempt === 0 ? '' : `-${suffix}`}`;
      const existing = await store.get<StoredInquiry>('inquiries', candidate);
      if (!existing) {
        return candidate;
      }
    }
    return `INQ-${Date.now().toString(36).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;
  }

  router.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      storage: store.mode,
      env: getEnvPresence(),
    });
  });

  router.get('/api/prices', (_req, res) => {
    res.json(DEFAULT_PRICES);
  });

  router.post(
    '/api/bookings',
    asyncHandler(async (req, res) => {
      const body = req.body ?? {};
      const idempotencyKey =
        typeof req.get('X-Idempotency-Key') === 'string' && req.get('X-Idempotency-Key')!.trim()
          ? req.get('X-Idempotency-Key')!.trim()
          : typeof body.clientRequestId === 'string' && body.clientRequestId.trim()
            ? body.clientRequestId.trim()
            : '';

      let record: StoredBooking | null = null;
      if (idempotencyKey) {
        const mapped = await store.get<IdempotencyRef>('idempotency', `booking:${idempotencyKey}`);
        if (mapped?.ref) {
          record = await store.get<StoredBooking>('bookings', mapped.ref);
        }
      }

      if (!record) {
        const service = body.service as ServiceKey;
        if (!service || !(service in DEFAULT_PRICES)) {
          return res.status(400).json({ error: 'Please select a valid service.' });
        }

        const hours = Number(body.hours);
        if (!Number.isInteger(hours) || hours < 1 || hours > 8) {
          return res.status(400).json({ error: 'Hours must be an integer between 1 and 8.' });
        }

        const requiredStrings = ['name', 'phone', 'email', 'country', 'area', 'date', 'slot'] as const;
        for (const key of requiredStrings) {
          if (typeof body[key] !== 'string' || !body[key].trim()) {
            return res.status(400).json({ error: `Missing required field: ${key}.` });
          }
        }

        const email = String(body.email).trim();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
          return res.status(400).json({ error: 'Please enter a valid customer email address.' });
        }

        const details = body.details;
        const pincode = String(details?.pincode || '').trim();
        const localityArea = String(details?.localityArea || '').trim();
        const city = String(details?.city || body.area || '').trim();

        if (
          !details ||
          typeof details !== 'object' ||
          !String(details.familyName || '').trim() ||
          !String(details.familyPhone || '').trim() ||
          !String(details.address || '').trim()
        ) {
          return res.status(400).json({
            error: 'Family contact name, phone, and street address are required.',
          });
        }

        if (!city || !localityArea || !/^[1-9][0-9]{5}$/.test(pincode)) {
          return res.status(400).json({
            error: 'Please provide a valid city, area/locality, and 6-digit Indian pincode.',
          });
        }

        const urgent = Boolean(body.urgency);
        const breakdown = calculateBookingPrice(DEFAULT_PRICES[service], hours, urgent);
        const ref = await generateBookingRef();
        const createdAt = new Date().toISOString();

        record = {
          ref,
          amount: breakdown.total,
          service,
          name: String(body.name).trim(),
          phone: String(body.phone).trim(),
          email,
          country: String(body.country).trim(),
          area: String(body.area).trim(),
          date: String(body.date).trim(),
          slot: String(body.slot).trim(),
          urgency: urgent,
          hours,
          details: {
            ...details,
            city,
            localityArea,
            pincode,
          },
          status: 'awaiting_payment',
          statusHistory: [
            {
              status: 'awaiting_payment',
              changedAt: createdAt,
              note: 'Booking created',
            },
          ],
          createdAt,
          notificationState: {
            upiByUtr: {},
          },
        };

        // Persist the booking record BEFORE attempting any email delivery
        await store.set('bookings', ref, record);
        if (idempotencyKey) {
          await store.set('idempotency', `booking:${idempotencyKey}`, { ref });
        }
      }

      const adminRecipient = getNotifyRecipient();
      const adminMail = formatAdminBookingEmail(record);
      const customerMail = formatCustomerBookingEmail(record);

      const [adminStatus, customerStatus] = await Promise.all([
        record.notificationState.adminBooking?.sent
          ? Promise.resolve(record.notificationState.adminBooking)
          : safeSend({
              to: adminRecipient,
              replyTo: record.email,
              subject: adminMail.subject,
              text: adminMail.text,
              html: adminMail.html,
              idempotencyKey: `booking-admin-${record.ref}`,
              contextLabel: `admin booking (${record.ref})`,
            }),
        record.notificationState.customerBooking?.sent
          ? Promise.resolve(record.notificationState.customerBooking)
          : safeSend({
              to: record.email,
              replyTo: adminRecipient,
              subject: customerMail.subject,
              text: customerMail.text,
              html: customerMail.html,
              idempotencyKey: `booking-customer-${record.ref}`,
              contextLabel: `customer booking ack (${record.ref})`,
            }),
      ]);

      record.notificationState.adminBooking = adminStatus;
      record.notificationState.customerBooking = customerStatus;

      try {
        await store.set('bookings', record.ref, record);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unknown error';
        console.error(`[NRI Mitra Store] Failed to update booking notificationState (${record.ref}): ${msg}`);
      }

      const notifications: NotificationSummary = {
        admin: adminStatus,
        customer: customerStatus,
      };

      return res.status(201).json({
        ref: record.ref,
        amount: record.amount,
        mailNotified: adminStatus.sent && customerStatus.sent,
        notifications,
      });
    }),
  );

  router.post(
    '/api/bookings/:ref/paid',
    asyncHandler(async (req, res) => {
      const { ref } = req.params;
      const utr = typeof req.body?.utr === 'string' ? req.body.utr.trim() : '';

      if (!utr || !/^[a-zA-Z0-9-]{6,40}$/.test(utr)) {
        return res.status(400).json({ error: 'Please enter a valid UPI transaction ID.' });
      }

      const existing = await store.get<StoredBooking>('bookings', ref);
      if (!existing) {
        return res.status(404).json({ error: 'Booking reference not found.' });
      }

      const isSameUtrRetry = existing.utr === utr && Boolean(existing.paidAt);
      const paidAt = isSameUtrRetry ? existing.paidAt! : new Date().toISOString();

      existing.utr = utr;
      existing.paidAt = paidAt;
      // Never downgrade bookings already verified, assigned, completed, or cancelled
      if (existing.status === 'awaiting_payment' || existing.status === 'payment_verification_pending') {
        const prevStatus = existing.status;
        existing.status = 'payment_verification_pending';
        if (!Array.isArray(existing.statusHistory)) {
          existing.statusHistory = [
            { status: 'awaiting_payment', changedAt: existing.createdAt, note: 'Booking created' },
          ];
        }
        if (!isSameUtrRetry || prevStatus === 'awaiting_payment') {
          existing.statusHistory.push({
            status: 'payment_verification_pending',
            changedAt: paidAt,
            note: `UTR submitted: ${utr}`,
          });
        }
      }
      if (!existing.notificationState) {
        existing.notificationState = { upiByUtr: {} };
      }
      if (!existing.notificationState.upiByUtr) {
        existing.notificationState.upiByUtr = {};
      }

      // Persist the UTR submission BEFORE sending emails
      await store.set('bookings', ref, existing);

      const cachedUtrNotifs = existing.notificationState.upiByUtr[utr] ?? {};
      const adminRecipient = getNotifyRecipient();
      const paymentInput = { ...existing, utr, paidAt };
      const adminMail = formatAdminUpiSubmittedEmail(paymentInput);
      const customerMail = formatCustomerUpiSubmittedEmail(paymentInput);

      const [adminStatus, customerStatus] = await Promise.all([
        cachedUtrNotifs.admin?.sent
          ? Promise.resolve(cachedUtrNotifs.admin)
          : safeSend({
              to: adminRecipient,
              replyTo: existing.email,
              subject: adminMail.subject,
              text: adminMail.text,
              html: adminMail.html,
              idempotencyKey: `upi-admin-${existing.ref}-${utr}`,
              contextLabel: `admin UPI pending (${existing.ref})`,
            }),
        cachedUtrNotifs.customer?.sent
          ? Promise.resolve(cachedUtrNotifs.customer)
          : safeSend({
              to: existing.email,
              replyTo: adminRecipient,
              subject: customerMail.subject,
              text: customerMail.text,
              html: customerMail.html,
              idempotencyKey: `upi-customer-${existing.ref}-${utr}`,
              contextLabel: `customer UPI ack (${existing.ref})`,
            }),
      ]);

      existing.notificationState.upiByUtr[utr] = {
        admin: adminStatus,
        customer: customerStatus,
      };

      try {
        await store.set('bookings', ref, existing);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unknown error';
        console.error(`[NRI Mitra Store] Failed to update UPI notificationState (${ref}): ${msg}`);
      }

      const notifications: NotificationSummary = {
        admin: adminStatus,
        customer: customerStatus,
      };

      return res.json({
        ok: true,
        status: existing.status,
        assignedStatusLabel: 'Payment verification pending — helper will be assigned once verified',
        mailNotified: adminStatus.sent && customerStatus.sent,
        notifications,
      });
    }),
  );

  router.post(
    '/api/contact',
    asyncHandler(async (req, res) => {
      const body = req.body ?? {};
      const idempotencyKey =
        typeof req.get('X-Idempotency-Key') === 'string' && req.get('X-Idempotency-Key')!.trim()
          ? req.get('X-Idempotency-Key')!.trim()
          : typeof body.clientRequestId === 'string' && body.clientRequestId.trim()
            ? body.clientRequestId.trim()
            : '';

      let inquiryRecord: StoredInquiry | null = null;
      if (idempotencyKey) {
        const mapped = await store.get<IdempotencyRef>('idempotency', `contact:${idempotencyKey}`);
        if (mapped?.id) {
          inquiryRecord = await store.get<StoredInquiry>('inquiries', mapped.id);
        }
      }

      if (!inquiryRecord) {
        const name = typeof body.name === 'string' ? body.name.trim() : '';
        const email = typeof body.email === 'string' ? body.email.trim() : '';
        const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
        const area = typeof body.area === 'string' ? body.area.trim() : '';
        const message = typeof body.message === 'string' ? body.message.trim() : '';

        if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || message.length < 5) {
          return res.status(400).json({ error: 'Name, a valid email address, and message are required.' });
        }

        const id = await generateInquiryId();
        const createdAt = new Date().toISOString();
        inquiryRecord = { id, name, email, phone, area, message, createdAt };

        // Persist the inquiry BEFORE attempting email delivery
        await store.set('inquiries', id, inquiryRecord);
        if (idempotencyKey) {
          await store.set('idempotency', `contact:${idempotencyKey}`, { id });
        }
      }

      const adminRecipient = getNotifyRecipient();
      const adminMail = formatAdminInquiryEmail(inquiryRecord);
      const adminStatus = inquiryRecord.adminNotification?.sent
        ? inquiryRecord.adminNotification
        : await sendEmail({
            to: adminRecipient,
            replyTo: inquiryRecord.email,
            subject: adminMail.subject,
            text: adminMail.text,
            html: adminMail.html,
            idempotencyKey: `contact-admin-${inquiryRecord.id}`,
            contextLabel: `admin contact inquiry (${inquiryRecord.id})`,
          })
            .then(toPublicDeliveryStatus)
            .catch((err): EmailDeliveryStatus => ({
              sent: false,
              provider: 'unconfigured',
              error: err instanceof Error ? err.message : 'Email delivery failed',
            }));

      inquiryRecord.adminNotification = adminStatus;

      try {
        await store.set('inquiries', inquiryRecord.id, inquiryRecord);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unknown error';
        console.error(
          `[NRI Mitra Store] Failed to update inquiry notificationState (${inquiryRecord.id}): ${msg}`,
        );
      }

      return res.status(201).json({
        ok: true,
        id: inquiryRecord.id,
        mailNotified: adminStatus.sent,
        notifications: {
          admin: adminStatus,
        } satisfies NotificationSummary,
      });
    }),
  );

  // Admin auth status (publicly checks whether login or initial setup is required; never exposes secrets)
  router.get(
    '/api/admin/auth/status',
    asyncHandler(async (_req, res) => {
      const authMode = await getAdminAuthMode(store);
      return res.json(authMode);
    }),
  );

  // One-time first-run admin password setup when ADMIN_PASSWORD env var is unset
  router.post(
    '/api/admin/setup',
    asyncHandler(async (req, res) => {
      const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
      const rate = loginRateLimiter.consume(clientIp);
      if (!rate.allowed) {
        res.setHeader('Retry-After', String(rate.retryAfterSeconds));
        return res.status(429).json({
          error: 'Too many login attempts. Please try again in 15 minutes.',
        });
      }

      const authMode = await getAdminAuthMode(store);
      if (authMode.envConfigured || authMode.mode !== 'setup') {
        return res.status(403).json({
          error: 'Admin password is already configured.',
        });
      }

      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      if (password.length < 8) {
        return res.status(400).json({
          error: 'Please choose an admin password of at least 8 characters.',
        });
      }

      await store.set('admin', 'credentials', {
        passwordHash: hashAdminPassword(password),
        createdAt: new Date().toISOString(),
      });

      const token = await signAdminToken();
      return res.status(201).json({
        token,
        expiresIn: ADMIN_TOKEN_EXPIRY_SECONDS,
      });
    }),
  );

  router.post(
    '/api/admin/login',
    asyncHandler(async (req, res) => {
      const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
      const rate = loginRateLimiter.consume(clientIp);
      if (!rate.allowed) {
        res.setHeader('Retry-After', String(rate.retryAfterSeconds));
        return res.status(429).json({
          error: 'Too many login attempts. Please try again in 15 minutes.',
        });
      }

      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      const result = await verifyAdminCredentials(store, password);

      if (result.unconfigured) {
        return res.status(409).json({
          error: 'Admin password is not configured yet. Complete initial setup first.',
        });
      }

      if (!result.ok) {
        return res.status(401).json({
          error: 'Incorrect admin password.',
        });
      }

      const token = await signAdminToken();
      return res.json({
        token,
        expiresIn: ADMIN_TOKEN_EXPIRY_SECONDS,
      });
    }),
  );

  // Protect all remaining /api/admin/* endpoints with signed JWT verification
  router.use('/api/admin', (req, res, next) => {
    Promise.resolve(requireAdminAuth(req, res, next)).catch(next);
  });

  router.get(
    '/api/admin/bookings',
    asyncHandler(async (req, res) => {
      const status = typeof req.query.status === 'string' ? req.query.status : '';
      const q = typeof req.query.q === 'string' ? req.query.q : '';
      const allBookings = await store.list<StoredBooking>('bookings');
      const sorted = sortBookingsNewestFirst(allBookings);
      const filtered = filterBookings(sorted, { status, q });
      return res.json({ bookings: filtered });
    }),
  );

  router.patch(
    '/api/admin/bookings/:ref',
    asyncHandler(async (req, res) => {
      const { ref } = req.params;
      const existing = await store.get<StoredBooking>('bookings', ref);
      if (!existing) {
        return res.status(404).json({ error: 'Booking reference not found.' });
      }

      const outcome = applyAdminBookingAction(existing, req.body ?? {});
      if (!outcome.ok) {
        return res.status(400).json({ error: outcome.error });
      }

      const updated = outcome.updated as StoredBooking;

      // Save state & statusHistory BEFORE sending any emails
      await store.set('bookings', ref, updated);

      let notifications: NotificationSummary | undefined;

      if (outcome.emailEvent === 'payment_verified') {
        const adminRecipient = getNotifyRecipient();
        const customerMail = formatCustomerPaymentVerifiedEmail(updated);
        const adminMail = formatAdminPaymentVerifiedEmail(updated);

        const [customerStatus, adminStatus] = await Promise.all([
          safeSend({
            to: updated.email,
            replyTo: adminRecipient,
            subject: customerMail.subject,
            text: customerMail.text,
            html: customerMail.html,
            contextLabel: `customer payment verified (${updated.ref})`,
          }),
          safeSend({
            to: adminRecipient,
            replyTo: updated.email,
            subject: adminMail.subject,
            text: adminMail.text,
            html: adminMail.html,
            contextLabel: `admin payment verified copy (${updated.ref})`,
          }),
        ]);

        updated.notificationState.paymentVerified = {
          admin: adminStatus,
          customer: customerStatus,
        };
        notifications = { admin: adminStatus, customer: customerStatus };

        try {
          await store.set('bookings', ref, updated);
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Unknown error';
          console.error(
            `[NRI Mitra Store] Failed to update paymentVerified notificationState (${ref}): ${msg}`,
          );
        }
      } else if (outcome.emailEvent === 'helper_assigned' && updated.helperName && updated.helperPhone) {
        const adminRecipient = getNotifyRecipient();
        const helperInput = {
          ...updated,
          helperName: updated.helperName,
          helperPhone: updated.helperPhone,
        };
        const customerMail = formatCustomerHelperAssignedEmail(helperInput);
        const adminMail = formatAdminHelperAssignedEmail(helperInput);

        const [customerStatus, adminStatus] = await Promise.all([
          safeSend({
            to: updated.email,
            replyTo: adminRecipient,
            subject: customerMail.subject,
            text: customerMail.text,
            html: customerMail.html,
            contextLabel: `customer helper assigned (${updated.ref})`,
          }),
          safeSend({
            to: adminRecipient,
            replyTo: updated.email,
            subject: adminMail.subject,
            text: adminMail.text,
            html: adminMail.html,
            contextLabel: `admin helper assigned copy (${updated.ref})`,
          }),
        ]);

        updated.notificationState.helperAssigned = {
          admin: adminStatus,
          customer: customerStatus,
        };
        notifications = { admin: adminStatus, customer: customerStatus };

        try {
          await store.set('bookings', ref, updated);
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Unknown error';
          console.error(
            `[NRI Mitra Store] Failed to update helperAssigned notificationState (${ref}): ${msg}`,
          );
        }
      }

      return res.json({
        ok: true,
        booking: updated,
        notifications,
      });
    }),
  );

  router.post(
    '/api/admin/test-email',
    asyncHandler(async (_req, res) => {
      const recipient = getNotifyRecipient();
      const from = getResendFrom();
      const mail = formatAdminTestEmail({
        recipient,
        from,
        timestampIso: new Date().toISOString(),
      });

      const result = await sendEmail({
        to: recipient,
        subject: mail.subject,
        text: mail.text,
        html: mail.html,
        contextLabel: 'admin diagnostic test email',
      });

      const status = result.sent
        ? 200
        : result.provider === 'unconfigured'
          ? 503
          : 502;

      return res.status(status).json({
        ok: result.sent,
        sent: result.sent,
        provider: result.provider,
        recipient: result.recipient,
        from,
        messageId: result.messageId ?? null,
        statusCode: result.statusCode ?? null,
        resend: result.rawResponse ?? null,
        error: result.error ?? null,
      });
    }),
  );

  router.all('/api/admin/*', (_req, res) => {
    return res.status(404).json({ error: 'Admin endpoint not found.' });
  });

  return router;
}

export function createApiApp(store: RecordStore = createStore()) {
  const app = express();
  applySecurityMiddleware(app);
  app.use(express.json({ limit: '1mb' }));
  app.use(createApiRouter(store));
  app.use(globalErrorHandler);
  return app;
}

async function startServer() {
  const app = express();
  const store = createStore();
  applySecurityMiddleware(app);
  app.use(express.json({ limit: '1mb' }));
  app.use(createApiRouter(store));

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Not found');
      }
    });
  }

  app.use(globalErrorHandler);

  const envPresence = getEnvPresence();
  const envSummary = Object.entries(envPresence)
    .map(([key, isSet]) => `${key}=${isSet}`)
    .join(', ');
  console.log(`[NRI Mitra Config] Env status: ${envSummary}`);

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`NRI Mitra server listening on http://0.0.0.0:${port} (storage: ${store.mode})`);
  });
}

const isDirectExecution =
  typeof process.argv[1] === 'string' && path.resolve(process.argv[1]) === __filename;

if (isDirectExecution) {
  startServer();
}
