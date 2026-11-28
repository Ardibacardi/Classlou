// ============================================================================
//  META PIXEL  -  conversiemeting voor de Cito-funnel
//
//  De pixel-basis-code staat in de <head> van elke pagina (index.html,
//  cito.html, cito-betalen.html, cito-bevestiging.html). Hier staan alleen de
//  events die we vanuit de funnel afvuren.
//
//  Events:
//  - Lead              aanmelding is verstuurd (bezoeker staat op de betaalpagina)
//  - InitiateCheckout  bezoeker klikt door naar het ING-betaalverzoek
//  - Purchase          bezoeker meldt "Ik heb betaald" en die melding is
//                      succesvol verstuurd (handleReportPayment)
//
//  Let op: de Purchase hangt aan de melding van de bezoeker, niet aan een
//  bevestiging van ING. Wie de knop indrukt zonder te betalen telt mee. De
//  echte controle blijft handmatig bij ING; voor exacte omzet is de ING-
//  afschriftlevering de bron, niet dit event.
// ============================================================================

import { CITO_PRICE } from './citoConfig';

export const META_PIXEL_ID = '1218821857138524';

/** "€150" -> 150 */
export const CITO_PRICE_VALUE =
  Number(CITO_PRICE.replace(/[^\d,.]/g, '').replace(',', '.')) || 150;

export const CITO_CONTENT = {
  content_name: 'Cito-training',
  content_category: 'Cito-training',
  content_type: 'product',
  value: CITO_PRICE_VALUE,
  currency: 'EUR',
};

type MetaEvent = 'Lead' | 'InitiateCheckout' | 'Purchase' | 'ViewContent' | 'Contact';

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
  }
}

/** Vuur één Meta-event. Stilletjes niets doen als de pixel geblokkeerd is. */
export function trackMeta(event: MetaEvent, params?: Record<string, unknown>, eventId?: string) {
  if (typeof window === 'undefined' || typeof window.fbq !== 'function') return;
  try {
    if (eventId) {
      window.fbq('track', event, params, { eventID: eventId });
    } else {
      window.fbq('track', event, params);
    }
  } catch {
    /* meting mag de funnel nooit blokkeren */
  }
}

/**
 * Vuur een event maximaal één keer per sessie (of per opgegeven sleutel).
 * Beschermt tegen dubbel tellen bij een reload of een remount van de pagina.
 */
export function trackMetaOnce(
  event: MetaEvent,
  key: string,
  params?: Record<string, unknown>,
  eventId?: string
) {
  const storageKey = `cito_meta_${event}_${key}`;
  try {
    if (sessionStorage.getItem(storageKey)) return;
    sessionStorage.setItem(storageKey, '1');
  } catch {
    /* private mode: dan maar zonder dedupe */
  }
  trackMeta(event, params, eventId);
}