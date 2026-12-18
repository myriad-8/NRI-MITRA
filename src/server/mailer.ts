import fs from 'fs';
import path from 'path';
import type { EmailDeliveryStatus, ServiceKey, TimeSlot } from '../types/booking';
import { normalizeEnvValue } from './env';

export const LOGO_CID = 'nri-mitra-logo';

export const DEFAULT_NOTIFY_EMAIL = 'sahithikrishna040307@gmail.com';
export const DEFAULT_RESEND_FROM = 'NRI Mitra <onboarding@resend.dev>';
export const VERIFIED_RESEND_FROM = 'NRI Mitra <notifications@nrimitra.app>';

const SUPPORT_PHONE = '+91 93467 88188';
const SUPPORT_HOURS = 'Monday to Sunday, 8:00 AM to 8:00 PM IST';
const SERVICE_AREAS = 'Khammam · Kothagudem · Palwancha, Telangana';
const UPI_HANDLE = '9347524217-2@ybl';
const UPI_PAYEE = 'NRI Mitra';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const BRAND_PALETTE = {
  forestDeep: '#0F2F28',
  tealPrimary: '#143D34',
  sageTint: '#EDF4F0',
  sageBorder: '#C8D8D0',
  sageMuted: '#B8D0C8',
  champagne: '#C7A36B',
  champagneSoft: '#FBF5EA',
  champagneBorder: '#DFC59A',
  champagneInk: '#704B16',
  ivoryCanvas: '#FAF9F6',
  ivoryCard: '#F6F4EE',
  white: '#FFFFFF',
  borderSubtle: '#DCE3DF',
  divider: '#E8EEEA',
  ink: '#17211E',
  inkSecondary: '#35443F',
  inkMuted: '#4B5954',
} as const;

const FONT_STACK_DISPLAY =
  "'Fraunces', Georgia, 'Times New Roman', Times, serif";
const FONT_STACK_BODY =
  "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
const FONT_STACK_MONO =
  "'IBM Plex Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";

const SERVICE_TITLES: Record<ServiceKey, string> = {
  land: 'Land and property monitoring',
  gov: 'Government assistance',
  med: 'Medical assistance',
  visa: 'Visa and passport assistance',
  spec: 'Special request',
};

const SLOT_TITLES: Record<TimeSlot, string> = {
  morning: 'Morning (9:00 AM to 12:00 PM IST)',
  afternoon: 'Afternoon (12:00 PM to 4:00 PM IST)',
  evening: 'Evening (4:00 PM to 7:00 PM IST)',
};

const DETAIL_LABELS: Record<string, string> = {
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
  facilityName: 'Hospital or lab name',
  stage: 'Current application stage',
  courierNeeded: 'Courier needed',
  taskDescription: 'Task description',
  anythingElse: 'Additional notes',
};

export type MailSendResult = EmailDeliveryStatus & {
  recipient: string;
  messageId?: string;
  statusCode?: number;
  rawResponse?: unknown;
};

export type BookingEmailInput = {
  ref: string;
  amount: number;
  service: ServiceKey;
  name: string;
  phone: string;
  email: string;
  country: string;
  area: string;
  date: string;
  slot: string;
  urgency: boolean;
  hours: number;
  details: Record<string, unknown>;
  createdAt: string;
};

export type PaymentEmailInput = BookingEmailInput & {
  utr: string;
  paidAt: string;
};

export type InquiryEmailInput = {
  id: string;
  name: string;
  email: string;
  phone?: string;
  area?: string;
  message: string;
  createdAt: string;
};

export type RenderedEmail = {
  subject: string;
  text: string;
  html: string;
};

type KeyValueRow = [string, unknown];

type HighlightMetric = {
  label: string;
  value: string;
  mono?: boolean;
};

export function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function isValidEmailAddress(email: unknown): email is string {
  return typeof email === 'string' && EMAIL_PATTERN.test(email.trim());
}

export function getResendApiKey(): string | undefined {
  return normalizeEnvValue(process.env.RESEND_API_KEY);
}

export function getNotifyRecipient(): string {
  const configured = normalizeEnvValue(process.env.NOTIFY_EMAIL);
  return isValidEmailAddress(configured) ? configured : DEFAULT_NOTIFY_EMAIL;
}

export function getResendFrom(): string {
  return normalizeEnvValue(process.env.RESEND_FROM) || DEFAULT_RESEND_FROM;
}

let cachedLogoBase64: string | null | undefined;

export function getInlineLogoBase64(): string | null {
  if (cachedLogoBase64 !== undefined) {
    return cachedLogoBase64;
  }
  const candidates = [
    path.resolve(process.cwd(), 'public', 'nri-mitra-logo.png'),
    path.resolve(process.cwd(), 'dist', 'nri-mitra-logo.png'),
  ];
  for (const filePath of candidates) {
    try {
      if (fs.existsSync(filePath)) {
        cachedLogoBase64 = fs.readFileSync(filePath).toString('base64');
        return cachedLogoBase64;
      }
    } catch {
      // Fall back gracefully to URL or monogram badge
    }
  }
  cachedLogoBase64 = null;
  return null;
}

export function getPublicLogoUrl(): string | null {
  const explicit = normalizeEnvValue(process.env.EMAIL_LOGO_URL);
  if (explicit && /^https:\/\//i.test(explicit)) {
    return explicit;
  }
  const appUrl = normalizeEnvValue(process.env.APP_URL);
  if (!appUrl) return null;
  try {
    const parsed = new URL(appUrl);
    if (
      parsed.protocol === 'https:' &&
      parsed.hostname !== 'localhost' &&
      parsed.hostname !== '127.0.0.1'
    ) {
      return `${parsed.origin}/nri-mitra-logo.png`;
    }
  } catch {
    return null;
  }
  return null;
}

function formatRowValue(value: unknown): string {
  if (Array.isArray(value)) {
    return value
      .map((item) => String(item ?? '').trim())
      .filter(Boolean)
      .join(', ');
  }
  return String(value ?? '').trim();
}

