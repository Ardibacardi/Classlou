import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Download, Mail } from 'lucide-react';
import BusinessDetails, { BUSINESS } from './BusinessDetails';
import { CONTACT_EMAIL } from './citoConfig';
import { findSlot, loadState } from './citoStore';

const RECEIPT_KEY = 'classlou_herroeping_kopie';
const RETURN_URL = 'https://www.theclasslou.nl/herroepen.html?ontvangen=1';

interface Withdrawal {
  name: string;
  email: string;
  agreement: string;
}

interface Receipt extends Withdrawal {
  submittedAt: string;
  submittedAtLabel: string;
}

function initialValues(): Withdrawal {
  const saved = loadState();
  const slot = saved ? findSlot(saved.form.slotId) : undefined;
  return {
    name: saved?.form.parentName ?? '',
    email: saved?.form.email ?? '',
    agreement: saved?.reference || (slot ? `Cito-training · ${slot.day} · ${slot.time}` : ''),
  };
}

function returnedReceipt(): Receipt | null {
  if (new URLSearchParams(window.location.search).get('ontvangen') !== '1') return null;
  try {
    const raw = sessionStorage.getItem(RECEIPT_KEY);
    if (!raw) return null;
    const receipt = JSON.parse(raw) as Receipt;
    const date = Date.parse(receipt.submittedAt);
    if (![receipt.name, receipt.email, receipt.agreement, receipt.submittedAtLabel].every((value) => typeof value === 'string' && value.length > 0)) return null;
    if (!Number.isFinite(date) || Date.now() - date > 24 * 60 * 60 * 1000 || date > Date.now() + 60000) return null;
    return receipt;
  } catch {
    return null;
  }
}

function makeReceipt(values: Withdrawal): Receipt {
  const now = new Date();
  return {
    ...values,
    submittedAt: now.toISOString(),
    submittedAtLabel: new Intl.DateTimeFormat('nl-NL', {
      dateStyle: 'long',
      timeStyle: 'long',
      timeZone: 'Europe/Amsterdam',
    }).format(now),
  };
}

function receiptText(receipt: Receipt): string {
  return [
    'The Classlou — kopie van uw herroeping',
    '',
    `Naam: ${receipt.name}`,
    `E-mail: ${receipt.email}`,
    `Overeenkomst: ${receipt.agreement}`,
    `Verzonden op: ${receipt.submittedAtLabel} (Europe/Amsterdam)`,
    `Tijdstip (UTC): ${receipt.submittedAt}`,
    '',
    'Verklaring: Hierbij herroep ik de hierboven genoemde overeenkomst.',
    '',
    'Dit is een kopie van het bericht dat vanuit uw browser is verstuurd.',
    'Bewaar ook de ontvangstbevestiging die u per e-mail ontvangt.',
    `Vragen? ${CONTACT_EMAIL} · ${BUSINESS.phoneLabel}`,
  ].join('\n');
}

