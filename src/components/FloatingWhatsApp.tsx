import React from 'react';
import { MessageCircle } from 'lucide-react';
import { buildWhatsAppLink } from '../utils/validation';

export const FloatingWhatsApp: React.FC = () => {
  return (
    <a
      href={buildWhatsAppLink('Hello NRI Mitra, I would like to ask about local support in Telangana.')}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with NRI Mitra on WhatsApp (+91 93467 88188)"
      className="fixed bottom-5 right-5 z-30 inline-flex h-12 items-center gap-2 rounded-full border border-[#0F2F28]/15 bg-[#143D34] px-4 text-sm font-medium text-white shadow-md transition-transform duration-150 hover:-translate-y-0.5 hover:bg-[#0F2F28] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#143D34] whitespace-nowrap"
    >
      <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span className="hidden sm:inline">WhatsApp</span>
    </a>
  );
};
