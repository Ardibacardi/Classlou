import React, { useEffect, useState } from 'react';
import { BUSINESS } from './BusinessDetails';
import { AlertCircle, ArrowRight, CheckCircle2, Clock, CreditCard, Loader2, Mail, ShieldCheck } from 'lucide-react';
import { CITO_DURATION, CITO_PRICE, ING_PAYMENT_LINK, CONTACT_EMAIL, PAY_API_BASE, MOLLIE_METHODS } from './citoConfig';
import CitoShell, { StickyBar } from './CitoShell';
import { CITO_CONTENT, trackMeta, trackMetaOnce } from './metaPixel';
import {
  CONFIRM_PAGE,
  LANDING_PAGE,
  buildMailto,
  createMolliePayment,
  findSlot,
  loadState,
  saveState,
  sendRegistration,
  type CitoState,
} from './citoStore';

const CitoPayPage: React.FC = () => {
  const [state, setState] = useState<CitoState | null>(null);
  const [ready, setReady] = useState(false);
  const [slowSend, setSlowSend] = useState(false);
  const [payBusy, setPayBusy] = useState<string | null>(null);
  const [payFailed, setPayFailed] = useState(false);
  /* null = nog niet gecontroleerd; false = service antwoordt niet, dus dan
     tonen we meteen de ING-route in plaats van een knop die nergens heen gaat */
  const [payAvailable, setPayAvailable] = useState<boolean | null>(PAY_API_BASE ? null : false);

  /* Handmatige route (ING-link of storing bij de betaalservice): dan moet de
     bezoeker zelf melden dat hij betaald heeft. Met Mollie doet de webhook dat. */
  const manualFallback = payFailed || !PAY_API_BASE || payAvailable === false;

  const persist = (next: CitoState) => {
    setState(next);
    saveState(next);
  };

  /* Er gaat niets naar ons toe voordat de bezoeker meldt dat hij heeft betaald.
     Deze pagina blijft open, dus we weten of het versturen lukt. */
  const runSend = async (current: CitoState, isRetry = false) => {
    if (!isRetry) setSlowSend(false);
    const slowTimer = window.setTimeout(() => setSlowSend(true), 7000);
    persist({ ...current, sendState: 'sending' });

    const ok = await sendRegistration(current, true);
    window.clearTimeout(slowTimer);
    setSlowSend(false);
    persist({ ...current, sendState: ok ? 'sent' : 'failed', paymentReported: ok ? true : current.paymentReported });

    if (ok) {
      // de bezoeker meldt betaling én de aanmelding is bij ons binnen: dit is
      // het enige betaalsignaal dat de site zelf krijgt, dus hier hangt de Purchase aan
      trackMetaOnce('Purchase', current.reference, CITO_CONTENT, `cito-purchase-${current.reference}`);
      return;
    }

    /* bij een storing: één automatische tweede poging, daarna ziet de bezoeker
       de melding met de knop om het zelf opnieuw te proberen */
    if (!isRetry) {
      window.setTimeout(() => {
        void runSend(current, true);
      }, 4000);
    }
  };

  useEffect(() => {
    if (!PAY_API_BASE) return;
    let cancelled = false;
    fetch(`${PAY_API_BASE}/health`, { cache: 'no-store' })
      .then((r) => r.json())
      .then((data: { configured?: boolean }) => {
        if (!cancelled) setPayAvailable(!!data.configured);
      })
      .catch(() => {
        if (!cancelled) setPayAvailable(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const goToPay = () => {
    const el = document.getElementById('betalen');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  /* Mollie-checkout aanvragen bij de betaalservice en de bezoeker doorsturen. */
  const startPayment = async (method: string) => {
    if (!state || payBusy) return;
    trackMeta('InitiateCheckout', CITO_CONTENT);
    setPayFailed(false);
    setPayBusy(method);
    const url = await createMolliePayment(state, method);
    if (url) {
      window.location.href = url;
      return;
    }
    setPayBusy(null);
    setPayFailed(true);
  };

  useEffect(() => {
    const saved = loadState();
    setState(saved);
    setReady(true);
    if (saved) {
      // formulier ingevuld en op de betaalpagina: één Lead per aanmelding
      trackMetaOnce('Lead', saved.reference, CITO_CONTENT);
    }
    /* bewust geen automatische verzending: wij horen pas van de aanmelding
       nadat de bezoeker heeft betaald en dat hier meldt */
  }, []);

  /* ------------------------------------------------------ geen aanmelding */
  if (ready && !state) {
    return (
      <CitoShell activeStep={1}>
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-6 sm:p-10 text-center">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900">We konden uw aanmelding niet vinden</h1>
            <p className="mt-3 text-gray-600">
              Vul eerst het formulier in. Daarna komt u automatisch op deze betaalpagina.
            </p>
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
      <CitoShell activeStep={1}>
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-gray-500">Bezig met laden...</div>
      </CitoShell>
    );
  }

  const slot = findSlot(state.form.slotId);
  const mailto = buildMailto(state);
  const sendFailed = state.sendState === 'failed';
  const sending = state.sendState === 'sending';
  /* pas 'sent' als de bezoeker heeft gemeld dat hij betaald heeft en wij de
     aanmelding echt hebben kunnen versturen */
  const sent = state.sendState === 'sent';

  return (
    <CitoShell
      activeStep={1}
      headerRight={
        <a
          href={LANDING_PAGE}
          className="inline-flex items-center gap-2 text-primary font-semibold px-3 py-2 rounded-full hover:bg-indigo-50 transition-colors"
        >
          Gegevens aanpassen
        </a>
      }
      stickyBar={
        (
          <StickyBar>
            <div className="flex items-center gap-3">
              <div className="leading-tight">
                <p className="text-sm font-bold text-gray-900">{CITO_PRICE}</p>
                <p className="text-xs text-gray-500">Cito-training {CITO_DURATION}</p>
              </div>
              {ING_PAYMENT_LINK || (PAY_API_BASE && payAvailable !== false) ? (
                <button
                  type="button"
                  onClick={goToPay}
                  className="flex-1 inline-flex items-center justify-center gap-2 bg-primary text-white font-bold px-5 py-3 rounded-xl shadow-lg"
                >
                  <CreditCard size={18} /> Betaal {CITO_PRICE}
                </button>
              ) : (
                <span className="flex-1 text-center text-sm text-gray-600">Betaalverzoek volgt per e-mail</span>
              )}
            </div>
          </StickyBar>
        )
      }
    >
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-6 sm:p-10">
          <div className="text-center mb-8">
            <div
              className={`inline-flex items-center justify-center w-14 h-14 rounded-full mb-4 ${
                sendFailed ? 'bg-red-100 text-red-700' : sent ? 'bg-green-100 text-green-700' : 'bg-indigo-100 text-primary'
              }`}
            >
              {sendFailed ? (
                <AlertCircle size={30} />
              ) : sent ? (
                <CheckCircle2 size={30} />
              ) : sending ? (
                <Loader2 size={30} className="animate-spin" />
              ) : (
                <CreditCard size={30} />
              )}
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900">
              {sendFailed
                ? 'Uw aanmelding is nog niet bij ons aangekomen'
                : sent
                  ? 'Bedankt, uw aanmelding is bij ons binnen'
                  : sending
                    ? 'Bezig met versturen...'
                    : 'Uw gegevens staan klaar'}
            </h1>
            <p className="mt-2 text-gray-600">
              {sendFailed
                ? 'Er ging iets mis bij het versturen. Probeer het hieronder opnieuw, of mail ons direct.'
                : sent
                  ? 'Wij controleren uw betaling bij ING en bevestigen uw plek per e-mail.'
                  : sending
                    ? 'Een moment geduld, wij sturen uw aanmelding naar ons toe.'
                    : manualFallback
                      ? 'Rond eerst de betaling af. Daarna meldt u hieronder dat u heeft betaald, en pas dan sturen wij uw aanmelding naar ons door.'
                      : 'Rond hieronder de betaling af. Zodra Mollie de betaling bevestigt, sturen wij uw aanmelding automatisch door.'}
            </p>
          </div>

          {/* ---------------------------------------- status aanmelding */}
          <div className="grid gap-3">
            {sendFailed ? (
              <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4">
                <AlertCircle size={20} className="mt-0.5 text-red-700 shrink-0" />
                <div className="text-red-900 text-[15px]">
                  <p>
                    <strong>Versturen lukte niet.</strong> Uw gegevens zijn nog niet bij ons binnen. Probeer het opnieuw of mail ons direct.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => void runSend(state)}
                      className="px-4 py-2 rounded-lg bg-red-600 text-white font-semibold hover:bg-red-700"
                    >
                      Opnieuw versturen
                    </button>
                    <a href={mailto} className="px-4 py-2 rounded-lg bg-white border border-red-200 text-red-700 font-semibold">
                      Liever mailen
                    </a>
                  </div>
                </div>
              </div>
            ) : sending ? (
              <div className="flex items-start gap-3 rounded-xl border border-indigo-200 bg-indigo-50 p-4">
                <Loader2 size={20} className="mt-0.5 text-primary shrink-0 animate-spin" />
                <p className="text-indigo-900 text-[15px]">
                  <strong>Uw aanmelding wordt verstuurd...</strong>{' '}
                  {slowSend ? 'Dit duurt iets langer dan normaal. Laat deze pagina open staan.' : 'Een moment geduld.'}
                </p>
              </div>
            ) : sent ? (
              <div className="flex items-start gap-3 rounded-xl border border-green-200 bg-green-50 p-4">
                <CheckCircle2 size={20} className="mt-0.5 text-green-700 shrink-0" />
                <p className="text-green-900 text-[15px]">
                  <strong>Aanmelding ontvangen.</strong> Uw gegevens zijn bij ons binnen onder referentie <strong>{state.reference}</strong>.
                </p>
              </div>
            ) : (
              <div className="flex items-start gap-3 rounded-xl border border-gray-200 bg-gray-50 p-4">
                <CreditCard size={20} className="mt-0.5 text-gray-500 shrink-0" />
                <p className="text-gray-700 text-[15px]">
                  <strong>Nog niets verstuurd.</strong> Uw gegevens staan klaar in deze browser.{' '}
                  {manualFallback
                    ? 'Betaal hieronder en meld het, dan sturen wij uw aanmelding direct naar ons door.'
                    : 'Betaal hieronder, dan komt uw aanmelding automatisch bij ons binnen.'}
                </p>
              </div>
            )}

            {sent && (
              <div className="flex items-start gap-3 rounded-xl border border-orange-200 bg-orange-50 p-4">
                <Clock size={20} className="mt-0.5 text-secondary shrink-0" />
                <p className="text-orange-900 text-[15px]">
                  <strong>Betaling nog niet bevestigd.</strong> Let op: een klik op de betaallink betekent nog niet dat wij uw betaling hebben ontvangen. Wij controleren iedere
                  betaling handmatig en sturen daarna een aparte bevestiging per e-mail.
                </p>
              </div>
            )}
          </div>

          {/* ---------------------------------------- overzicht */}
          <div className="mt-6 rounded-2xl border border-gray-200 bg-gray-50 p-6">
            <p className="text-sm font-bold uppercase tracking-wider text-gray-500">Overzicht van uw keuze</p>
            <dl className="mt-4 space-y-3 text-[15px]">
              <div className="flex justify-between gap-4">
                <dt className="text-gray-600">Training</dt>
                <dd className="font-semibold text-gray-900 text-right">Cito-training ({CITO_DURATION})</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-gray-600">Inbegrepen</dt>
                <dd className="font-semibold text-gray-900 text-right">Opgavenboekje, ezelbruggetjesboekje, een hapje en een drankje</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-gray-600">Moment</dt>
                <dd className="font-semibold text-gray-900 text-right">{slot ? slot.day : '-'}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-gray-600">Tijd</dt>
                <dd className="font-semibold text-gray-900 text-right">{slot ? slot.time : '-'}</dd>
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
              {(state.form.street || state.form.city) && (
                <div className="flex justify-between gap-4">
                  <dt className="text-gray-600">Uw adres</dt>
                  <dd className="font-semibold text-gray-900 text-right">
                    {state.form.street} {state.form.houseNumber}<br />
                    {state.form.postalCode} {state.form.city}
                  </dd>
                </div>
              )}
              <div className="flex justify-between gap-4 border-t border-gray-200 pt-3">
                <dt className="font-bold text-gray-900">Totaal te betalen (EUR)</dt>
                <dd className="font-extrabold text-gray-900 text-right">{CITO_PRICE}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-gray-600">Referentie</dt>
                <dd className="font-semibold text-gray-900 text-right">{state.reference}</dd>
              </div>
            </dl>
            <p className="mt-3 text-xs text-gray-600">{BUSINESS.taxNote} Inclusief twee boekjes, een hapje en een drankje; geen extra boekingskosten.</p>
          </div>

          {/* ---------------------------------------- betalen */}
          {sendFailed && (
            <p className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-red-900 text-[15px]">
              <strong>Uw aanmelding is nog niet bij ons aangekomen.</strong> Probeer het opnieuw met "Opnieuw versturen" of mail ons met "Liever mailen". Heeft u al betaald? Stuur
              ons dan ook een bericht, zodat wij de betaling bij uw aanmelding kunnen zoeken.
            </p>
          )}

          <div id="betalen" className="mt-6 rounded-2xl border border-gray-200 bg-white p-5 scroll-mt-24">
            <p className="font-semibold text-gray-900">Betaal {CITO_PRICE}</p>
            <p className="mt-2 mb-4 text-sm text-gray-600">
              U betaalt vooraf voor één training. Door een betaling te starten gaat u akkoord met de <a href="/voorwaarden.html" className="text-primary underline underline-offset-2">algemene voorwaarden</a>. Lees ook de <a href="/voorwaarden.html#annuleren" className="text-primary underline underline-offset-2">afspraken over annuleren en uw wettelijke bedenktijd</a>.
            </p>
            {PAY_API_BASE && payAvailable !== false ? (
              <>
                <p className="mt-1 text-gray-600 text-sm">
                  Kies hieronder hoe u wilt betalen. U gaat naar de beveiligde betaalpagina van Mollie. Zodra de betaling binnen is, komt uw aanmelding
                  automatisch bij ons binnen en sturen wij u de bevestiging.
                </p>
                <div className="mt-4 grid gap-3">
                  {MOLLIE_METHODS.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => void startPayment(m.id)}
                      disabled={!!payBusy || payAvailable === null}
                      className="w-full flex items-center justify-between gap-3 px-6 py-4 rounded-xl border border-primary/30 bg-white text-left hover:border-primary hover:bg-indigo-50 disabled:opacity-60"
                    >
                      <span className="font-bold text-gray-900">{payBusy === m.id ? 'Bezig...' : `Betalen met ${m.label}`}</span>
                      <span className="text-sm text-gray-500">{m.note}</span>
                    </button>
                  ))}
                </div>
              </>
            ) : ING_PAYMENT_LINK ? (
              <>
                {PAY_API_BASE && (
                  <p className="mt-1 text-gray-600 text-sm">
                    Online betalen met iDEAL is op dit moment niet beschikbaar. U kunt hieronder betalen via het betaalverzoek van ING. Uw aanmelding komt bij ons
                    binnen zodra u meldt dat u heeft betaald.
                  </p>
                )}
                <a
                  href={ING_PAYMENT_LINK}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => trackMeta('InitiateCheckout', CITO_CONTENT)}
                  className="mt-4 w-full flex items-center justify-center gap-2 px-8 py-4 text-lg font-bold rounded-xl text-white bg-primary hover:bg-primaryHover shadow-lg"
                >
                  <CreditCard size={20} /> Betalen via ING
                </a>
              </>
            ) : (
              <p className="mt-2 rounded-xl border border-gray-200 bg-gray-50 p-4 text-gray-700 text-[15px]">
                Uw betaalverzoek volgt per e-mail. Wij sturen het naar {state.form.email || 'uw e-mailadres'}.
              </p>
            )}

            {payFailed && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-red-900 text-[15px]">
                <p>
                  <strong>De betaalpagina openen lukte niet.</strong> Probeer het nog eens
                  {ING_PAYMENT_LINK ? ', of gebruik de ING-knop hieronder' : ''}. Lukt het niet? Mail ons op {CONTACT_EMAIL}.
                </p>
                {ING_PAYMENT_LINK && (
                  <a
                    href={ING_PAYMENT_LINK}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => trackMeta('InitiateCheckout', CITO_CONTENT)}
                    className="mt-3 inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-primary text-white font-bold hover:bg-primaryHover"
                  >
                    <CreditCard size={18} /> Betalen via ING
                  </a>
                )}
              </div>
            )}
          </div>

          {/* ------------------------------- betaling melden = versturen
               Alleen bij de handmatige route (ING-link of storing bij Mollie):
               met Mollie bevestigt de webhook de betaling en gaat de aanmelding
               automatisch de deur uit. */}
          {manualFallback ? (
          <div className="mt-5 rounded-xl border border-primary/30 bg-indigo-50/60 p-5">
            <p className="font-semibold text-gray-900">Al betaald?</p>
            <p className="mt-1 text-gray-600 text-sm">
              Dit is de stap waarmee uw aanmelding bij ons binnenkomt. Zodra u hier klikt, controleren wij uw betaling bij ING en bevestigen wij uw plek per e-mail.
            </p>
            {sent ? (
              <div className="mt-4 flex items-start gap-3 rounded-lg bg-green-50 border border-green-200 p-4">
                <CheckCircle2 size={18} className="mt-0.5 text-green-700 shrink-0" />
                <p className="text-green-900 text-[15px]">Bedankt, uw melding is bij ons binnen. Wij controleren de betaling en bevestigen uw plek per e-mail.</p>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => void runSend(state)}
                  disabled={sending}
                  className="mt-4 w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-primary text-white font-bold shadow-lg hover:bg-primaryHover disabled:opacity-70"
                >
                  {sending ? 'Versturen...' : 'Ik heb betaald, verstuur mijn aanmelding'}
                </button>
                {sendFailed && (
                  <p className="mt-3 flex items-start gap-2 text-sm text-red-600">
                    <AlertCircle size={16} className="mt-0.5 shrink-0" /> Dat lukte niet. Probeer het nog eens, of mail ons op {CONTACT_EMAIL}.
                  </p>
                )}
              </>
            )}
          </div>
          ) : (
            <p className="mt-5 rounded-xl border border-indigo-100 bg-indigo-50 p-4 text-indigo-900 text-[15px]">
              <strong>Al betaald?</strong> Dan hoeft u niets te doen. Zodra Mollie de betaling bevestigt, komt uw aanmelding automatisch bij ons binnen en
              sturen wij u de bevestiging per e-mail.
            </p>
          )}

          <div className="mt-6 flex flex-col sm:flex-row gap-3">
            {sent && (
              <a
                href={CONFIRM_PAGE}
                className="flex-1 text-center px-6 py-3 rounded-xl bg-gray-900 text-white font-bold hover:bg-gray-800 inline-flex items-center justify-center gap-2"
              >
                Naar de bevestiging <ArrowRight size={18} />
              </a>
            )}
            <a href={mailto} className="flex-1 text-center px-6 py-3 rounded-xl bg-white border border-gray-200 text-gray-900 font-bold hover:border-primary/40">
              Vraag stellen
            </a>
          </div>

          <div className="mt-6 flex items-start gap-3 rounded-xl border border-indigo-100 bg-indigo-50 p-4">
            <ShieldCheck size={20} className="mt-0.5 text-primary shrink-0" />
            <p className="text-indigo-900 text-[15px]">
              Uw plek is pas definitief na een bevestigde betaling. Vragen? Mail ons op{' '}
              <a className="font-semibold underline" href={`mailto:${CONTACT_EMAIL}`}>
                {CONTACT_EMAIL}
              </a>
              .
            </p>
          </div>

          <p className="mt-6 text-center text-sm text-gray-500 flex items-center justify-center gap-2">
          <Mail size={14} />{' '}
          {manualFallback
            ? 'Uw aanmelding gaat pas naar ons toe nadat u hierboven meldt dat u heeft betaald.'
            : 'Uw aanmelding komt bij ons binnen zodra de betaling via Mollie is bevestigd.'}
          </p>
        </div>
      </div>
    </CitoShell>
  );
};

export default CitoPayPage;
