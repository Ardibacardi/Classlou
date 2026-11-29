import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, ArrowRight, CheckCircle2, Clock, CreditCard, Mail, ShieldCheck } from 'lucide-react';
import { CITO_DURATION, CITO_PRICE, ING_PAYMENT_LINK, CONTACT_EMAIL, PAY_API_BASE } from './citoConfig';
import CitoShell from './CitoShell';
import { CITO_CONTENT, trackMeta, trackMetaOnce } from './metaPixel';
import {
  LANDING_PAGE,
  PAY_PAGE,
  buildMailto,
  fetchPaymentStatus,
  findSlot,
  loadState,
  statusLabelFor,
  type CitoState,
  type PaymentStatus,
} from './citoStore';

const CitoConfirmPage: React.FC = () => {
  const [state, setState] = useState<CitoState | null>(null);
  const [ready, setReady] = useState(false);
  const [payment, setPayment] = useState<PaymentStatus | null>(null);
  const [payChecked, setPayChecked] = useState(false);
  const urlRef = useMemo(
    () => (typeof window === 'undefined' ? '' : new URLSearchParams(window.location.search).get('ref') || ''),
    [],
  );

  useEffect(() => {
    setState(loadState());
    setReady(true);
  }, []);

  /* Mollie stuurt de bezoeker hier terug met ?ref=... Wij vragen de
     betaalservice een paar keer naar de status. Zodra de betaling binnen is,
     is de aanmelding door de service verstuurd en meten we de Purchase. */
  useEffect(() => {
    const reference = urlRef || (loadState()?.reference ?? '');
    if (!PAY_API_BASE || !reference) {
      setPayChecked(true);
      return;
    }
    let cancelled = false;
    let tries = 0;
    const tick = async () => {
      const status = await fetchPaymentStatus(reference);
      if (cancelled) return;
      if (status) setPayment(status);
      tries += 1;
      if (status?.paid) {
        trackMetaOnce('Purchase', reference, CITO_CONTENT, `cito-purchase-${reference}`);
        setPayChecked(true);
        return;
      }
      if (tries >= 15) {
        setPayChecked(true);
        return;
      }
      window.setTimeout(() => void tick(), 2000);
    };
    void tick();
    return () => {
      cancelled = true;
    };
  }, [urlRef]);

  if (ready && !state && urlRef && PAY_API_BASE) {
    /* Geen gegevens in deze browser, maar wel een referentie: laat de status zien. */
    const paid = !!payment?.paid;
    return (
      <CitoShell activeStep={2}>
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-6 sm:p-10 text-center">
            <div
              className={`inline-flex items-center justify-center w-14 h-14 rounded-full mb-4 ${paid ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'}`}
            >
              {paid ? <CheckCircle2 size={30} /> : <Clock size={30} />}
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900">
              {paid ? 'Uw betaling is binnen' : 'Wij controleren uw betaling'}
            </h1>
            <p className="mt-2 text-gray-600">
              Referentie <strong>{urlRef}</strong>.{' '}
              {paid
                ? `Wij hebben uw aanmelding voor de Cito-training ontvangen en sturen de bevestiging naar uw e-mailadres.`
                : 'Zodra Mollie de betaling bevestigt, krijgt u van ons de bevestiging per e-mail. U hoeft niets te doen.'}
            </p>
            <p className="mt-4 text-gray-600 text-sm">
              Kloppen er gegevens niet, of heeft u een vraag? Mail ons op{' '}
              <a className="font-semibold underline" href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`Cito-aanmelding ${urlRef}`)}`}>
                {CONTACT_EMAIL}
              </a>{' '}
              en noem uw referentie.
            </p>
            {!paid && payChecked && (
              <a href={PAY_PAGE} className="mt-8 inline-flex items-center gap-2 px-8 py-4 text-lg font-bold rounded-xl text-white bg-primary hover:bg-primaryHover shadow-lg">
                Opnieuw proberen te betalen <ArrowRight size={20} />
              </a>
            )}
          </div>
        </div>
      </CitoShell>
    );
  }

  if (ready && !state) {
    return (
      <CitoShell activeStep={2}>
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-6 sm:p-10 text-center">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900">Geen aanmelding gevonden</h1>
            <p className="mt-3 text-gray-600">Vul eerst het formulier in, dan komt u hier automatisch uit.</p>
            <a
              href={LANDING_PAGE}
              className="mt-8 inline-flex items-center gap-2 px-8 py-4 text-lg font-bold rounded-xl text-white bg-primary hover:bg-primaryHover shadow-lg"
            >
              Naar het inschrijfformulier <ArrowRight size={20} />
            </a>
          </div>
        </div>
      </CitoShell>
    );
  }

  if (!state) {
    return (
      <CitoShell activeStep={2}>
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-gray-500">Bezig met laden...</div>
      </CitoShell>
    );
  }

  const slot = findSlot(state.form.slotId);
  const mailto = buildMailto(state);
  const sendFailed = state.sendState === 'failed';
  const sent = state.sendState === 'sent';
  const paidOnline = !!payment?.paid;
  /* registered = wij hebben de aanmelding echt binnen (handmatige melding of Mollie) */
  const registered = sent || paidOnline;
  const paymentFailed = !!payment && ['failed', 'expired', 'canceled', 'cancelled'].includes(payment.status);
  const paymentPending = !!payment && !payment.paid && !paymentFailed;
  const label = paidOnline ? 'Betaald via Mollie' : statusLabelFor(state);

  return (
    <CitoShell activeStep={2}>
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-6 sm:p-10">
          <div className="text-center mb-8">
            <div
              className={`inline-flex items-center justify-center w-14 h-14 rounded-full mb-4 ${
                registered ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'
              }`}
            >
              {registered ? <CheckCircle2 size={30} /> : <Clock size={30} />}
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900">
              {registered ? 'Uw aanmelding is ontvangen' : 'Uw aanmelding is nog niet bij ons'}
            </h1>
            <p className="mt-2 text-gray-600">
              {registered
                ? paidOnline
                  ? 'Uw betaling is binnen. Bedankt voor uw aanmelding voor de Cito-training; hieronder ziet u wat u van ons kunt verwachten.'
                  : 'Bedankt voor uw aanmelding voor de Cito-training. Hieronder ziet u wat u van ons kunt verwachten.'
                : paymentFailed
                  ? 'De betaling is niet doorgegaan. U kunt het hieronder opnieuw proberen.'
                  : 'Uw gegevens staan nog in deze browser en zijn nog niet naar ons verstuurd.'}
            </p>
          </div>

          {/* ---------------------------------------- betaling via Mollie */}
          {payment && (
            <div className="mb-6 grid gap-3">
              {paidOnline ? (
                <div className="flex items-start gap-3 rounded-xl border border-green-200 bg-green-50 p-4">
                  <CheckCircle2 size={20} className="mt-0.5 text-green-700 shrink-0" />
                  <p className="text-green-900 text-[15px]">
                    <strong>Betaling ontvangen{payment.method ? ` via ${payment.method}` : ''}{payment.amount ? ` (${payment.amount})` : ''}.</strong> Wij hebben uw
                    aanmelding automatisch doorgestuurd gekregen. De bevestiging gaat naar {state.form.email || 'uw e-mailadres'}.
                  </p>
                </div>
              ) : paymentFailed ? (
                <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4">
                  <AlertCircle size={20} className="mt-0.5 text-red-700 shrink-0" />
                  <div className="text-red-900 text-[15px]">
                    <p>
                      <strong>De betaling is niet afgerond.</strong> Uw aanmelding staat nog klaar. Probeer het opnieuw, of mail ons zodat wij het samen regelen.
                    </p>
                    <div className="mt-3 flex flex-wrap gap-3">
                      <a href={PAY_PAGE} className="px-4 py-2 rounded-lg bg-primary text-white font-semibold hover:bg-primaryHover">
                        Opnieuw betalen
                      </a>
                      <a href={mailto} className="px-4 py-2 rounded-lg bg-white border border-red-200 text-red-700 font-semibold">
                        Liever mailen
                      </a>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex items-start gap-3 rounded-xl border border-orange-200 bg-orange-50 p-4">
                  <Clock size={20} className="mt-0.5 text-secondary shrink-0" />
                  <p className="text-orange-900 text-[15px]">
                    <strong>Wij controleren uw betaling.</strong> Mollie heeft de betaling nog niet bevestigd. Dat duurt normaal een paar seconden. U hoeft niets
                    te doen: zodra de betaling binnen is, komt uw aanmelding automatisch bij ons en sturen wij de bevestiging.
                    {payChecked && paymentPending ? ' Duurt het langer? Mail ons gerust.' : ''}
                  </p>
                </div>
              )}
            </div>
          )}

          {!registered && !sendFailed && !payment && (
            <div className="mb-6 flex items-start gap-3 rounded-xl border border-orange-200 bg-orange-50 p-4">
              <Clock size={20} className="mt-0.5 text-orange-700 shrink-0" />
              <div className="text-orange-900 text-[15px]">
                <p>
                  <strong>Nog niets verstuurd.</strong> Uw aanmelding komt pas bij ons binnen als u op de betaalpagina meldt dat u heeft betaald.
                </p>
                <div className="mt-3 flex flex-wrap gap-3">
                  <a href={PAY_PAGE} className="px-4 py-2 rounded-lg bg-primary text-white font-semibold hover:bg-primaryHover">
                    Naar de betaalpagina
                  </a>
                  <a href={mailto} className="px-4 py-2 rounded-lg bg-white border border-orange-200 text-orange-900 font-semibold">
                    Liever mailen
                  </a>
                </div>
              </div>
            </div>
          )}

          {sendFailed && (
            <div className="mb-6 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4">
              <AlertCircle size={20} className="mt-0.5 text-red-700 shrink-0" />
              <div className="text-red-900 text-[15px]">
                <p>
                  <strong>Let op:</strong> uw aanmelding is nog niet bij ons aangekomen. Ga terug naar de betaalpagina en probeer het daar opnieuw, of mail ons direct.
                </p>
                <div className="mt-3 flex flex-wrap gap-3">
                  <a href={PAY_PAGE} className="px-4 py-2 rounded-lg bg-red-600 text-white font-semibold hover:bg-red-700">
                    Terug naar de betaalpagina
                  </a>
                  <a href={mailto} className="px-4 py-2 rounded-lg bg-white border border-red-200 text-red-700 font-semibold">
                    Liever mailen
                  </a>
                </div>
              </div>
            </div>
          )}

          <div className="rounded-2xl border border-gray-200 bg-gray-50 p-6">
            <dl className="space-y-3 text-[15px]">
              <div className="flex justify-between gap-4">
                <dt className="text-gray-600">Referentie</dt>
                <dd className="font-semibold text-gray-900 text-right">{state.reference}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-gray-600">Training</dt>
                <dd className="font-semibold text-gray-900 text-right">Cito-training ({CITO_DURATION}, incl. beide boekjes)</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-gray-600">Moment</dt>
                <dd className="font-semibold text-gray-900 text-right">{slot ? `${slot.day} · ${slot.time}` : '-'}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-gray-600">Locatie</dt>
                <dd className="font-semibold text-gray-900 text-right">{slot ? slot.location : '-'}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-gray-600">Kind</dt>
                <dd className="font-semibold text-gray-900 text-right">
                  {state.form.childFirstName} · {state.form.childGroup}
                </dd>
              </div>
              <div className="flex justify-between gap-4 border-t border-gray-200 pt-3">
                <dt className="font-bold text-gray-900">Status betaling</dt>
                <dd className={`font-bold text-right ${registered ? 'text-green-700' : paymentFailed ? 'text-red-600' : 'text-orange-600'}`}>{label}</dd>
              </div>
            </dl>
          </div>

          {registered && !paidOnline && !state.paymentReported && (
            <div className="mt-6 rounded-xl border border-orange-200 bg-orange-50 p-5">
              <p className="flex items-center gap-2 font-semibold text-orange-900">
                <Clock size={18} /> Uw betaling is nog niet bevestigd
              </p>
              <p className="mt-2 text-orange-900 text-[15px]">
                Uw plek is pas definitief nadat uw betaling van {CITO_PRICE} is bevestigd.
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                {ING_PAYMENT_LINK && (
                  <a
                    href={ING_PAYMENT_LINK}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => trackMeta('InitiateCheckout', CITO_CONTENT)}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-primary text-white font-bold hover:bg-primaryHover"
                  >
                    <CreditCard size={18} /> Betalen via ING
                  </a>
                )}
                <a href={PAY_PAGE} className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-white border border-orange-200 text-orange-900 font-semibold">
                  Terug naar de betaalpagina
                </a>
              </div>
            </div>
          )}

          <ol className="mt-6 space-y-4">
            {[
              {
                title: paidOnline ? 'Betaling bevestigd via Mollie' : 'Betaalstatus controleren',
                text: paidOnline
                  ? 'Mollie heeft uw betaling bevestigd. U hoeft deze niet zelf aan ons te melden.'
                  : state.paymentReported
                  ? 'U heeft doorgegeven dat u heeft betaald. Wij controleren dit bij ING en verwerken het zo snel mogelijk.'
                  : 'Zodra uw betaling bij ons binnen is, koppelen wij die aan uw referentie en controleren wij het bedrag.',
              },
              {
                title: 'U ontvangt een bevestiging per e-mail',
                text: `Wij sturen de definitieve bevestiging naar ${state.form.email || 'uw e-mailadres'}, met het trainingsmoment en de praktische afspraken.`,
              },
              {
                title: 'Uw kind kan aan de slag',
                text: 'Tijdens de training krijgt uw kind de uitleg, de oefening en beide boekjes mee naar huis.',
              },
            ].map((item, i) => (
              <li key={item.title} className="flex gap-4">
                <span className="w-8 h-8 shrink-0 rounded-full bg-primary text-white font-bold flex items-center justify-center">{i + 1}</span>
                <span>
                  <strong className="block text-gray-900">{item.title}</strong>
                  <span className="text-gray-600 text-[15px] leading-relaxed">{item.text}</span>
                </span>
              </li>
            ))}
          </ol>

          <div className="mt-6 flex items-start gap-3 rounded-xl border border-indigo-100 bg-indigo-50 p-4">
            <ShieldCheck size={20} className="mt-0.5 text-primary shrink-0" />
            <p className="text-indigo-900 text-[15px]">
              Vragen over uw aanmelding? Mail ons op{' '}
              <a className="font-semibold underline" href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`Cito-aanmelding ${state.reference}`)}`}>
                {CONTACT_EMAIL}
              </a>{' '}
              en noem uw referentie.
            </p>
          </div>

          <div className="mt-6 flex flex-col sm:flex-row gap-3">
            <a href="/" className="flex-1 text-center px-6 py-3 rounded-xl bg-primary text-white font-bold hover:bg-primaryHover">
              Terug naar The Classlou
            </a>
            <a
              href={LANDING_PAGE}
              className="flex-1 text-center px-6 py-3 rounded-xl bg-white border border-gray-200 text-gray-900 font-bold hover:border-primary/40"
            >
              Nog een kind aanmelden
            </a>
          </div>

          <p className="mt-6 text-center text-sm text-gray-500 flex items-center justify-center gap-2">
            <Mail size={14} />{' '}
            {registered
              ? 'Uw aanmelding en deze referentie komen per e-mail bij ons binnen.'
              : 'Uw gegevens blijven in deze browser staan tot de betaling is afgerond.'}
          </p>
        </div>
      </div>
    </CitoShell>
  );
};

export default CitoConfirmPage;
