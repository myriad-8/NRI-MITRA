import React, { useState } from 'react';
import { CheckCircle2, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { CONTACT_CONTENT, SITE_INFO } from '../content/siteContent';
import { submitContactInquiry } from '../utils/api';
import { usePageSeo } from '../utils/router';
import { buildWhatsAppLink, isValidEmail } from '../utils/validation';

export const ContactPage: React.FC = () => {
  usePageSeo({
    title: CONTACT_CONTENT.seo.title,
    description: CONTACT_CONTENT.seo.description,
    pathname: '/contact',
  });

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [area, setArea] = useState('Khammam');
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [sentId, setSentId] = useState<string | null>(null);
  const [sentEmailDelivered, setSentEmailDelivered] = useState(false);
  const [attemptKey, setAttemptKey] = useState(
    () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    if (!name.trim() || !isValidEmail(email) || message.trim().length < 10) {
      setError('Please enter your name, a valid email address, and a short message.');
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      const res = await submitContactInquiry(
        {
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          area,
          message: message.trim(),
        },
        attemptKey,
      );
      setSentId(res.id);
      setSentEmailDelivered(res.mailNotified === true);
      setAttemptKey(`${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`);
      setName('');
      setEmail('');
      setPhone('');
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send message right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:py-16">
      <div className="max-w-2xl">
        <h1 className="font-display text-3xl font-semibold tracking-tight text-[#17211E] sm:text-4xl">
          {CONTACT_CONTENT.heading}
        </h1>
        <p className="mt-3 text-base leading-relaxed text-[#4B5954]">{CONTACT_CONTENT.intro}</p>
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-12">
        {/* Direct Channels */}
        <div className="space-y-4 lg:col-span-5">
          <div className="rounded-xl border border-[#DCE3DF] bg-white p-6">
            <h2 className="font-display text-lg font-semibold text-[#17211E]">Direct support</h2>
            <div className="mt-4 space-y-4 text-sm text-[#35443F]">
              <div className="flex items-start gap-3">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#143D34]" aria-hidden="true" />
                <div>
                  <p className="font-medium text-[#17211E]">Phone &amp; WhatsApp</p>
                  <p className="mt-0.5 font-mono text-sm text-[#143D34] tabular-nums">
                    {SITE_INFO.phoneDisplay}
                  </p>
                  <a
                    href={buildWhatsAppLink('Hello NRI Mitra, I have a question before booking.')}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#143D34] hover:underline"
                  >
                    <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Open WhatsApp chat</span>
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#143D34]" aria-hidden="true" />
                <div>
                  <p className="font-medium text-[#17211E]">Email</p>
                  <a
                    href={`mailto:${SITE_INFO.email}`}
                    className="mt-0.5 block break-all text-[#143D34] hover:underline"
                  >
                    {SITE_INFO.email}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#143D34]" aria-hidden="true" />
                <div>
                  <p className="font-medium text-[#17211E]">Service areas</p>
                  <p className="mt-0.5 text-[#4B5954]">{SITE_INFO.areasLabel}, Telangana</p>
                  <p className="mt-1 text-xs text-[#4B5954]">{SITE_INFO.supportHours}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Inquiry Form */}
        <div className="lg:col-span-7">
          <div className="rounded-xl border border-[#DCE3DF] bg-white p-6 sm:p-8">
            <h2 className="font-display text-xl font-semibold text-[#17211E]">Send a message</h2>

            {sentId ? (
              <div className="mt-4 rounded-xl border border-[#143D34]/25 bg-[#EDF4F0] p-5 text-sm text-[#17211E]">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-[#143D34]" aria-hidden="true" />
                  <div>
                    <p className="font-semibold">Message received ({sentId})</p>
                    <p className="mt-1 text-[#35443F]">
                      {sentEmailDelivered
                        ? `Your question has been emailed to our desk (${SITE_INFO.email}). Our coordinator will reply by email or WhatsApp during support hours.`
                        : `Your question has been saved with reference ${sentId}. Automated email delivery is currently unavailable, so please also message us on WhatsApp (${SITE_INFO.phoneDisplay}) if urgent.`}
                    </p>
                    <button
                      type="button"
                      onClick={() => setSentId(null)}
                      className="mt-3 text-xs font-semibold text-[#143D34] hover:underline"
                    >
                      Send another message
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
                {error && (
                  <p role="alert" className="rounded-lg border border-[#B42318]/25 bg-[#FEF3F2] px-3.5 py-2.5 text-sm text-[#B42318]">
                    {error}
                  </p>
                )}

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="contact-name" className="block text-sm font-medium text-[#17211E]">
                      Your name <span className="text-[#B42318]">*</span>
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="mt-1.5 block w-full rounded-lg border border-[#CBD5D0] bg-white px-3.5 py-2.5 text-sm text-[#17211E]"
                    />
                  </div>
                  <div>
                    <label htmlFor="contact-email" className="block text-sm font-medium text-[#17211E]">
                      Email <span className="text-[#B42318]">*</span>
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="mt-1.5 block w-full rounded-lg border border-[#CBD5D0] bg-white px-3.5 py-2.5 text-sm text-[#17211E]"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="contact-phone" className="block text-sm font-medium text-[#17211E]">
                      WhatsApp / phone (optional)
                    </label>
                    <input
                      id="contact-phone"
                      type="tel"
                      placeholder="+1 ..."
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="mt-1.5 block w-full rounded-lg border border-[#CBD5D0] bg-white px-3.5 py-2.5 text-sm text-[#17211E]"
                    />
                  </div>
                  <div>
                    <label htmlFor="contact-area" className="block text-sm font-medium text-[#17211E]">
                      Area in Telangana
                    </label>
                    <select
                      id="contact-area"
                      value={area}
                      onChange={(e) => setArea(e.target.value)}
                      className="mt-1.5 block w-full rounded-lg border border-[#CBD5D0] bg-white px-3.5 py-2.5 text-sm text-[#17211E]"
                    >
                      {SITE_INFO.areas.map((a) => (
                        <option key={a} value={a}>
                          {a}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="contact-message" className="block text-sm font-medium text-[#17211E]">
                    How can we help? <span className="text-[#B42318]">*</span>
                  </label>
                  <textarea
                    id="contact-message"
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Share your town, the kind of help needed, and any questions."
                    className="mt-1.5 block w-full rounded-lg border border-[#CBD5D0] bg-white px-3.5 py-2.5 text-sm text-[#17211E]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#143D34] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#0F2F28] disabled:opacity-60"
                >
                  {submitting ? 'Sending...' : 'Send message'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