function renderKeyValueSection(
  title: string,
  rows: KeyValueRow[],
  fallbackEmptyMessage?: string,
): { text: string; html: string } {
  const cleanRows = rows
    .map(([label, val]): [string, string] => [label, formatRowValue(val)])
    .filter(([, formatted]) => formatted !== '');

  if (cleanRows.length === 0 && !fallbackEmptyMessage) {
    return { text: '', html: '' };
  }

  const textLines =
    cleanRows.length > 0
      ? cleanRows.map(([label, val]) => `- ${label}: ${val}`).join('\n')
      : `- ${fallbackEmptyMessage}`;

  const rowsHtml =
    cleanRows.length > 0
      ? cleanRows
          .map(
            ([label, val], idx) => `<tr>
              <td style="padding:10px 14px 10px 0;border-top:${
                idx === 0 ? 'none' : `1px solid ${BRAND_PALETTE.divider}`
              };color:${BRAND_PALETTE.inkMuted};font-family:${FONT_STACK_BODY};font-size:13px;line-height:1.45;vertical-align:top;width:38%;font-weight:500;">${escapeHtml(
                label,
              )}</td>
              <td style="padding:10px 0;border-top:${
                idx === 0 ? 'none' : `1px solid ${BRAND_PALETTE.divider}`
              };color:${BRAND_PALETTE.ink};font-family:${FONT_STACK_BODY};font-size:13px;line-height:1.5;vertical-align:top;font-weight:600;word-break:break-word;">${escapeHtml(
                val,
              ).replace(/\n/g, '<br />')}</td>
            </tr>`,
          )
          .join('')
      : `<tr>
          <td style="padding:10px 0;color:${BRAND_PALETTE.inkMuted};font-family:${FONT_STACK_BODY};font-size:13px;line-height:1.5;">${escapeHtml(
            fallbackEmptyMessage,
          )}</td>
        </tr>`;

  return {
    text: `${title.toUpperCase()}\n${textLines}`,
    html: `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;width:100%;margin:0 0 16px;background:${BRAND_PALETTE.ivoryCard};border:1px solid ${BRAND_PALETTE.borderSubtle};border-radius:10px;">
      <tr>
        <td style="padding:14px 18px 8px;border-bottom:1px solid ${BRAND_PALETTE.divider};">
          <p style="margin:0;font-family:${FONT_STACK_BODY};font-size:11px;letter-spacing:0.08em;text-transform:uppercase;color:${BRAND_PALETTE.tealPrimary};font-weight:700;">${escapeHtml(
            title,
          )}</p>
        </td>
      </tr>
      <tr>
        <td style="padding:4px 18px 10px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;width:100%;">
            ${rowsHtml}
          </table>
        </td>
      </tr>
    </table>`,
  };
}

function renderHighlightMetricsHtml(metrics: HighlightMetric[]): string {
  if (metrics.length === 0) return '';
  const widthPct = Math.floor(100 / metrics.length);
  const cells = metrics
    .map(
      (item, idx) => `<td style="width:${widthPct}%;padding:${
        idx === 0 ? '0 6px 0 0' : idx === metrics.length - 1 ? '0 0 0 6px' : '0 6px'
      };vertical-align:top;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;width:100%;background:${BRAND_PALETTE.white};border:1px solid ${BRAND_PALETTE.champagneBorder};border-radius:10px;">
          <tr>
            <td style="padding:12px 14px;">
              <p style="margin:0 0 4px;font-family:${FONT_STACK_BODY};font-size:11px;letter-spacing:0.05em;text-transform:uppercase;color:${BRAND_PALETTE.inkMuted};font-weight:600;">${escapeHtml(
                item.label,
              )}</p>
              <p style="margin:0;font-family:${
                item.mono ? FONT_STACK_MONO : FONT_STACK_DISPLAY
              };font-size:16px;line-height:1.3;color:${BRAND_PALETTE.tealPrimary};font-weight:700;word-break:break-word;">${escapeHtml(
                item.value,
              )}</p>
            </td>
          </tr>
        </table>
      </td>`,
    )
    .join('');

  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;width:100%;margin:0 0 18px;">
    <tr>${cells}</tr>
  </table>`;
}

function renderStatusCalloutHtml(options: {
  title: string;
  detail: string;
  tone: 'sage' | 'champagne';
}): string {
  const isChampagne = options.tone === 'champagne';
  const bg = isChampagne ? BRAND_PALETTE.champagneSoft : BRAND_PALETTE.sageTint;
  const border = isChampagne ? BRAND_PALETTE.champagneBorder : BRAND_PALETTE.sageBorder;
  const accent = isChampagne ? BRAND_PALETTE.champagneInk : BRAND_PALETTE.tealPrimary;

  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;width:100%;margin:0 0 18px;background:${bg};border:1px solid ${border};border-left:4px solid ${
    isChampagne ? BRAND_PALETTE.champagne : BRAND_PALETTE.tealPrimary
  };border-radius:10px;">
    <tr>
      <td style="padding:13px 16px;">
        <p style="margin:0 0 3px;font-family:${FONT_STACK_BODY};font-size:13px;font-weight:700;color:${accent};">${escapeHtml(
          options.title,
        )}</p>
        <p style="margin:0;font-family:${FONT_STACK_BODY};font-size:13px;line-height:1.5;color:${BRAND_PALETTE.inkSecondary};">${escapeHtml(
          options.detail,
        )}</p>
      </td>
    </tr>
  </table>`;
}

