import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_NOTIFY_EMAIL,
  DEFAULT_RESEND_FROM,
  VERIFIED_RESEND_FROM,
  escapeHtml,
  formatAdminBookingEmail,
  formatAdminInquiryEmail,
  formatAdminTestEmail,
  formatAdminUpiSubmittedEmail,
  formatCustomerBookingEmail,
  formatCustomerUpiSubmittedEmail,
  getNotifyRecipient,
  getPublicLogoUrl,
  getResendApiKey,
  getResendFrom,
  isValidEmailAddress,
  sendEmail,
  type BookingEmailInput,
  type PaymentEmailInput,
} from './mailer';
import type { ServiceKey } from '../types/booking';

const sampleBooking: BookingEmailInput = {
  ref: 'NM-261213-1122',
  amount: 699,
  service: 'med',
  name: 'Anitha <Test>',
  phone: '+1 408 555 0110',
  email: 'anitha@example.com',
  country: 'United States',
  area: 'Khammam',
  date: '2026-12-20',
  slot: 'morning',
  urgency: true,
  hours: 3,
  details: {
    familyName: 'Rama Rao',
    familyPhone: '9848011122',
    city: 'Khammam',
    localityArea: 'Rotary Nagar',
    pincode: '507002',
    address: 'H.No 5-1-22, Wyra Road',
    helpType: 'Hospital visit',
    facilityName: 'Mamata General Hospital',
  },
  createdAt: '2026-12-13T10:00:00.000Z',
};

const samplePayment: PaymentEmailInput = {
  ...sampleBooking,
  utr: '432918273645',
  paidAt: '2026-12-13T10:05:00.000Z',
};

test('getNotifyRecipient defaults to sahithikrishna040307@gmail.com and validates NOTIFY_EMAIL', () => {
  const prev = process.env.NOTIFY_EMAIL;
  try {
    delete process.env.NOTIFY_EMAIL;
    assert.equal(DEFAULT_NOTIFY_EMAIL, 'sahithikrishna040307@gmail.com');
    assert.equal(getNotifyRecipient(), 'sahithikrishna040307@gmail.com');

    process.env.NOTIFY_EMAIL = 'desk@nrimitra.app';
    assert.equal(getNotifyRecipient(), 'desk@nrimitra.app');

    process.env.NOTIFY_EMAIL = 'not-an-email';
    assert.equal(getNotifyRecipient(), DEFAULT_NOTIFY_EMAIL);
  } finally {
    if (prev === undefined) delete process.env.NOTIFY_EMAIL;
    else process.env.NOTIFY_EMAIL = prev;
  }
});

test('getResendFrom defaults to onboarding@resend.dev and supports RESEND_FROM override', () => {
  const prev = process.env.RESEND_FROM;
  try {
    delete process.env.RESEND_FROM;
    assert.equal(DEFAULT_RESEND_FROM, 'NRI Mitra <onboarding@resend.dev>');
    assert.equal(VERIFIED_RESEND_FROM, 'NRI Mitra <notifications@nrimitra.app>');
    assert.equal(getResendFrom(), DEFAULT_RESEND_FROM);

    process.env.RESEND_FROM = VERIFIED_RESEND_FROM;
    assert.equal(getResendFrom(), VERIFIED_RESEND_FROM);
  } finally {
    if (prev === undefined) delete process.env.RESEND_FROM;
    else process.env.RESEND_FROM = prev;
  }
});

test('getResendApiKey trims whitespace, strips surrounding quotes, and returns undefined if empty', () => {
  const prev = process.env.RESEND_API_KEY;
  try {
    delete process.env.RESEND_API_KEY;
    assert.equal(getResendApiKey(), undefined);

    process.env.RESEND_API_KEY = '';
    assert.equal(getResendApiKey(), undefined);

    process.env.RESEND_API_KEY = '   ""   ';
    assert.equal(getResendApiKey(), undefined);

    process.env.RESEND_API_KEY = "  're_abc_123'  ";
    assert.equal(getResendApiKey(), 're_abc_123');

    process.env.RESEND_API_KEY = ' "re_xyz_789 " ';
    assert.equal(getResendApiKey(), 're_xyz_789');
  } finally {
    if (prev === undefined) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY = prev;
  }
});

