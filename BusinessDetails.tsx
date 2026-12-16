import React from 'react';
import { CONTACT_EMAIL, WHATSAPP_LINK } from './citoConfig';

export const BUSINESS = {
  name: 'The Classlou',
  kvk: '99543494',
  vatId: 'NL005396183B95',
  street: 'Buiksloterweg 243',
  postalCode: '1031 DB',
  city: 'Amsterdam',
  phone: '+31628209298',
  phoneLabel: '+31 6 28209298',
  taxNote: 'The Classlou past de kleineondernemersregeling (KOR) toe en brengt geen btw in rekening.',
} as const;

const BusinessDetails: React.FC<{ compact?: boolean }> = ({ compact = false }) => (
  <div className={`classlou-business ${compact ? 'text-xs' : 'text-sm'}`}>
    <div className={`grid gap-5 ${compact ? 'sm:grid-cols-2' : 'md:grid-cols-3'}`}>
      <div>
        <p className="font-bold">{BUSINESS.name}</p>
        <address className="mt-1 not-italic leading-relaxed">
          {BUSINESS.street}<br />{BUSINESS.postalCode} {BUSINESS.city}, Nederland
        </address>
        <p className="mt-1">KvK {BUSINESS.kvk}</p>
        <p className="mt-1 break-words">Btw-id {BUSINESS.vatId}</p>
        <p className="mt-1 leading-relaxed">{BUSINESS.taxNote}</p>
      </div>
      <div>
        <p className="font-bold">Contact</p>
        <div className="mt-1 flex flex-col items-start gap-1">
          <a className="break-all underline underline-offset-4" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
          <a className="underline underline-offset-4" href={`tel:${BUSINESS.phone}`}>{BUSINESS.phoneLabel}</a>
          <a className="underline underline-offset-4" href={WHATSAPP_LINK} target="_blank" rel="noopener noreferrer">WhatsApp</a>
        </div>
        <p className="mt-2 leading-relaxed">Dit is het bedrijfsadres. De trainingslocatie staat bij het gekozen trainingsmoment.</p>
      </div>
      <nav aria-label="Bedrijfsgegevens en voorwaarden" className={compact ? 'sm:col-span-2' : undefined}>
        <div className={`flex ${compact ? 'flex-wrap gap-x-5 gap-y-2' : 'flex-col items-start gap-2'}`}>
          <a className="underline underline-offset-4" href="/voorwaarden.html#bedrijfsgegevens">Bedrijfsgegevens</a>
          <a className="underline underline-offset-4" href="/voorwaarden.html">Algemene voorwaarden</a>
          <a className="underline underline-offset-4" href="/voorwaarden.html#betalen">Betaling en uitvoering</a>
          <a className="underline underline-offset-4" href="/voorwaarden.html#annuleren">Annuleren en terugbetaling</a>
          <a className="underline underline-offset-4" href="/herroepen.html">Overeenkomst herroepen</a>
          <a className="underline underline-offset-4" href="/privacy.html">Privacyverklaring</a>
          <a className="underline underline-offset-4" href="/privacy.html#cookies" data-cookie-settings>Cookievoorkeuren</a>
        </div>
      </nav>
    </div>
  </div>
);

export default BusinessDetails;