function downloadReceipt(receipt: Receipt) {
  const url = URL.createObjectURL(new Blob([receiptText(receipt)], { type: 'text/plain;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `The-Classlou-herroeping-${receipt.submittedAt.slice(0, 10)}.txt`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const inputClass = 'mt-2 block w-full rounded-xl border border-indigo-200 bg-white px-4 py-3 text-gray-900 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20';
const buttonClass = 'inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3 font-bold text-white transition-colors hover:bg-primaryHover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary';

const HerroepenPage: React.FC = () => {
  const [values, setValues] = useState<Withdrawal>(initialValues);
  const [review, setReview] = useState(false);
  const [receipt] = useState<Receipt | null>(returnedReceipt);
  const [sending, setSending] = useState(false);
  const returned = new URLSearchParams(window.location.search).get('ontvangen') === '1';

  const handleReview = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!event.currentTarget.reportValidity()) return;
    setValues((current) => ({
      name: current.name.trim(),
      email: current.email.trim(),
      agreement: current.agreement.trim(),
    }));
    setReview(true);
  };

  const handleSend = (event: React.FormEvent<HTMLFormElement>) => {
    if (sending) {
      event.preventDefault();
      return;
    }
    const submitted = makeReceipt(values);
    const form = event.currentTarget;
    const setHidden = (name: string, value: string) => {
      const field = form.elements.namedItem(name);
      if (field instanceof HTMLInputElement) field.value = value;
    };
    setHidden('Verzonden op', submitted.submittedAtLabel);
    setHidden('Tijdstip UTC', submitted.submittedAt);
    setHidden('_autoresponse', [
      'Uw herroeping is ontvangen door The Classlou.',
      `Overeenkomst: ${submitted.agreement}.`,
      `Naam: ${submitted.name}.`,
      `Datum en tijd van verzending: ${submitted.submittedAtLabel} (Europe/Amsterdam).`,
      `Tijdstip UTC: ${submitted.submittedAt}.`,
      'Uw verklaring: hierbij herroep ik de hierboven genoemde overeenkomst.',
      'Bewaar deze ontvangstbevestiging. Wij behandelen uw herroeping en eventuele terugbetaling volgens de voorwaarden en uw wettelijke rechten.',
      `Vragen? Mail ${CONTACT_EMAIL} of bel ${BUSINESS.phoneLabel}.`,
    ].join('\n'));
    try { sessionStorage.setItem(RECEIPT_KEY, JSON.stringify(submitted)); } catch { /* Verzenden blijft mogelijk zonder browseropslag. */ }
    setSending(true);
    // Native POST: FormSubmit verstuurt de ontvangstbevestiging alleen zonder AJAX.
  };

  return (
    <div className="min-h-screen bg-[#f8f7ff] text-gray-800">
      <header className="border-b border-indigo-100 bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-5 py-5">
          <a href="/" className="text-xl font-extrabold text-primary">The Classlou</a>
          <a href="/cito.html" className="inline-flex items-center gap-2 text-sm font-semibold text-primary"><ArrowLeft size={16} aria-hidden="true" /> Naar de training</a>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 py-10 sm:py-14">
        <div className="rounded-3xl border border-indigo-100 bg-white p-6 shadow-sm sm:p-9">
          {returned ? (
            <section aria-labelledby="result-heading">
              <CheckCircle2 className="mb-4 text-primary" size={36} aria-hidden="true" />
              <h1 id="result-heading" className="text-2xl font-extrabold text-gray-900">{receipt ? 'Kopie van uw herroeping' : 'Controleer uw ontvangstbevestiging'}</h1>
              <p className="mt-4 leading-relaxed text-gray-600">Controleer uw e-mail voor de ontvangstbevestiging. Kijk ook in uw map met ongewenste e-mail. Een ontvangstbevestiging vermeldt om welke overeenkomst het gaat en de datum en tijd van de herroeping.</p>
              {!receipt && <p className="mt-4 text-sm leading-relaxed text-gray-600">Op deze pagina is geen kopie van een verstuurd formulier beschikbaar. De website kan hier niet vaststellen of uw herroeping is ontvangen. Heeft u nog niets verstuurd? <a href="/herroepen.html" className="font-semibold text-primary underline underline-offset-2">Vul het herroepingsformulier in</a> of neem rechtstreeks contact met ons op.</p>}
              {receipt && (
                <>
                  <dl className="mt-6 space-y-4 rounded-2xl bg-indigo-50 p-5 text-sm">
                    <div><dt className="font-bold">Overeenkomst</dt><dd className="mt-1 break-words">{receipt.agreement}</dd></div>
                    <div><dt className="font-bold">Naam en e-mailadres</dt><dd className="mt-1 break-words">{receipt.name}<br />{receipt.email}</dd></div>
                    <div><dt className="font-bold">Verzonden op</dt><dd className="mt-1">{receipt.submittedAtLabel} (Amsterdam)</dd></div>
                  </dl>
                  <p className="mt-4 text-sm leading-relaxed text-gray-600">U kunt hieronder de kopie bewaren die uw browser bij het versturen heeft opgeslagen. Deze kopie is geen bewijs van ontvangst. Bewaar daarnaast de ontvangstbevestiging per e-mail.</p>
                  <button type="button" className={`${buttonClass} mt-5 w-full sm:w-auto`} onClick={() => downloadReceipt(receipt)}><Download size={18} aria-hidden="true" /> Kopie downloaden</button>
                </>
              )}
              <p className="mt-6 text-sm leading-relaxed text-gray-600">Geen bevestiging ontvangen of vragen over uw terugbetaling? Neem contact met ons op via de gegevens hieronder.</p>
            </section>
          ) : (
            <section aria-labelledby="withdrawal-heading">
              <p className="text-xs font-bold uppercase tracking-wider text-primary">Uw aanmelding</p>
              <h1 id="withdrawal-heading" className="mt-2 text-3xl font-extrabold text-gray-900">Overeenkomst herroepen</h1>
              <p className="mt-4 leading-relaxed text-gray-600">Wilt u uw online aanmelding binnen de bedenktijd ongedaan maken? Geef hieronder aan om welke overeenkomst het gaat. Een reden opgeven is niet nodig. U heeft geen account nodig.</p>
              <p className="mt-3 text-sm text-gray-600">Lees de <a href="/voorwaarden.html#annuleren" className="font-semibold text-primary underline underline-offset-2">afspraken over bedenktijd, annuleren en terugbetaling</a>. U kunt ons ook rechtstreeks mailen, bellen of schrijven.</p>

              {review ? (
                <form action={`https://formsubmit.co/${CONTACT_EMAIL}`} method="POST" onSubmit={handleSend} className="mt-7">
                  <h2 className="text-lg font-bold text-gray-900">Controleer uw herroeping</h2>
                  <dl className="mt-4 space-y-4 rounded-2xl bg-indigo-50 p-5 text-sm">
                    <div><dt className="font-bold">Naam</dt><dd className="mt-1 break-words">{values.name}</dd></div>
                    <div><dt className="font-bold">E-mailadres voor de bevestiging</dt><dd className="mt-1 break-words">{values.email}</dd></div>
                    <div><dt className="font-bold">Overeenkomst</dt><dd className="mt-1 break-words">{values.agreement}</dd></div>
                  </dl>
                  <p className="mt-5 text-sm leading-relaxed text-gray-700">Met de knop hieronder verklaart u: <strong>‘Hierbij herroep ik de hierboven genoemde overeenkomst.’</strong></p>
                  <p className="mt-3 text-sm leading-relaxed text-gray-600">U gaat voor het versturen naar onze formulierdienst. Rond daar een eventuele spamcontrole af. Daarna keert u terug en ontvangt u per e-mail een bevestiging met uw gegevens, datum en tijd.</p>
                  <input type="hidden" name="name" value={values.name} />
                  <input type="hidden" name="email" value={values.email} />
                  <input type="hidden" name="Overeenkomst" value={values.agreement} />
                  <input type="hidden" name="Verklaring" value="Hierbij herroep ik de hierboven genoemde overeenkomst." />
                  <input type="hidden" name="Verzonden op" defaultValue="" />
                  <input type="hidden" name="Tijdstip UTC" defaultValue="" />
                  <input type="hidden" name="_subject" value="Herroeping overeenkomst | The Classlou" />
                  <input type="hidden" name="_template" value="table" />
                  <input type="hidden" name="_next" value={RETURN_URL} />
                  <input type="hidden" name="_autoresponse" defaultValue="" />
                  <div className="mt-6 flex flex-col gap-3 sm:flex-row-reverse">
                    <button type="submit" disabled={sending} className={`${buttonClass} disabled:opacity-60`}>{sending ? 'Bezig met versturen…' : 'Herroeping bevestigen'} <ArrowRight size={18} aria-hidden="true" /></button>
                    <button type="button" disabled={sending} className="rounded-xl border border-indigo-200 px-5 py-3 font-semibold text-primary hover:bg-indigo-50 disabled:opacity-60" onClick={() => setReview(false)}>Gegevens aanpassen</button>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleReview} className="mt-7 space-y-5">
                  <div>
                    <label htmlFor="withdrawal-name" className="text-sm font-bold text-gray-900">Naam ouder of verzorger</label>
                    <input id="withdrawal-name" name="name" autoComplete="name" value={values.name} onChange={(event) => setValues({ ...values, name: event.target.value })} required minLength={2} maxLength={150} pattern=".*\S.*" className={inputClass} />
                  </div>
                  <div>
                    <label htmlFor="withdrawal-email" className="text-sm font-bold text-gray-900">E-mailadres</label>
                    <input id="withdrawal-email" name="email" type="email" autoComplete="email" value={values.email} onChange={(event) => setValues({ ...values, email: event.target.value })} required maxLength={200} className={inputClass} />
                    <p className="mt-2 text-xs text-gray-500">Hier ontvangt u de bevestiging van uw herroeping.</p>
                  </div>
                  <div>
                    <label htmlFor="withdrawal-agreement" className="text-sm font-bold text-gray-900">Aanmeldreferentie of omschrijving van de training</label>
                    <input id="withdrawal-agreement" name="agreement" value={values.agreement} onChange={(event) => setValues({ ...values, agreement: event.target.value })} required minLength={3} maxLength={300} pattern=".*\S.*" placeholder="Bijv. CITO-… of Cito-training op 3 januari 2027" aria-describedby="withdrawal-agreement-help" className={inputClass} />
                    <p id="withdrawal-agreement-help" className="mt-2 text-xs leading-relaxed text-gray-500">Geen referentie bij de hand? Vermeld dan welke training en datum u heeft geboekt. Deel geen bankgegevens of gevoelige informatie.</p>
                  </div>
                  <button type="submit" className={`${buttonClass} w-full`}>Herroeping controleren <ArrowRight size={18} aria-hidden="true" /></button>
                  <p className="text-center text-xs text-gray-500">Uw gegevens worden gebruikt om uw herroeping af te handelen. Lees onze <a href="/privacy.html" className="text-primary underline underline-offset-2">privacyverklaring</a>.</p>
                </form>
              )}
            </section>
          )}

          <aside className="mt-8 border-t border-indigo-100 pt-6 text-sm leading-relaxed text-gray-600">
            <h2 className="font-bold text-gray-900">Liever rechtstreeks contact?</h2>
            <a href={`mailto:${CONTACT_EMAIL}?subject=Herroeping%20overeenkomst`} className="mt-2 inline-flex items-center gap-2 break-all text-primary underline underline-offset-2"><Mail size={16} aria-hidden="true" /> {CONTACT_EMAIL}</a>
            <p className="mt-2">Bel <a href={`tel:${BUSINESS.phone}`} className="font-semibold text-primary underline underline-offset-2">{BUSINESS.phoneLabel}</a> of schrijf naar {BUSINESS.name}, {BUSINESS.street}, {BUSINESS.postalCode} {BUSINESS.city}.</p>
          </aside>
        </div>
      </main>
      <footer className="border-t border-indigo-100 bg-white px-5 py-8"><div className="mx-auto max-w-4xl"><BusinessDetails compact /></div></footer>
    </div>
  );
};

export default HerroepenPage;