test('formatAdminTestEmail builds diagnostic email with recipient, sender, and timestamp', () => {
  const mail = formatAdminTestEmail({
    recipient: 'sahithikrishna040307@gmail.com',
    from: 'NRI Mitra <onboarding@resend.dev>',
    timestampIso: '2026-12-18T00:00:00.000Z',
  });
  assert.ok(mail.subject.includes('Email Delivery Test'));
  assert.ok(mail.text.includes('sahithikrishna040307@gmail.com'));
  assert.ok(mail.text.includes('onboarding@resend.dev'));
  assert.ok(mail.html.includes('Resend Email Delivery Test'));
});

test('getPublicLogoUrl uses HTTPS APP_URL and ignores localhost', () => {
  const prevAppUrl = process.env.APP_URL;
  const prevLogoUrl = process.env.EMAIL_LOGO_URL;
  try {
    delete process.env.EMAIL_LOGO_URL;
    process.env.APP_URL = 'https://nrimitra.app/';
    assert.equal(getPublicLogoUrl(), 'https://nrimitra.app/nri-mitra-logo.png');

    process.env.APP_URL = 'http://localhost:3000';
    assert.equal(getPublicLogoUrl(), null);
  } finally {
    if (prevAppUrl === undefined) delete process.env.APP_URL;
    else process.env.APP_URL = prevAppUrl;
    if (prevLogoUrl === undefined) delete process.env.EMAIL_LOGO_URL;
    else process.env.EMAIL_LOGO_URL = prevLogoUrl;
  }
});

test('isValidEmailAddress and escapeHtml validate and sanitize inputs', () => {
  assert.equal(isValidEmailAddress('user@example.com'), true);
  assert.equal(isValidEmailAddress('bad-email'), false);
  assert.equal(
    escapeHtml('<script>alert("x" & \'y\')</script>'),
    '&lt;script&gt;alert(&quot;x&quot; &amp; &#39;y&#39;)&lt;/script&gt;',
  );
});

test('formatAdminBookingEmail formats all 5 services cleanly and handles missing optional notes', () => {
  const services: ServiceKey[] = ['land', 'gov', 'med', 'visa', 'spec'];
  for (const svc of services) {
    const mail = formatAdminBookingEmail({
      ...sampleBooking,
      service: svc,
      details: {
        familyName: 'Rama Rao',
        familyPhone: '9848011122',
        city: 'Khammam',
        localityArea: 'Rotary Nagar',
        pincode: '507002',
        address: 'H.No 5-1-22, Wyra Road',
      },
    });
    assert.ok(mail.subject.includes('NM-261213-1122'));
    assert.ok(mail.html.includes('NRI Mitra'));
    assert.ok(mail.html.includes('#143D34'));
    assert.ok(mail.html.includes('#C7A36B'));
    assert.ok(mail.text.includes('507002'));
    assert.equal(mail.html.includes('undefined'), false);
  }
});

test('formatAdminBookingEmail includes all required fields and escapes HTML', () => {
  const mail = formatAdminBookingEmail(sampleBooking);

  assert.ok(mail.subject.includes('NM-261213-1122'));
  assert.ok(mail.text.includes('Anitha <Test>'));
  assert.ok(mail.text.includes('anitha@example.com'));
  assert.ok(mail.text.includes('+1 408 555 0110'));
  assert.ok(mail.text.includes('Medical assistance'));
  assert.ok(mail.text.includes('2026-12-20'));
  assert.ok(mail.text.includes('Morning'));
  assert.ok(mail.text.includes('3 hours'));
  assert.ok(mail.text.includes('Urgent'));
  assert.ok(mail.text.includes('Rs 699'));
  assert.ok(mail.text.includes('Rama Rao'));
  assert.ok(mail.text.includes('9848011122'));
  assert.ok(mail.text.includes('H.No 5-1-22, Wyra Road'));
  assert.ok(mail.text.includes('Rotary Nagar'));
  assert.ok(mail.text.includes('Khammam'));
  assert.ok(mail.text.includes('507002'));
  assert.ok(mail.text.includes('Mamata General Hospital'));

  assert.ok(mail.html.includes('Anitha &lt;Test&gt;'));
  assert.equal(mail.html.includes('<script>'), false);
});

