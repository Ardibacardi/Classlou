// ============================================================================
//  Gedeelde logica voor de Cito-funnel (formulier -> betalen -> bevestiging).
//  De drie pagina's lezen en schrijven hun gegevens hier, zodat de bezoeker
//  na het formulier direct naar de aparte betaalpagina gaat.
// ============================================================================
import { CITO_DURATION, CITO_PRICE, CITO_TRAINING_SLOTS, CONTACT_EMAIL, FORM_ENDPOINT, PAY_API_BASE, type TrainingSlot } from './citoConfig';

/* ------------------------------------------------------------------ paden */

export const LANDING_PAGE = '/cito.html';
export const INFO_PAGE = '/cito-info.html';
export const PAY_PAGE = '/cito-betalen.html';
export const CONFIRM_PAGE = '/cito-bevestiging.html';
export const STATE_KEY = 'cito_state';

/* ------------------------------------------------------------------ types */

export interface CitoFormState {
  parentName: string;
  email: string;
  phone: string;
  street: string;
  houseNumber: string;
  postalCode: string;
  city: string;
  childFirstName: string;
  childGroup: string;
  slotId: string;
  comments: string;
}

export type CitoErrors = Partial<Record<keyof CitoFormState, string>>;
export type SendState = 'idle' | 'sending' | 'sent' | 'failed';

export interface CitoState {
  reference: string;
  form: CitoFormState;
  paymentReported: boolean;
  sendState: SendState;
}

export const EMPTY_FORM: CitoFormState = {
  parentName: '',
  email: '',
  phone: '',
  street: '',
  houseNumber: '',
  postalCode: '',
  city: '',
  childFirstName: '',
  childGroup: '',
  slotId: '',
  comments: '',
};

export const FIELDS: Array<{
  label: string;
  name: keyof CitoFormState;
  type: 'text' | 'email' | 'tel' | 'select';
  required: boolean;
  group: 'contact' | 'address' | 'child';
  autoComplete?: string;
  placeholder?: string;
  options?: string[];
}> = [
  { label: 'Naam ouder/verzorger', name: 'parentName', group: 'contact', autoComplete: 'name', type: 'text', required: true, placeholder: 'Bijv. Sanne de Vries' },
  { label: 'E-mailadres', name: 'email', group: 'contact', autoComplete: 'email', type: 'email', required: true, placeholder: 'Bijv. naam@voorbeeld.nl' },
  { label: 'Telefoonnummer', name: 'phone', group: 'contact', autoComplete: 'tel', type: 'tel', required: true, placeholder: 'Bijv. 06 12345678' },
  { label: 'Straat', name: 'street', group: 'address', type: 'text', required: true, placeholder: 'Bijv. Dorpsstraat' },
  { label: 'Huisnummer en toevoeging', name: 'houseNumber', group: 'address', type: 'text', required: true, placeholder: 'Bijv. 12 A' },
  { label: 'Postcode', name: 'postalCode', group: 'address', autoComplete: 'postal-code', type: 'text', required: true, placeholder: 'Bijv. 1234 AB' },
  { label: 'Woonplaats', name: 'city', group: 'address', autoComplete: 'address-level2', type: 'text', required: true, placeholder: 'Bijv. Amsterdam' },
  { label: 'Voornaam kind', name: 'childFirstName', group: 'child', type: 'text', required: true, placeholder: 'Bijv. Emma' },
  {
    label: 'Groep van het kind',
    name: 'childGroup',
    group: 'child',
    type: 'select',
    required: true,
    options: ['Groep 5', 'Groep 6', 'Groep 7', 'Groep 8', 'Anders, namelijk'],
  },
];

/* --------------------------------------------------------------- helpers */

export const findSlot = (id: string): TrainingSlot | undefined => CITO_TRAINING_SLOTS.find((s) => s.id === id);

export const fieldInputClass = (invalid: boolean) =>
  `w-full px-4 py-3 rounded-lg border bg-gray-50 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent ${
    invalid ? 'border-red-400 ring-1 ring-red-300' : 'border-gray-300'
  }`;