function renderNextStepsCardHtml(title: string, steps: string[]): string {
  const items = steps
    .map(
      (step, index) => `<tr>
        <td style="padding:7px 10px 7px 0;vertical-align:top;width:28px;font-family:${FONT_STACK_MONO};font-size:12px;font-weight:700;color:${BRAND_PALETTE.tealPrimary};">0${
          index + 1
        }</td>
        <td style="padding:6px 0;vertical-align:top;font-family:${FONT_STACK_BODY};font-size:13px;line-height:1.55;color:${BRAND_PALETTE.inkSecondary};">${escapeHtml(
          step,
        )}</td>
      </tr>`,
    )
    .join('');

  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;width:100%;margin:0 0 16px;background:${BRAND_PALETTE.white};border:1px solid ${BRAND_PALETTE.sageBorder};border-radius:10px;">
    <tr>
      <td style="padding:14px 18px;">
        <p style="margin:0 0 8px;font-family:${FONT_STACK_DISPLAY};font-size:15px;font-weight:600;color:${BRAND_PALETTE.tealPrimary};">${escapeHtml(
          title,
        )}</p>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;width:100%;">
          ${items}
        </table>
      </td>
    </tr>
  </table>`;
}

function buildBrandEmailShell(options: {
  preheader: string;
  eyebrow: string;
  heading: string;
  intro: string;
  metrics?: HighlightMetric[];
  callout?: { title: string; detail: string; tone: 'sage' | 'champagne' };
  sectionsHtml: string[];
  extraHtml?: string;
  closingNote?: string;
}): string {
  const explicitUrl = normalizeEnvValue(process.env.EMAIL_LOGO_URL);
  const hasInlineLogo = Boolean(getInlineLogoBase64());
  const logoSrc =
    explicitUrl && /^https:\/\//i.test(explicitUrl)
      ? explicitUrl
      : hasInlineLogo
        ? `cid:${LOGO_CID}`
        : getPublicLogoUrl();
  const supportEmail = getNotifyRecipient();

  const logoCell = logoSrc
    ? `<td style="width:54px;vertical-align:middle;padding-right:14px;">
        <img src="${escapeHtml(logoSrc)}" width="42" height="42" alt="NRI Mitra" style="display:block;width:42px;height:42px;border-radius:10px;border:1px solid ${BRAND_PALETTE.champagne};background:${BRAND_PALETTE.ivoryCanvas};" />
      </td>`
    : `<td style="width:52px;vertical-align:middle;padding-right:14px;">
        <table role="presentation" cellpadding="0" cellspacing="0" style="border-collapse:collapse;width:40px;height:40px;background:${BRAND_PALETTE.ivoryCanvas};border:1px solid ${BRAND_PALETTE.champagne};border-radius:10px;">
          <tr>
            <td align="center" valign="middle" style="font-family:${FONT_STACK_DISPLAY};font-size:15px;font-weight:700;color:${BRAND_PALETTE.tealPrimary};line-height:40px;">NM</td>
          </tr>
        </table>
      </td>`;

  const metricsHtml = options.metrics ? renderHighlightMetricsHtml(options.metrics) : '';
  const calloutHtml = options.callout ? renderStatusCalloutHtml(options.callout) : '';
  const closingHtml = options.closingNote
    ? `<p style="margin:14px 0 0;font-family:${FONT_STACK_BODY};font-size:13px;line-height:1.6;color:${BRAND_PALETTE.inkMuted};">${escapeHtml(
        options.closingNote,
      )}</p>`
    : '';

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="x-apple-disable-message-reformatting" />
    <title>${escapeHtml(options.heading)} · NRI Mitra</title>
  </head>
  <body style="margin:0;padding:0;background-color:${BRAND_PALETTE.ivoryCanvas};font-family:${FONT_STACK_BODY};color:${BRAND_PALETTE.ink};">
    <span style="display:none;max-height:0;max-width:0;overflow:hidden;opacity:0;mso-hide:all;">${escapeHtml(
      options.preheader,
    )}</span>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;width:100%;background-color:${BRAND_PALETTE.ivoryCanvas};">
      <tr>
        <td align="center" style="padding:28px 12px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;width:100%;max-width:620px;background-color:${BRAND_PALETTE.white};border:1px solid ${BRAND_PALETTE.borderSubtle};border-radius:14px;overflow:hidden;">
            <tr>
              <td style="background-color:${BRAND_PALETTE.tealPrimary};padding:22px 26px;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;width:100%;">
                  <tr>
                    ${logoCell}
                    <td style="vertical-align:middle;">
                      <p style="margin:0;font-family:${FONT_STACK_BODY};font-size:11px;letter-spacing:0.1em;text-transform:uppercase;color:${BRAND_PALETTE.champagne};font-weight:700;">NRI Mitra · ${escapeHtml(
                        options.eyebrow,
                      )}</p>
                      <h1 style="margin:4px 0 0;font-family:${FONT_STACK_DISPLAY};font-size:21px;line-height:1.25;font-weight:600;color:${BRAND_PALETTE.white};">${escapeHtml(
                        options.heading,
                      )}</h1>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="height:3px;line-height:3px;font-size:3px;background-color:${BRAND_PALETTE.champagne};">&nbsp;</td>
            </tr>
            <tr>
              <td style="padding:24px 26px;">
                <p style="margin:0 0 18px;font-family:${FONT_STACK_BODY};font-size:14px;line-height:1.65;color:${BRAND_PALETTE.inkSecondary};">${escapeHtml(
                  options.intro,
                )}</p>
                ${metricsHtml}
                ${calloutHtml}
                ${options.sectionsHtml.filter(Boolean).join('')}
                ${options.extraHtml || ''}
                ${closingHtml}
              </td>
            </tr>
            <tr>
              <td style="background-color:${BRAND_PALETTE.sageTint};border-top:1px solid ${BRAND_PALETTE.borderSubtle};padding:18px 26px;">
                <p style="margin:0 0 4px;font-family:${FONT_STACK_DISPLAY};font-size:14px;font-weight:600;color:${BRAND_PALETTE.tealPrimary};">NRI Mitra · Trusted Local Help for NRI Families</p>
                <p style="margin:0 0 4px;font-family:${FONT_STACK_BODY};font-size:12px;line-height:1.55;color:${BRAND_PALETTE.inkSecondary};">Service Areas: ${SERVICE_AREAS}</p>
                <p style="margin:0 0 4px;font-family:${FONT_STACK_BODY};font-size:12px;line-height:1.55;color:${BRAND_PALETTE.inkSecondary};">Phone &amp; WhatsApp: ${SUPPORT_PHONE} · ${SUPPORT_HOURS}</p>
                <p style="margin:0;font-family:${FONT_STACK_BODY};font-size:12px;line-height:1.55;color:${BRAND_PALETTE.inkMuted};">Coordination Desk: ${escapeHtml(
                  supportEmail,
                )}</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

function buildLocationParts(booking: BookingEmailInput) {
  const d = booking.details || {};
  const city = String(d.city || booking.area || '').trim();
  const locality = String(d.localityArea || '').trim();
  const pincode = String(d.pincode || '').trim();
  const streetAddress = String(d.address || '').trim();
  const fullLocation = [streetAddress, locality, city, pincode ? `PIN ${pincode}` : '']
    .filter(Boolean)
    .join(', ');
  return { city, locality, pincode, streetAddress, fullLocation };
}

function extractExtraDetailRows(details: Record<string, unknown>): KeyValueRow[] {
  return Object.entries(details || {})
    .filter(
      ([k, v]) =>
        !['familyName', 'familyPhone', 'address', 'city', 'localityArea', 'pincode'].includes(k) &&
        formatRowValue(v) !== '',
    )
    .map(([k, v]): KeyValueRow => [DETAIL_LABELS[k] || k, v]);
}

function formatDuration(hours: number): string {
  return `${hours} ${hours === 1 ? 'hour' : 'hours'}`;
}

export function formatAdminBookingEmail(booking: BookingEmailInput): RenderedEmail {
  const serviceTitle = SERVICE_TITLES[booking.service] ?? booking.service;
  const slotTitle = SLOT_TITLES[booking.slot as TimeSlot] ?? booking.slot;
  const d = booking.details || {};
  const { city, locality, pincode, streetAddress, fullLocation } = buildLocationParts(booking);

  const scheduleSection = renderKeyValueSection('Schedule & Pricing', [
    ['Booking reference', booking.ref],
    ['Service name', serviceTitle],
    ['Booking date', booking.date],
    ['Time slot', slotTitle],
    ['Duration', formatDuration(booking.hours)],
    ['Urgency', booking.urgency ? 'Urgent (+20% priority)' : 'Standard'],
    ['Total amount', `Rs ${booking.amount}`],
    ['Payment status', 'Awaiting UPI payment'],
    ['Submitted at (UTC)', booking.createdAt],
  ]);

  const customerSection = renderKeyValueSection('Customer Contact (Abroad)', [
    ['Full name', booking.name],
    ['Email address', booking.email],
    ['WhatsApp / phone', booking.phone],
    ['Country of residence', booking.country],
  ]);

  const locationSection = renderKeyValueSection('Family Contact & Service Location', [
    ['Family contact name', d.familyName],
    ['Family contact phone', d.familyPhone],
    ['Service city', city],
    ['Area / locality', locality],
    ['PIN code', pincode],
    ['Street address & landmark', streetAddress],
    ['Complete service address', fullLocation],
  ]);

  const notesSection = renderKeyValueSection(
    'Service-Specific Details & Notes',
    extractExtraDetailRows(d),
    'No additional service notes were provided.',
  );

  const textBody = [
    'NRI Mitra — New Booking Request (Awaiting UPI Payment)',
    '',
    scheduleSection.text,
    '',
    customerSection.text,
    '',
    locationSection.text,
    '',
    notesSection.text,
  ]
    .filter(Boolean)
    .join('\n');

  return {
    subject: `[NRI Mitra] New Booking — ${booking.ref} (${serviceTitle})`,
    text: textBody,
    html: buildBrandEmailShell({
      preheader: `New ${serviceTitle} booking ${booking.ref} for ${city || booking.area} (Rs ${booking.amount})`,
      eyebrow: 'Admin Booking Alert',
      heading: `New Booking Request (${booking.ref})`,
      intro:
        'A customer has completed the booking wizard and received UPI payment instructions. Review the full details below.',
      metrics: [
        { label: 'Booking Reference', value: booking.ref, mono: true },
        { label: 'Total Amount', value: `Rs ${booking.amount}` },
        { label: 'Urgency', value: booking.urgency ? 'Urgent (+20%)' : 'Standard' },
      ],
      callout: {
        title: 'Payment Status: Awaiting UPI Transfer',
        detail:
          'Do not assign a helper until the customer submits their UTR and payment receipt is verified.',
        tone: 'champagne',
      },
      sectionsHtml: [scheduleSection.html, customerSection.html, locationSection.html, notesSection.html],
      closingNote: `Reply directly to contact ${booking.name} (${booking.email}) or message via WhatsApp at ${booking.phone}.`,
    }),
  };
}

export function formatCustomerBookingEmail(booking: BookingEmailInput): RenderedEmail {
  const serviceTitle = SERVICE_TITLES[booking.service] ?? booking.service;
  const slotTitle = SLOT_TITLES[booking.slot as TimeSlot] ?? booking.slot;
  const { fullLocation } = buildLocationParts(booking);

  const summarySection = renderKeyValueSection('Booking Request Summary', [
    ['Booking reference', booking.ref],
    ['Selected service', serviceTitle],
    ['Preferred date', booking.date],
    ['Time slot', slotTitle],
    ['Duration', formatDuration(booking.hours)],
    ['Priority', booking.urgency ? 'Urgent (+20% priority)' : 'Standard'],
    ['Service location', fullLocation],
    ['Total amount due', `Rs ${booking.amount}`],
    ['Request status', 'Received — pending UPI payment & verification'],
  ]);

  const nextSteps = [
    `Complete the UPI payment of Rs ${booking.amount} to ${UPI_HANDLE} (${UPI_PAYEE}) and include note ${booking.ref}.`,
    'Enter your UPI transaction ID (UTR) on Step 6 of the booking screen and submit it for review.',
    'Once our coordinator verifies payment, we assign a trained local helper and share your doorstep arrival code on WhatsApp.',
  ];

  const textBody = [
    `Hello ${booking.name},`,
    '',
    'Thank you for choosing NRI Mitra. We have received your booking request.',
    'Please note: Your visit and helper assignment are pending UPI payment and verification.',
    '',
    summarySection.text,
    '',
    'NEXT STEPS',
    ...nextSteps.map((s, idx) => `${idx + 1}. ${s}`),
    '',
    `Need help? WhatsApp or call ${SUPPORT_PHONE} (${SUPPORT_HOURS}), or reply to this email.`,
  ].join('\n');

  return {
    subject: `Booking Request Received — ${booking.ref} (${serviceTitle}) | NRI Mitra`,
    text: textBody,
    html: buildBrandEmailShell({
      preheader: `Thank you for choosing NRI Mitra. Booking request ${booking.ref} received (Rs ${booking.amount}).`,
      eyebrow: 'Booking Request Received',
      heading: `We Received Your Request (${booking.ref})`,
      intro: `Hello ${booking.name}, thank you for choosing NRI Mitra to support your family back home. Your booking request has been recorded and is awaiting payment verification before helper assignment.`,
      metrics: [
        { label: 'Booking Reference', value: booking.ref, mono: true },
        { label: 'Amount Due (UPI)', value: `Rs ${booking.amount}` },
        { label: 'Service City', value: booking.area },
      ],
      callout: {
        title: 'Status: Pending Payment & Coordinator Assignment',
        detail:
          'Your booking is not fully confirmed until UPI payment is submitted and verified by our local desk.',
        tone: 'sage',
      },
      sectionsHtml: [summarySection.html],
      extraHtml: renderNextStepsCardHtml('Next steps to confirm your visit', nextSteps),
      closingNote: `Questions or schedule changes? Message us anytime on WhatsApp at ${SUPPORT_PHONE} or reply directly to this email.`,
    }),
  };
}

export function formatAdminUpiSubmittedEmail(payment: PaymentEmailInput): RenderedEmail {
  const serviceTitle = SERVICE_TITLES[payment.service] ?? payment.service;
  const slotTitle = SLOT_TITLES[payment.slot as TimeSlot] ?? payment.slot;
  const d = payment.details || {};
  const { city, locality, pincode, streetAddress, fullLocation } = buildLocationParts(payment);

  const txSection = renderKeyValueSection('UPI Transaction Details', [
    ['Booking reference', payment.ref],
    ['Payment status', 'Payment verification is pending'],
    ['UTR / transaction ID', payment.utr],
    ['Amount submitted', `Rs ${payment.amount}`],
    ['Submitted at (UTC)', payment.paidAt],
  ]);

  const bookingSection = renderKeyValueSection('Customer & Visit Details', [
    ['Customer full name', payment.name],
    ['Customer email', payment.email],
    ['Customer WhatsApp', payment.phone],
    ['Customer country', payment.country],
    ['Selected service', serviceTitle],
    ['Scheduled date & slot', `${payment.date} · ${slotTitle}`],
    ['Duration & priority', `${formatDuration(payment.hours)} · ${payment.urgency ? 'Urgent' : 'Standard'}`],
    ['Family contact', `${String(d.familyName || '').trim()} · ${String(d.familyPhone || '').trim()}`],
    ['City / Area / PIN', `${city} / ${locality} / ${pincode}`],
    ['Street address', streetAddress],
    ['Complete address', fullLocation],
  ]);

  const textBody = [
    `NRI Mitra — UPI Reference Submitted for ${payment.ref}`,
    'IMPORTANT: Payment verification is pending. Verify receipt in your UPI statement before assigning a helper.',
    '',
    txSection.text,
    '',
    bookingSection.text,
  ].join('\n');

  return {
    subject: `[NRI Mitra] UPI Reference Submitted (Verification Pending) — ${payment.ref}`,
    text: textBody,
    html: buildBrandEmailShell({
      preheader: `UTR ${payment.utr} submitted for ${payment.ref} (Rs ${payment.amount}) — verification pending.`,
      eyebrow: 'Admin Payment Verification',
      heading: `UPI Reference Submitted (${payment.ref})`,
      intro:
        'A customer has submitted a UPI transaction reference. Please check your bank or UPI statement before confirming the booking or dispatching a helper.',
      metrics: [
        { label: 'Booking Reference', value: payment.ref, mono: true },
        { label: 'Submitted UTR', value: payment.utr, mono: true },
        { label: 'Amount', value: `Rs ${payment.amount}` },
      ],
      callout: {
        title: 'Payment Verification Is Pending',
        detail:
          'Never treat this booking as paid solely from UTR submission. Confirm credit in your UPI account, then assign a helper.',
        tone: 'champagne',
      },
      sectionsHtml: [txSection.html, bookingSection.html],
      closingNote:
        'Once verified, assign the local helper and send the doorstep arrival code to the customer and family contact via WhatsApp.',
    }),
  };
}

export function formatCustomerUpiSubmittedEmail(payment: PaymentEmailInput): RenderedEmail {
  const serviceTitle = SERVICE_TITLES[payment.service] ?? payment.service;
  const slotTitle = SLOT_TITLES[payment.slot as TimeSlot] ?? payment.slot;
  const { fullLocation } = buildLocationParts(payment);

  const txSection = renderKeyValueSection('Submitted Payment Reference', [
    ['Booking reference', payment.ref],
    ['UPI transaction ID (UTR)', payment.utr],
    ['Amount submitted', `Rs ${payment.amount}`],
    ['Submission timestamp (UTC)', payment.paidAt],
    ['Verification status', 'Payment verification is pending'],
  ]);

  const visitSection = renderKeyValueSection('Scheduled Service Summary', [
    ['Selected service', serviceTitle],
    ['Preferred date & slot', `${payment.date} · ${slotTitle}`],
    ['Duration', formatDuration(payment.hours)],
    ['Service address', fullLocation],
  ]);

  const nextSteps = [
    'Our coordinator is matching your submitted UTR against our UPI account statement.',
    'Once payment verification succeeds, we assign a verified, trained helper for your family.',
    'You and your family contact will receive your unique doorstep arrival code on WhatsApp before the visit.',
  ];

  const textBody = [
    `Hello ${payment.name},`,
    '',
    `Thank you for submitting your UPI transaction ID (${payment.utr}) for booking ${payment.ref}.`,
    'Important: Payment verification is pending while our coordinator checks the transfer.',
    '',
    txSection.text,
    '',
    visitSection.text,
    '',
    'WHAT HAPPENS NEXT',
    ...nextSteps.map((s, idx) => `${idx + 1}. ${s}`),
    '',
    `Need urgent assistance? Message us on WhatsApp at ${SUPPORT_PHONE} (${SUPPORT_HOURS}).`,
  ].join('\n');

  return {
    subject: `UPI Reference Received (Verification Pending) — ${payment.ref} | NRI Mitra`,
    text: textBody,
    html: buildBrandEmailShell({
      preheader: `We received UTR ${payment.utr} for ${payment.ref}. Payment verification is pending.`,
      eyebrow: 'Payment Verification Pending',
      heading: `UPI Reference Received (${payment.ref})`,
      intro: `Hello ${payment.name}, thank you for submitting your UPI payment reference. Payment verification is pending while our local coordination desk confirms the transfer.`,
      metrics: [
        { label: 'Booking Reference', value: payment.ref, mono: true },
        { label: 'Submitted UTR', value: payment.utr, mono: true },
        { label: 'Amount', value: `Rs ${payment.amount}` },
      ],
      callout: {
        title: 'Payment Verification Is Pending',
        detail:
          'Helper assignment begins only after our team verifies your UPI reference. No further action is needed unless we contact you.',
        tone: 'champagne',
      },
      sectionsHtml: [txSection.html, visitSection.html],
      extraHtml: renderNextStepsCardHtml('What happens next', nextSteps),
      closingNote: `For updates or assistance, reply to this email or WhatsApp us at ${SUPPORT_PHONE} (${SUPPORT_HOURS}).`,
    }),
  };
}

export function formatAdminInquiryEmail(inquiry: InquiryEmailInput): RenderedEmail {
  const senderSection = renderKeyValueSection('Sender & Inquiry Details', [
    ['Inquiry ID', inquiry.id],
    ['Full name', inquiry.name],
    ['Email address', inquiry.email],
    ['Phone / WhatsApp', inquiry.phone?.trim() || 'Not provided'],
    ['Service area', inquiry.area?.trim() || 'Not specified'],
    ['Message', inquiry.message],
    ['Submitted at (UTC)', inquiry.createdAt],
  ]);

  const textBody = [
    'NRI Mitra — New Contact Us Inquiry',
    '',
    senderSection.text,
  ].join('\n');

  return {
    subject: `[NRI Mitra] Contact Inquiry — ${inquiry.id} (${inquiry.name})`,
    text: textBody,
    html: buildBrandEmailShell({
      preheader: `Contact inquiry ${inquiry.id} from ${inquiry.name}${inquiry.area ? ` (${inquiry.area})` : ''}`,
      eyebrow: 'Contact Us Inquiry',
      heading: `New Website Inquiry (${inquiry.id})`,
      intro: 'A visitor submitted an inquiry through the NRI Mitra Contact Us form.',
      metrics: [
        { label: 'Inquiry ID', value: inquiry.id, mono: true },
        { label: 'Area', value: inquiry.area?.trim() || 'General' },
      ],
      callout: {
        title: `Reply-To configured for ${inquiry.name}`,
        detail: 'Replying directly to this email will respond to the sender.',
        tone: 'sage',
      },
      sectionsHtml: [senderSection.html],
    }),
  };
}

export function formatCustomerPaymentVerifiedEmail(
  booking: BookingEmailInput & { utr?: string; paidAt?: string },
): RenderedEmail {
  const serviceTitle = SERVICE_TITLES[booking.service] ?? booking.service;
  const slotTitle = SLOT_TITLES[booking.slot as TimeSlot] ?? booking.slot;
  const { fullLocation } = buildLocationParts(booking);

  const summarySection = renderKeyValueSection('Verified Payment & Visit Summary', [
    ['Booking reference', booking.ref],
    ['Payment status', 'Payment received and verified'],
    ['Amount paid', `Rs ${booking.amount}`],
    ['UPI reference (UTR)', booking.utr || 'Verified manually'],
    ['Selected service', serviceTitle],
    ['Scheduled date & slot', `${booking.date} · ${slotTitle}`],
    ['Duration', formatDuration(booking.hours)],
    ['Service address', fullLocation],
  ]);

  const nextSteps = [
    'Your payment has been received and confirmed by our local coordination desk.',
    'We are now assigning a verified, trained local helper in your area.',
    'You will receive another email and WhatsApp message with your helper’s name, phone number, and doorstep arrival code.',
  ];

  const textBody = [
    `Hello ${booking.name},`,
    '',
    `Payment received for booking ${booking.ref}.`,
    'Thank you. Our coordination desk has verified your UPI payment and is now assigning a verified helper for your visit.',
    '',
    summarySection.text,
    '',
    'WHAT HAPPENS NEXT',
    ...nextSteps.map((s, idx) => `${idx + 1}. ${s}`),
    '',
    `Need help? Message us on WhatsApp at ${SUPPORT_PHONE} (${SUPPORT_HOURS}).`,
  ].join('\n');

  return {
    subject: `Payment Received — ${booking.ref} (${serviceTitle}) | NRI Mitra`,
    text: textBody,
    html: buildBrandEmailShell({
      preheader: `Payment received for booking ${booking.ref} (Rs ${booking.amount}). We are assigning your helper now.`,
      eyebrow: 'Payment Received',
      heading: `Payment Received (${booking.ref})`,
      intro: `Hello ${booking.name}, we are pleased to confirm that your payment of Rs ${booking.amount} has been received and verified. Our local coordinator is now assigning your helper.`,
      metrics: [
        { label: 'Booking Reference', value: booking.ref, mono: true },
        { label: 'Amount Received', value: `Rs ${booking.amount}` },
        { label: 'Service City', value: booking.area },
      ],
      callout: {
        title: 'Payment Received — Helper Assignment in Progress',
        detail:
          'We will send you and your family contact the assigned helper’s name, phone number, and doorstep arrival code shortly.',
        tone: 'sage',
      },
      sectionsHtml: [summarySection.html],
      extraHtml: renderNextStepsCardHtml('What happens next', nextSteps),
      closingNote: `For updates or schedule questions, reply to this email or WhatsApp us at ${SUPPORT_PHONE}.`,
    }),
  };
}

export function formatAdminPaymentVerifiedEmail(
  booking: BookingEmailInput & { utr?: string; paidAt?: string },
): RenderedEmail {
  const serviceTitle = SERVICE_TITLES[booking.service] ?? booking.service;
  const slotTitle = SLOT_TITLES[booking.slot as TimeSlot] ?? booking.slot;
  const { fullLocation } = buildLocationParts(booking);

  const section = renderKeyValueSection('Verified Booking Copy', [
    ['Booking reference', booking.ref],
    ['Payment status', 'Payment received (verified by admin)'],
    ['Amount', `Rs ${booking.amount}`],
    ['UTR', booking.utr || 'Manual verification'],
    ['Customer', `${booking.name} (${booking.email} · ${booking.phone})`],
    ['Service', serviceTitle],
    ['Schedule', `${booking.date} · ${slotTitle}`],
    ['Service address', fullLocation],
  ]);

  const textBody = [
    `NRI Mitra Admin Copy — Payment Received for ${booking.ref}`,
    '',
    section.text,
  ].join('\n');

  return {
    subject: `[NRI Mitra] Payment Verified — ${booking.ref} (${booking.name})`,
    text: textBody,
    html: buildBrandEmailShell({
      preheader: `Payment verified for ${booking.ref} (Rs ${booking.amount}). Ready to assign helper.`,
      eyebrow: 'Admin Copy · Payment Verified',
      heading: `Payment Verified (${booking.ref})`,
      intro:
        'You marked this booking as payment verified and the customer has been emailed a "Payment received" confirmation.',
      metrics: [
        { label: 'Booking Reference', value: booking.ref, mono: true },
        { label: 'Amount Verified', value: `Rs ${booking.amount}` },
        { label: 'Next Step', value: 'Assign Helper' },
      ],
      callout: {
        title: 'Next Action: Assign a Verified Helper',
        detail:
          'Assign the local helper’s name and phone number in the /admin dashboard to notify the customer.',
        tone: 'sage',
      },
      sectionsHtml: [section.html],
    }),
  };
}

export function formatCustomerHelperAssignedEmail(
  booking: BookingEmailInput & { helperName: string; helperPhone: string },
): RenderedEmail {
  const serviceTitle = SERVICE_TITLES[booking.service] ?? booking.service;
  const slotTitle = SLOT_TITLES[booking.slot as TimeSlot] ?? booking.slot;
  const d = booking.details || {};
  const { fullLocation } = buildLocationParts(booking);

  const helperSection = renderKeyValueSection('Assigned Local Helper', [
    ['Helper name', booking.helperName],
    ['Helper phone', booking.helperPhone],
    ['Booking reference', booking.ref],
    ['Service', serviceTitle],
    ['Scheduled date & slot', `${booking.date} · ${slotTitle}`],
    ['Duration', formatDuration(booking.hours)],
    ['Family contact', `${String(d.familyName || '').trim()} · ${String(d.familyPhone || '').trim()}`],
    ['Service address', fullLocation],
  ]);

  const nextSteps = [
    `${booking.helperName} (${booking.helperPhone}) is scheduled to visit during your ${booking.date} (${slotTitle}) window.`,
    'Your family contact will receive a unique 4-digit doorstep arrival code on WhatsApp to verify the helper at the door.',
    'Once the visit is complete, we share photo updates and a short summary directly with you.',
  ];

  const textBody = [
    `Hello ${booking.name},`,
    '',
    `A verified local helper has been assigned for your NRI Mitra booking ${booking.ref}.`,
    `Helper Name: ${booking.helperName}`,
    `Helper Phone: ${booking.helperPhone}`,
    '',
    helperSection.text,
    '',
    'WHAT HAPPENS NEXT',
    ...nextSteps.map((s, idx) => `${idx + 1}. ${s}`),
    '',
    `Need assistance? Message us on WhatsApp at ${SUPPORT_PHONE} (${SUPPORT_HOURS}).`,
  ].join('\n');

  return {
    subject: `Helper Assigned — ${booking.ref} (${booking.helperName}) | NRI Mitra`,
    text: textBody,
    html: buildBrandEmailShell({
      preheader: `${booking.helperName} (${booking.helperPhone}) has been assigned to booking ${booking.ref}.`,
      eyebrow: 'Helper Assigned',
      heading: `Helper Assigned (${booking.ref})`,
      intro: `Hello ${booking.name}, we have assigned a verified, trained local helper for your family visit. Please keep the helper contact details below handy.`,
      metrics: [
        { label: 'Booking Reference', value: booking.ref, mono: true },
        { label: 'Assigned Helper', value: booking.helperName },
        { label: 'Helper Phone', value: booking.helperPhone, mono: true },
      ],
      callout: {
        title: `Assigned Helper: ${booking.helperName} · ${booking.helperPhone}`,
        detail:
          'For safety, your family contact should verify the doorstep arrival code shared via WhatsApp before letting anyone inside.',
        tone: 'sage',
      },
      sectionsHtml: [helperSection.html],
      extraHtml: renderNextStepsCardHtml('What to expect on visit day', nextSteps),
      closingNote: `Need to adjust timing or share gate instructions? Call or WhatsApp ${SUPPORT_PHONE}, or contact ${booking.helperName} on ${booking.helperPhone}.`,
    }),
  };
}

export function formatAdminHelperAssignedEmail(
  booking: BookingEmailInput & { helperName: string; helperPhone: string },
): RenderedEmail {
  const serviceTitle = SERVICE_TITLES[booking.service] ?? booking.service;
  const slotTitle = SLOT_TITLES[booking.slot as TimeSlot] ?? booking.slot;
  const d = booking.details || {};
  const { fullLocation } = buildLocationParts(booking);

  const section = renderKeyValueSection('Helper Assignment Record', [
    ['Booking reference', booking.ref],
    ['Assigned helper', booking.helperName],
    ['Helper phone', booking.helperPhone],
    ['Customer', `${booking.name} (${booking.email} · ${booking.phone})`],
    ['Family contact', `${String(d.familyName || '').trim()} · ${String(d.familyPhone || '').trim()}`],
    ['Service', serviceTitle],
    ['Schedule', `${booking.date} · ${slotTitle}`],
    ['Service address', fullLocation],
  ]);

  const textBody = [
    `NRI Mitra Admin Copy — Helper Assigned for ${booking.ref}`,
    `Helper: ${booking.helperName} (${booking.helperPhone})`,
    '',
    section.text,
  ].join('\n');

  return {
    subject: `[NRI Mitra] Helper Assigned — ${booking.ref} (${booking.helperName})`,
    text: textBody,
    html: buildBrandEmailShell({
      preheader: `Helper ${booking.helperName} (${booking.helperPhone}) assigned to ${booking.ref}.`,
      eyebrow: 'Admin Copy · Helper Assigned',
      heading: `Helper Assigned (${booking.ref})`,
      intro:
        'A helper has been assigned from the admin dashboard and the customer has been sent their contact details.',
      metrics: [
        { label: 'Booking Reference', value: booking.ref, mono: true },
        { label: 'Helper Name', value: booking.helperName },
        { label: 'Helper Phone', value: booking.helperPhone, mono: true },
      ],
      callout: {
        title: 'Customer Notified',
        detail:
          'Remember to share the 4-digit arrival code with the family contact on WhatsApp before the scheduled slot.',
        tone: 'sage',
      },
      sectionsHtml: [section.html],
    }),
  };
}

export function formatAdminTestEmail(options: {
  recipient: string;
  from: string;
  timestampIso: string;
}): RenderedEmail {
  const infoSection = renderKeyValueSection('Diagnostic Details', [
    ['Recipient (NOTIFY_EMAIL)', options.recipient],
    ['Sender (RESEND_FROM)', options.from],
    ['Sent at (UTC)', options.timestampIso],
    ['Provider', 'Resend REST API'],
  ]);

  return {
    subject: `[NRI Mitra] Email Delivery Test (${options.timestampIso})`,
    text: [
      'NRI Mitra — Email Delivery Test',
      '',
      'This diagnostic email was triggered from POST /api/admin/test-email.',
      '',
      infoSection.text,
    ].join('\n'),
    html: buildBrandEmailShell({
      preheader: `NRI Mitra diagnostic test email to ${options.recipient}.`,
      eyebrow: 'Admin Diagnostic',
      heading: 'Resend Email Delivery Test',
      intro:
        'If you are reading this message, RESEND_API_KEY, RESEND_FROM, and NOTIFY_EMAIL are active on the NRI Mitra server.',
      callout: {
        title: 'Delivery Check Triggered',
        detail: 'Sent via POST /api/admin/test-email from the protected admin API.',
        tone: 'sage',
      },
      sectionsHtml: [infoSection.html],
    }),
  };
}

export async function sendEmail(payload: {
  to: string;
  subject: string;
  text: string;
  html: string;
  replyTo?: string;
  idempotencyKey?: string;
  contextLabel: string;
}): Promise<MailSendResult> {
  const recipient = payload.to.trim();

  if (!isValidEmailAddress(recipient)) {
    console.error(
      `[NRI Mitra Mailer] Skipped ${payload.contextLabel}: invalid recipient email address.`,
    );
    return {
      sent: false,
      provider: 'unconfigured',
      recipient,
      error: 'Invalid recipient email address.',
    };
  }

  const resendKey = getResendApiKey();
  if (!resendKey) {
    console.error(
      `[NRI Mitra Mailer] Skipped ${payload.contextLabel}: RESEND_API_KEY is not configured.`,
    );
    return {
      sent: false,
      provider: 'unconfigured',
      recipient,
      error: 'RESEND_API_KEY is not configured on the server.',
    };
  }

  try {
    const fromAddress = getResendFrom();
    const headers: Record<string, string> = {
      Authorization: `Bearer ${resendKey}`,
      'Content-Type': 'application/json',
    };
    if (payload.idempotencyKey?.trim()) {
      headers['Idempotency-Key'] = payload.idempotencyKey.trim();
    }

    const requestBody: Record<string, unknown> = {
      from: fromAddress,
      to: [recipient],
      subject: payload.subject,
      text: payload.text,
      html: payload.html,
    };
    if (isValidEmailAddress(payload.replyTo)) {
      requestBody.reply_to = payload.replyTo.trim();
    }
    if (payload.html.includes(`cid:${LOGO_CID}`)) {
      const logoBase64 = getInlineLogoBase64();
      if (logoBase64) {
        requestBody.attachments = [
          {
            filename: 'nri-mitra-logo.png',
            content: logoBase64,
            content_id: LOGO_CID,
          },
        ];
      }
    }

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers,
      body: JSON.stringify(requestBody),
    });

    const rawText = await res.text().catch(() => '');
    let parsedBody: {
      id?: string;
      message?: string;
      name?: string;
      statusCode?: number;
    } = {};
    if (rawText) {
      try {
        parsedBody = JSON.parse(rawText) as typeof parsedBody;
      } catch {
        parsedBody = { message: rawText };
      }
    }

    if (res.ok) {
      return {
        sent: true,
        provider: 'resend',
        recipient,
        messageId: parsedBody.id,
        statusCode: res.status,
        rawResponse: parsedBody,
      };
    }

    const errorDetail = parsedBody.message || `HTTP ${res.status}`;
    console.error(
      `[NRI Mitra Mailer] Resend rejected ${payload.contextLabel}: ${errorDetail}`,
    );
    return {
      sent: false,
      provider: 'resend',
      recipient,
      statusCode: res.status,
      rawResponse: parsedBody,
      error: errorDetail,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Network error calling Resend';
    console.error(`[NRI Mitra Mailer] Resend network error for ${payload.contextLabel}: ${msg}`);
    return {
      sent: false,
      provider: 'resend',
      recipient,
      error: msg,
    };
  }
}