test('formatCustomerBookingEmail avoids false full confirmation and shows next steps', () => {
  const mail = formatCustomerBookingEmail(sampleBooking);

  assert.ok(mail.subject.includes('NM-261213-1122'));
  assert.ok(mail.text.includes('Thank you for choosing NRI Mitra'));
  assert.ok(mail.text.includes('Medical assistance'));
  assert.ok(mail.text.includes('2026-12-20'));
  assert.ok(mail.text.includes('Morning'));
  assert.ok(mail.text.includes('Rs 699'));
  assert.ok(mail.text.includes('NEXT STEPS'));
  assert.ok(mail.text.includes('9347524217-2@ybl'));
  assert.ok(mail.text.includes('+91 93467 88188'));
  assert.ok(mail.html.includes('Pending Payment &amp; Coordinator Assignment'));
  assert.equal(/\bbooking is fully confirmed\b/i.test(mail.text), false);
});

test('formatAdminUpiSubmittedEmail states payment verification is pending and never claims verified', () => {
  const mail = formatAdminUpiSubmittedEmail(samplePayment);

  assert.ok(mail.subject.includes('NM-261213-1122'));
  assert.ok(mail.subject.toLowerCase().includes('verification pending'));
  assert.ok(mail.text.includes('432918273645'));
  assert.ok(mail.text.includes('Rs 699'));
  assert.ok(mail.text.includes('2026-12-13T10:05:00.000Z'));
  assert.ok(mail.text.includes('Payment verification is pending'));
  assert.ok(mail.html.includes('Payment Verification Is Pending'));
  assert.equal(/\bpayment (is |has been )?verified\b/i.test(mail.text), false);
});

test('formatCustomerUpiSubmittedEmail acknowledges UTR and explains verification is pending', () => {
  const mail = formatCustomerUpiSubmittedEmail(samplePayment);

  assert.ok(mail.subject.includes('NM-261213-1122'));
  assert.ok(mail.text.includes('432918273645'));
  assert.ok(mail.text.includes('Payment verification is pending'));
  assert.ok(mail.html.includes('Payment Verification Is Pending'));
  assert.equal(/\bpayment has been verified\b/i.test(mail.text), false);
  assert.equal(/verification status:\s*verified/i.test(mail.text), false);
});

test('formatAdminInquiryEmail formats contact message safely with missing optional fields', () => {
  const mail = formatAdminInquiryEmail({
    id: 'INQ-ABC123',
    name: 'Kiran <NRI>',
    email: 'kiran@example.com',
    message: 'Need weekly plot inspection near Kinnerasani Road.',
    createdAt: '2026-12-13T10:10:00.000Z',
  });

  assert.ok(mail.subject.includes('INQ-ABC123'));
  assert.ok(mail.text.includes('kiran@example.com'));
  assert.ok(mail.text.includes('Not provided'));
  assert.ok(mail.text.includes('Not specified'));
  assert.ok(mail.html.includes('Kiran &lt;NRI&gt;'));
});

test('sendEmail relies exclusively on Resend and ignores legacy SMTP env vars', async () => {
  const prevKey = process.env.RESEND_API_KEY;
  const prevUser = process.env.SMTP_USER;
  const prevPass = process.env.SMTP_PASS;
  try {
    delete process.env.RESEND_API_KEY;
    process.env.SMTP_USER = 'legacy@example.com';
    process.env.SMTP_PASS = 'legacy-pass';

    const result = await sendEmail({
      to: 'sahithikrishna040307@gmail.com',
      subject: 'Test',
      text: 'Hello',
      html: '<p>Hello</p>',
      contextLabel: 'unit-test-unconfigured',
    });

    assert.equal(result.sent, false);
    assert.equal(result.provider, 'unconfigured');
    assert.ok(result.error && result.error.includes('RESEND_API_KEY'));
  } finally {
    if (prevKey === undefined) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY = prevKey;
    if (prevUser === undefined) delete process.env.SMTP_USER;
    else process.env.SMTP_USER = prevUser;
    if (prevPass === undefined) delete process.env.SMTP_PASS;
    else process.env.SMTP_PASS = prevPass;
  }
});