export const makeReference = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let tail = '';
  for (let i = 0; i < 4; i += 1) tail += chars[Math.floor(Math.random() * chars.length)];
  const now = new Date();
  const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
  return `CITO-${stamp}-${tail}`;
};

const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(v.trim());

export const validateForm = (form: CitoFormState): CitoErrors => {
  const e: CitoErrors = {};

  const name = form.parentName.trim();
  if (!name) e.parentName = 'Vul de naam van de ouder/verzorger in.';
  else if (name.length < 2) e.parentName = 'Vul uw volledige naam in.';
  else if (!/\s/.test(name)) e.parentName = 'Vul uw voor- en achternaam in, bijvoorbeeld Sanne de Vries.';

  const email = form.email.trim();
  if (!email) e.email = 'Vul uw e-mailadres in.';
  else if (!isEmail(email)) e.email = 'Dit e-mailadres lijkt niet te kloppen. Voorbeeld: naam@voorbeeld.nl';

  const digits = form.phone.replace(/[^0-9]/g, '');
  if (!form.phone.trim()) e.phone = 'Vul uw telefoonnummer in.';
  else if (digits.length < 9 || digits.length > 15) e.phone = 'Dit telefoonnummer lijkt niet te kloppen. Voorbeeld: 06 12345678';

  if (!form.street?.trim()) e.street = 'Vul uw straatnaam in.';
  if (!form.houseNumber?.trim()) e.houseNumber = 'Vul uw huisnummer in, inclusief een eventuele toevoeging.';
  else if (!/\d/.test(form.houseNumber)) e.houseNumber = 'Vul een huisnummer in, bijvoorbeeld 12 A.';

  if (!form.postalCode?.trim()) e.postalCode = 'Vul uw postcode in.';
  else if (!/^[1-9][0-9]{3}\s?[A-Za-z]{2}$/.test(form.postalCode.trim())) e.postalCode = 'Vul een Nederlandse postcode in, bijvoorbeeld 1234 AB.';

  if (!form.city?.trim()) e.city = 'Vul uw woonplaats in.';

  if (!form.childFirstName.trim()) e.childFirstName = 'Vul de voornaam van uw kind in.';
  else if (!/^[A-Za-zÀ-ÿ' -]{2,}$/.test(form.childFirstName.trim())) e.childFirstName = 'Vul alleen de voornaam van uw kind in, zonder cijfers.';

  if (!form.childGroup) e.childGroup = 'Kies de groep waarin uw kind zit.';

  if (!form.slotId) e.slotId = 'Kies een trainingsmoment.';
  else if (!findSlot(form.slotId) || findSlot(form.slotId)?.full) e.slotId = 'Dit trainingsmoment is vol. Kies een beschikbaar moment of vraag een plek op de wachtlijst.';

  return e;
};

export const statusLabelFor = (state: Pick<CitoState, 'sendState' | 'paymentReported'>) =>
  state.sendState === 'failed'
    ? 'Aanmelding nog niet bij ons aangekomen'
    : state.paymentReported
      ? 'Betaling gemeld, wacht op controle'
      : 'Betaling nog niet bevestigd';

export const buildMailto = (state: CitoState) => {
  const { form } = state;
  const slot = findSlot(form.slotId);
  return `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`Cito-aanmelding ${state.reference}`)}&body=${encodeURIComponent(
    `Ik wil mijn kind graag aanmelden voor de Cito-training.\n\nReferentie: ${state.reference}\nNaam ouder/verzorger: ${form.parentName}\nE-mail: ${form.email}\nTelefoon: ${form.phone}\nStraat: ${form.street || '-'}\nHuisnummer: ${form.houseNumber || '-'}\nPostcode: ${form.postalCode || '-'}\nWoonplaats: ${form.city || '-'}\nVoornaam kind: ${form.childFirstName}\nGroep: ${form.childGroup}\nTrainingsmoment: ${
      slot ? `${slot.day}, ${slot.time} (${slot.location})` : ''
    }\nInvestering: ${CITO_PRICE}\nOpmerkingen: ${form.comments}`,
  )}`;
};

/* ------------------------------------------------ betalen via Mollie */

export interface PaymentStatus {
  reference: string;
  status: string;
  paid: boolean;
  mailed: boolean;
  method: string;
  amount: string;
}

/** Vraagt de betaalservice om een Mollie-betaling. Geeft de checkout-URL terug. */
export const createMolliePayment = async (state: CitoState, method: string): Promise<string | null> => {
  if (!PAY_API_BASE) return null;
  const slot = findSlot(state.form.slotId);
  try {
    const response = await fetch(`${PAY_API_BASE}/api/checkout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        reference: state.reference,
        method,
        form: {
          ...state.form,
          // Oudere betaalservices bewaren alleen de bestaande formuliervelden.
          // Neem het adres ook als tekst mee, zodat het in de aanmeldingsmail
          // blijft staan zolang de service nog niet is bijgewerkt.
          comments: [
            state.form.street && state.form.houseNumber && state.form.postalCode && state.form.city
              ? `Adres ouder/verzorger: ${state.form.street.trim()} ${state.form.houseNumber.trim()}, ${state.form.postalCode.trim()} ${state.form.city.trim()}`
              : '',
            state.form.comments.trim(),
          ].filter(Boolean).join('\n\n'),
        },
        slotText: slot ? `${slot.day}, ${slot.time}` : '',

        slotLocation: slot ? slot.location : '',
      }),
    });
    if (!response.ok) return null;
    const data = (await response.json()) as { checkoutUrl?: string };
    return data.checkoutUrl || null;
  } catch (err) {
    return null;
  }
};

/** Status van de betaling, voor de bevestigingspagina. */
export const fetchPaymentStatus = async (reference: string): Promise<PaymentStatus | null> => {
  if (!PAY_API_BASE || !reference) return null;
  try {
    const response = await fetch(`${PAY_API_BASE}/api/status?ref=${encodeURIComponent(reference)}`);
    if (!response.ok) return null;
    return (await response.json()) as PaymentStatus;
  } catch (err) {
    return null;
  }
};

/* ------------------------------------------------------- opslag (sessie) */

const FORM_DRAFT_KEY = 'cito_form_draft';

/** Bewaar een onafgemaakt formulier alleen tijdens dit bezoek aan Meer info. */
export const saveFormDraft = (form: CitoFormState) => {
  try { sessionStorage.setItem(FORM_DRAFT_KEY, JSON.stringify(form)); } catch { /* opslag kan geblokkeerd zijn */ }
};

export const loadFormDraft = (): CitoFormState | null => {
  try {
    const raw = sessionStorage.getItem(FORM_DRAFT_KEY);
    if (!raw) return null;
    const form = JSON.parse(raw);
    return form && typeof form === 'object' && !Array.isArray(form) ? { ...EMPTY_FORM, ...form } : null;
  } catch { return null; }
};

export const clearFormDraft = () => {
  try { sessionStorage.removeItem(FORM_DRAFT_KEY); } catch { /* opslag kan geblokkeerd zijn */ }
};

export const saveState = (state: CitoState) => {
  try {
    sessionStorage.setItem(STATE_KEY, JSON.stringify(state));
    /* reservekopie: de bezoeker betaalt eerst en kan het tabblad tussendoor
       sluiten. In sessionStorage zouden de gegevens dan weg zijn. */
    try {
      localStorage.setItem(STATE_KEY, JSON.stringify(state));
    } catch (err) {
      /* opslag vol of geblokkeerd: sessieopslag hierboven is dan de enige */
    }
  } catch (err) {
    /* opslaan lukt niet: de pagina werkt dan zonder onthouden state */
  }
};

export const loadState = (): CitoState | null => {
  try {
    let raw = sessionStorage.getItem(STATE_KEY);
    if (!raw) {
      /* tabblad tussendoor gesloten: terughalen uit de reservekopie */
      raw = localStorage.getItem(STATE_KEY);
      if (raw) sessionStorage.setItem(STATE_KEY, raw);
    }
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CitoState;
    if (!parsed || !parsed.form) return null;
    return {
      reference: parsed.reference || '',
      form: { ...EMPTY_FORM, ...parsed.form },
      paymentReported: !!parsed.paymentReported,
      /* na een herlaadbeurt weten we niet of versturen is gelukt: laat opnieuw proberen toe */
      sendState: parsed.sendState === 'sending' ? 'failed' : parsed.sendState || 'idle',
    };
  } catch (err) {
    return null;
  }
};

/* --------------------------------------------------- versturen naar ons */

const buildPayload = (state: CitoState, extra: Record<string, string>) => {
  const { form } = state;
  const slot = findSlot(form.slotId);
  return {
    _template: 'table',
    Referentie: state.reference,
    Ouder: form.parentName.trim(),
    Email: form.email.trim(),
    Telefoon: form.phone.trim(),
    Straat: form.street?.trim() || '-',
    Huisnummer: form.houseNumber?.trim() || '-',
    Postcode: form.postalCode?.trim() || '-',
    Woonplaats: form.city?.trim() || '-',
    Kind: form.childFirstName.trim(),
    Groep: form.childGroup,
    Trainingsmoment: slot ? `${slot.day}, ${slot.time}` : '',
    Locatie: slot ? slot.location : '',
    Investering: CITO_PRICE,
    Opmerkingen: form.comments.trim() || '-',
    ...extra,
  };
};

const post = async (body: Record<string, unknown>) => {
  const response = await fetch(FORM_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(body),
    /* keepalive: de aanvraag loopt door als de bezoeker ondertussen doorklikt */
    keepalive: true,
  });
  return response.ok;
};

/* De aanmelding gaat pas naar ons toe nadat de bezoeker heeft betaald en dat
   heeft gemeld. Zonder die klik blijft het formulier in de browser staan en
   ontvangen wij niets. */
export const sendRegistration = async (state: CitoState, paymentReported = false): Promise<boolean> => {
  const { form } = state;
  const status = paymentReported
    ? 'Ouder meldt betaling gedaan - controle bij ING nodig'
    : 'Aanmelding ontvangen - betaling nog niet bevestigd';
  const autoreply = paymentReported
    ? `Beste ${form.parentName.trim()},\n\n` +
      `Bedankt voor uw aanmelding voor de Cito-training van ${CITO_DURATION}, onder referentie ${state.reference}.\n\n` +
      `U heeft doorgegeven dat u heeft betaald. Wij controleren de betaling bij ING en sturen u daarna de definitieve bevestiging van uw plek per e-mail.\n\n` +
      `Heeft u vragen? Antwoord gerust op deze e-mail.\n\nHartelijke groet,\nThe Classlou`
    : `Beste ${form.parentName.trim()},\n\n` +
      `Bedankt voor uw aanmelding voor de Cito-training van ${CITO_DURATION}, onder referentie ${state.reference}.\n\n` +
      `Let op: uw aanmelding is ontvangen, maar de betaling is nog niet bevestigd. Uw plek is definitief gereserveerd zodra wij uw betaling hebben gecontroleerd; u ontvangt daarvan een aparte bevestiging per e-mail.\n\n` +
      `Heeft u vragen? Antwoord gerust op deze e-mail.\n\nHartelijke groet,\nThe Classlou`;

  try {
    return await post({
      _subject: `CITO-aanmelding ${state.reference}: ${form.childFirstName.trim()} (${form.parentName.trim()})${paymentReported ? ' - betaling gemeld' : ''}`,
      _replyto: form.email.trim(),
      _autoresponse: autoreply,
      ...buildPayload(state, { Status: status }),
    });
  } catch (err) {
    return false;
  }
};