test('sendEmail validates recipient, sends Resend request with Idempotency-Key, and handles HTTP 422', async () => {
  const prevKey = process.env.RESEND_API_KEY;
  const prevFrom = process.env.RESEND_FROM;
  const originalFetch = globalThis.fetch;

  try {
    process.env.RESEND_API_KEY = 're_test_mock_key';
    process.env.RESEND_FROM = 'NRI Mitra <notifications@nrimitra.app>';

    const badEmailResult = await sendEmail({
      to: 'invalid-email',
      subject: 'Ignored',
      text: 'Ignored',
      html: '<p>Ignored</p>',
      contextLabel: 'unit-test-bad-email',
    });
    assert.equal(badEmailResult.sent, false);
    assert.equal(badEmailResult.provider, 'unconfigured');

    let capturedUrl = '';
    let capturedAuth = '';
    let capturedIdem = '';
    let capturedBody: Record<string, unknown> = {};

    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      capturedUrl = String(input);
      const headers = init?.headers as Record<string, string>;
      capturedAuth = headers.Authorization;
      capturedIdem = headers['Idempotency-Key'];
      capturedBody = JSON.parse(String(init?.body || '{}'));
      return new Response(JSON.stringify({ id: 're_email_123' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }) as typeof fetch;

    const okResult = await sendEmail({
      to: 'customer@example.com',
      replyTo: 'sahithikrishna040307@gmail.com',
      idempotencyKey: 'booking-customer-NM-1',
      subject: 'Booking Ack',
      text: 'Plain text',
      html: '<p><img src="cid:nri-mitra-logo" />Plain text</p>',
      contextLabel: 'unit-test-ok',
    });

    assert.equal(capturedUrl, 'https://api.resend.com/emails');
    assert.equal(capturedAuth, 'Bearer re_test_mock_key');
    assert.equal(capturedIdem, 'booking-customer-NM-1');
    assert.equal(capturedBody.from, 'NRI Mitra <notifications@nrimitra.app>');
    assert.deepEqual(capturedBody.to, ['customer@example.com']);
    assert.equal(capturedBody.reply_to, 'sahithikrishna040307@gmail.com');
    const attachments = capturedBody.attachments as Array<{
      filename: string;
      content_id: string;
      content: string;
    }>;
    assert.equal(attachments.length, 1);
    assert.equal(attachments[0].filename, 'nri-mitra-logo.png');
    assert.equal(attachments[0].content_id, 'nri-mitra-logo');
    assert.ok(attachments[0].content.length > 100);
    assert.equal(okResult.sent, true);
    assert.equal(okResult.provider, 'resend');
    assert.equal(okResult.messageId, 're_email_123');

    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ message: 'Domain not verified' }), {
        status: 422,
        headers: { 'Content-Type': 'application/json' },
      })) as typeof fetch;

    const failResult = await sendEmail({
      to: 'customer@example.com',
      subject: 'Booking Ack',
      text: 'Plain text',
      html: '<p>Plain text</p>',
      contextLabel: 'unit-test-fail',
    });

    assert.equal(failResult.sent, false);
    assert.equal(failResult.provider, 'resend');
    assert.equal(failResult.error, 'Domain not verified');
  } finally {
    globalThis.fetch = originalFetch;
    if (prevKey === undefined) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY = prevKey;
    if (prevFrom === undefined) delete process.env.RESEND_FROM;
    else process.env.RESEND_FROM = prevFrom;
  }
});
